import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User, Enrollment, Course } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';
import jwt from 'jsonwebtoken';
import { SECRET_KEY } from '@/lib/auth';

export async function GET(req: NextRequest) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        await connectDB();
        const users = await User.find({}).select('-password').sort({ createdAt: -1 }).lean();
        const enrollments = await Enrollment.find({}).populate('courseId').lean();

        const usersWithEnrollments = users.map((user: any) => {
            const userEnrollments = enrollments.filter(e => e.studentId?.toString() === user._id.toString());
            return {
                ...user,
                enrollments: userEnrollments.map((e: any) => ({
                    courseId: e.courseId?._id,
                    title: e.courseId?.title,
                    type: e.courseId?.type,
                    progress: e.progress
                }))
            };
        });

        return NextResponse.json({ success: true, users: usersWithEnrollments });
    } catch (err) {
        console.error("Admin Fetch Users Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        await connectDB();
        const { firstName, lastName, email, password, role, status } = await req.json();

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
            username: firstName.toLowerCase(),
            email,
            password,
            role: role || "student",
            status: status || 'active'
        });

        await newUser.save();

        return NextResponse.json({
            success: true,
            user: {
                id: newUser._id,
                email: newUser.email,
                firstName,
                lastName,
                role: newUser.role,
                status: newUser.status
            }
        });
    } catch (err) {
        console.error("Admin Create User Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
