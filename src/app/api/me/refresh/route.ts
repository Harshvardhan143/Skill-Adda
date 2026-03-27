import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import { verifyAuth, SECRET_KEY, AUTH_COOKIE } from '@/lib/auth';
import jwt from 'jsonwebtoken';

// ─────────────────────────────────────────────
// POST /api/me/refresh
// Silently refreshes the auth cookie with a fresh 1-hour JWT
// as long as the current token is still valid.
// Client can call this periodically (e.g. every 50 min) to stay logged in.
// ─────────────────────────────────────────────
export async function POST(req: NextRequest) {
    const decoded = verifyAuth(req);
    if (!decoded) {
        return NextResponse.json({ error: 'Unauthorized – token missing or expired' }, { status: 401 });
    }

    try {
        await connectDB();

        // Make sure the user still exists and is active
        const user = await User.findById(decoded.id).select('_id email role status');
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (user.status === 'banned' || user.status === 'suspended') {
            return NextResponse.json(
                { error: 'Account suspended – please contact support' },
                { status: 403 }
            );
        }

        // Issue a fresh token
        const newToken = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            SECRET_KEY,
            { expiresIn: '1h' }
        );

        const response = NextResponse.json({
            success: true,
            message: 'Token refreshed',
            expiresIn: 3600,
        });

        response.cookies.set(AUTH_COOKIE.name, newToken, AUTH_COOKIE.options);

        return response;
    } catch (err) {
        console.error('[POST /api/me/refresh]', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
