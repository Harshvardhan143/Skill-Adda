import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function PUT(req: NextRequest) {
    try {
        await connectDB();
        const decodedUser = verifyAuth(req);
        
        if (!decodedUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { name, email, password } = body;
        let firstName, lastName;

        if (name) {
            const parts = name.trim().split(' ');
            firstName = parts[0];
            lastName = parts.slice(1).join(' ');
        }

        const user = await User.findOne({ email: decodedUser.email });
        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

        if (email && email !== user.email) {
            const existing = await User.findOne({ email });
            if (existing) {
                return NextResponse.json({ error: "Email already registered" }, { status: 400 });
            }
        }

        if (firstName) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (email) user.email = email;
        if (password) user.password = password;

        await user.save();
        return NextResponse.json({ success: true, user });
    } catch (error) {
        console.error("Profile update error:", error);
        return NextResponse.json({ error: "Database update error" }, { status: 500 });
    }
}
