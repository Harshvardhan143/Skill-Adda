import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Course } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> | { id: string } }) {
    try {
        await connectDB();
        const decodedUser = verifyAuth(req);
        if (!decodedUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const params = await context.params;
        const id = params.id;

        if (!id || id.length !== 24) {
            return NextResponse.json({ error: "Invalid course ID" }, { status: 400 });
        }

        const course = await Course.findById(id).lean();
        if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
        
        return NextResponse.json({ success: true, course });
    } catch (err: any) {
        console.error("Fetch Course Error:", err?.message || err);
        return NextResponse.json({ error: "Server error", detail: err?.message }, { status: 500 });
    }
}

