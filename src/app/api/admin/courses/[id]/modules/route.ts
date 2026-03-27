import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Course } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        const resolvedParams = await context.params;
        const { id } = resolvedParams;

        await connectDB();

        const course = await Course.findById(id);
        if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

        const moduleData = await req.json();

        // Append the new module to the course's modules array
        course.modules.push(moduleData);

        await course.save();
        return NextResponse.json({ success: true, course });
    } catch (err) {
        console.error("Admin Add Module Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
