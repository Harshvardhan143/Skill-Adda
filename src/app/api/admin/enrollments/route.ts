import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        await connectDB();
        
        // Fetch enrollments populated with student and course info
        const enrollments = await Enrollment.find({})
            .populate('studentId', 'firstName lastName email')
            .populate('courseId', 'title price type')
            .sort({ enrollmentDate: -1 });

        return NextResponse.json({ success: true, enrollments });
    } catch (err) {
        console.error("Admin Fetch Enrollments Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
