import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import jwt from 'jsonwebtoken';
import { SECRET_KEY, AUTH_COOKIE } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const body = await req.json();
        const { firstName, lastName, email, password, username, role } = body;
        
        if (!email || !password || !firstName) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return NextResponse.json({ error: "Email already registered" }, { status: 400 });
        }

        const newUser = new User({
            firstName,
            lastName: lastName || "",
            username: username || firstName.toLowerCase(),
            email,
            password,
            role: role || "student"
        });

        await newUser.save();

        const token = jwt.sign(
            { id: newUser._id, email: newUser.email, role: newUser.role },
            SECRET_KEY,
            { expiresIn: '7d' }
        );

        const response = NextResponse.json({ 
            success: true, 
            user: { id: newUser._id, email: newUser.email, firstName, lastName, role: newUser.role }, 
            token 
        });

        response.cookies.set(AUTH_COOKIE.name, token, {
            ...AUTH_COOKIE.options,
            maxAge: 60 * 60 * 24 * 7, // 7 days
        });

        return response;
    } catch (err) {
        console.error("Signup Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}

