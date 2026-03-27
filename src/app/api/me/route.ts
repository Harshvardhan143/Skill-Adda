import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User, Enrollment } from '@/lib/models';
import { verifyAuth, SECRET_KEY, AUTH_COOKIE } from '@/lib/auth';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// ─────────────────────────────────────────────
// GET /api/me
// Returns the current authenticated user's full profile + stats.
// Includes: id, email, name, role, photo, status, joinedAt,
//           enrollment stats (total enrolled, avg progress, completed courses)
// ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
    const decoded = verifyAuth(req);
    if (!decoded) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await connectDB();

        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Aggregate enrollment stats
        const enrollments = await Enrollment.find({ studentId: decoded.id });
        const totalEnrolled = enrollments.length;
        const completedCourses = enrollments.filter((e) => e.progress >= 100).length;
        const avgProgress =
            totalEnrolled > 0
                ? Math.round(
                      enrollments.reduce((sum: number, e: { progress?: number }) => sum + (e.progress || 0), 0) /
                          totalEnrolled
                  )
                : 0;

        return NextResponse.json({
            success: true,
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                fullName: `${user.firstName} ${user.lastName}`.trim(),
                role: user.role,
                status: user.status,
                photo: user.photo || null,
                joinedAt: user.createdAt,
            },
            stats: {
                totalEnrolled,
                completedCourses,
                avgProgress,
            },
        });
    } catch (err) {
        console.error('[GET /api/me]', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}

// ─────────────────────────────────────────────
// PATCH /api/me
// Update the current user's profile.
// Supported fields: firstName, lastName, email, password (with currentPassword required), photo
// ─────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
    const decoded = verifyAuth(req);
    if (!decoded) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await connectDB();

        const body = await req.json();
        const { firstName, lastName, email, password, currentPassword, photo } = body;

        const user = await User.findById(decoded.id);
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // If updating email, ensure it's not already taken
        if (email && email !== user.email) {
            const conflict = await User.findOne({ email });
            if (conflict) {
                return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
            }
            user.email = email;
        }

        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (photo !== undefined) user.photo = photo;

        // Password change requires current password verification
        if (password) {
            if (!currentPassword) {
                return NextResponse.json(
                    { error: 'currentPassword is required to change password' },
                    { status: 400 }
                );
            }
            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 });
            }
            user.password = await bcrypt.hash(password, 10);
        }

        await user.save();

        // Re-issue a fresh JWT so the cookie reflects any email change
        const newToken = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            SECRET_KEY,
            { expiresIn: '1h' }
        );

        const response = NextResponse.json({
            success: true,
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                fullName: `${user.firstName} ${user.lastName}`.trim(),
                role: user.role,
                status: user.status,
                photo: user.photo || null,
            },
        });

        // Refresh the auth cookie with updated claims
        response.cookies.set(AUTH_COOKIE.name, newToken, AUTH_COOKIE.options);

        return response;
    } catch (err) {
        console.error('[PATCH /api/me]', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}

// ─────────────────────────────────────────────
// DELETE /api/me
// Hard-delete the current user's account.
// Requires body: { password } for confirmation.
// Also removes all enrollments belonging to that user.
// ─────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
    const decoded = verifyAuth(req);
    if (!decoded) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await connectDB();

        const body = await req.json().catch(() => ({}));
        const { password } = body;

        if (!password) {
            return NextResponse.json({ error: 'Password confirmation required' }, { status: 400 });
        }

        const user = await User.findById(decoded.id);
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return NextResponse.json({ error: 'Incorrect password' }, { status: 403 });
        }

        // Remove enrollments and the user document
        await Enrollment.deleteMany({ studentId: decoded.id });
        await user.deleteOne();

        // Clear the auth cookie
        const response = NextResponse.json({ success: true, message: 'Account deleted' });
        response.cookies.set(AUTH_COOKIE.name, '', { ...AUTH_COOKIE.options, maxAge: 0 });

        return response;
    } catch (err) {
        console.error('[DELETE /api/me]', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
