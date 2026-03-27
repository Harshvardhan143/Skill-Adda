import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment, Course } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> | { id: string } }) {
    try {
        await connectDB();
        const decodedUser = verifyAuth(req);
        if (!decodedUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const resolvedParams = await params;
        const body = await req.json();
        const { completedLessonId, progress: manualProgress } = body;

        const enrollment = await Enrollment.findOne({ _id: resolvedParams.id, studentId: decodedUser.id }).populate('courseId');

        if (!enrollment) return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });

        if (completedLessonId && !enrollment.completedLessons.includes(completedLessonId)) {
            enrollment.completedLessons.push(completedLessonId);
        }

        const course = enrollment.courseId as any;
        let totalLessons = 0;
        if (course && course.modules) {
            course.modules.forEach((module: any) => {
                totalLessons += (module.lessons ? module.lessons.length : 0);
            });
        }

        if (totalLessons > 0) {
            const completedCount = enrollment.completedLessons.length;
            enrollment.progress = Math.min(100, Math.round((completedCount / totalLessons) * 100));
        }

        if (manualProgress !== undefined) {
            enrollment.progress = manualProgress;
        }

        await enrollment.save();

        return NextResponse.json({
            success: true,
            progress: enrollment.progress,
            completedLessons: enrollment.completedLessons,
        });
    } catch (err) {
        console.error("Update Progress Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
