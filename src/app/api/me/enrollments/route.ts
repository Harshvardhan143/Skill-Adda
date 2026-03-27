import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

// ─────────────────────────────────────────────
// GET /api/me/enrollments
// Returns the full list of the current user's enrollments,
// including populated course data and per-course progress.
// ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
    const decoded = verifyAuth(req);
    if (!decoded) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await connectDB();

        const enrollments = await Enrollment.find({ studentId: decoded.id })
            .populate('courseId', 'title description image category type duration modules quiz')
            .sort({ enrollmentDate: -1 });

        const formatted = enrollments.map((e) => ({
            enrollmentId: e._id,
            course: e.courseId,
            progress: e.progress,
            completedLessons: e.completedLessons,
            enrollmentDate: e.enrollmentDate,
            isCompleted: e.progress >= 100,
        }));

        return NextResponse.json({
            success: true,
            total: formatted.length,
            enrollments: formatted,
        });
    } catch (err) {
        console.error('[GET /api/me/enrollments]', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}
