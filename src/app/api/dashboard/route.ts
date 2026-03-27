import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const decodedUser = verifyAuth(req);
        
        if (!decodedUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const fullUser = await User.findOne({ email: decodedUser.email });
        if (fullUser) {
            return NextResponse.json({
                message: "Welcome to your dashboard!",
                user: { ...decodedUser, ...fullUser.toObject() }
            });
        } else {
            return NextResponse.json({ message: "Welcome to your dashboard!", user: decodedUser });
        }
    } catch (err) {
        console.error("Dashboard Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
