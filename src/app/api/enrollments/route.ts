import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment, Course } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const decodedUser = verifyAuth(req);
        if (!decodedUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const enrollments = await Enrollment.find({ studentId: decodedUser.id }).populate('courseId');

        const enriched = enrollments.map((enrollment: any) => enrollment.toObject());

        return NextResponse.json({ success: true, enrollments: enriched });
    } catch (err) {
        console.error("Enrollments Fetch Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}