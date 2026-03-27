import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User, Course, Enrollment } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        await connectDB();

        const totalUsers = await User.countDocuments();
        const totalCourses = await Course.countDocuments();
        const totalEnrollments = await Enrollment.countDocuments();

        const enrollmentsWithDetails = await Enrollment.find({}).populate('courseId', 'type').lean();
        const freeEnrollments = enrollmentsWithDetails.filter((e: any) => e.courseId?.type === 'Free').length;
        const paidEnrollments = enrollmentsWithDetails.filter((e: any) => e.courseId?.type === 'Paid').length;

        // Simple metric for demonstration
        const activeSessions = Math.floor(totalUsers * 0.4);

        return NextResponse.json({
            success: true,
            stats: {
                totalUsers,
                totalCourses,
                totalEnrollments,
                freeEnrollments,
                paidEnrollments,
                activeSessions
            }
        });
    } catch (err) {
        console.error("Fetch Admin Stats Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
