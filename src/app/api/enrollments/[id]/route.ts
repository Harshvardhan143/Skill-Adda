import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment, Course } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        await connectDB();
        const { id } = await params;

        const enrollment = await Enrollment.findOne({ _id: id, studentId: decoded.id }).populate('courseId');
        if (!enrollment) {
            return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, enrollment });
    } catch (err) {
        console.error("Enrollment Fetch Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
