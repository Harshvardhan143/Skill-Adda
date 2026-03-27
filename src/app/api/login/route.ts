import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { SECRET_KEY, AUTH_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const body = await req.json();
        const { email, password } = body;
        
        // Find user by email only
        const user = await User.findOne({ email });

        if (!user) {
            return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
        }

        if (user.status === 'banned' || user.status === 'suspended') {
            return NextResponse.json({ error: "Your account has been suspended. Contact support." }, { status: 403 });
        }

        // Check password — support both bcrypt-hashed and plaintext (for dev/legacy data)
        let isPasswordValid = false;
        const isHashed = user.password?.startsWith('$2');
        if (isHashed) {
            isPasswordValid = await bcrypt.compare(password, user.password);
        } else {
            // Plaintext compare for old/dev accounts
            isPasswordValid = user.password === password;
        }

        if (!isPasswordValid) {
            return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
        }

        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            SECRET_KEY,
            { expiresIn: '7d' }
        );

        const response = NextResponse.json({
            success: true,
            user: {
                id: user._id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role
            },
            token
        });

        // Set JWT as HTTP-only cookie so all protected API routes can read it
        response.cookies.set(AUTH_COOKIE.name, token, {
            ...AUTH_COOKIE.options,
            maxAge: 60 * 60 * 24 * 7, // 7 days
        });

        return response;
    } catch (err) {
        console.error("Login Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
