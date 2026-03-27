import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';

export async function PUT(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        const resolvedParams = await context.params;
        const { id } = resolvedParams;

        await connectDB();

        const { firstName, lastName, email, role, status } = await req.json();

        const user = await User.findById(id);
        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        // Prevent modification of any admin account
        if (user.role === 'admin') {
            return NextResponse.json({ error: "Cannot edit an admin account" }, { status: 403 });
        }

        // Optional checks for conflicts if email is changed
        if (email && email !== user.email) {
            const existing = await User.findOne({ email });
            if (existing) {
                return NextResponse.json({ error: "Email already taken" }, { status: 400 });
            }
            user.email = email;
        }

        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (role !== undefined) user.role = role;
        if (status !== undefined) user.status = status; // Active, Banned, Suspended

        await user.save();

        // Convert to object and delete password before sending back
        const updatedUser = user.toObject();
        delete updatedUser.password;

        return NextResponse.json({ success: true, user: updatedUser });
    } catch (err) {
        console.error("Admin Edit User Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}

export async function DELETE(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        const resolvedParams = await context.params;
        const { id } = resolvedParams;

        await connectDB();

        // Prevent admin from deleting themselves
        if (id === decoded.id) {
            return NextResponse.json({ error: "Cannot delete your own admin account" }, { status: 400 });
        }

        const userToDelete = await User.findById(id);
        if (userToDelete && userToDelete.role === 'admin') {
            return NextResponse.json({ error: "Cannot delete an admin account" }, { status: 403 });
        }

        const deletedUser = await User.findByIdAndDelete(id);
        if (!deletedUser) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, message: "User successfully deleted" });
    } catch (err) {
        console.error("Admin Delete User Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
