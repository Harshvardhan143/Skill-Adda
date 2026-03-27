import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Course } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';
import { uploadToS3 } from '@/lib/s3';

export async function PUT(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        const { id } = await context.params;
        await connectDB();

        const course = await Course.findById(id);
        if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

        const formData = await req.formData();

        if (formData.has('title')) course.title = formData.get('title') as string;
        if (formData.has('description')) course.description = formData.get('description') as string;
        if (formData.has('type')) course.type = formData.get('type') as string;
        if (formData.has('price')) {
            let p = Number(formData.get('price'));
            if (course.type === 'Paid' && p <= 0) p = 299;
            course.price = p;
        }
        if (formData.has('duration')) course.duration = formData.get('duration') as string;
        if (formData.has('category')) course.category = formData.get('category') as string;
        if (formData.has('featured')) course.featured = formData.get('featured') === 'true';
        if (formData.has('offerCertificate')) course.offerCertificate = formData.get('offerCertificate') === 'true';
        if (formData.has('certificateLink')) course.certificateLink = formData.get('certificateLink') as string;

        const modulesStr = formData.get('modules') as string;
        const assignmentsStr = formData.get('assignments') as string;
        let parsedModules = course.modules || [];
        if (modulesStr) try { parsedModules = JSON.parse(modulesStr); } catch (e) { }
        if (assignmentsStr) try { course.assignments = JSON.parse(assignmentsStr); } catch (e) { }

        // Handle lesson video uploads → S3
        for (const [key, value] of Array.from(formData.entries())) {
            if (key.startsWith('video_') && value && typeof value !== 'string') {
                const parts = key.split('_');
                const mIndex = parseInt(parts[1], 10);
                const lIndex = parseInt(parts[2], 10);
                const file = value as File;
                const bytes = await file.arrayBuffer();
                const buffer = Buffer.from(bytes);
                const filename = `${Date.now()}-${Math.round(Math.random() * 1E9)}${file.name.substring(file.name.lastIndexOf('.'))}`;
                const videoUrl = await uploadToS3(buffer, filename, file.type);
                if (parsedModules[mIndex]?.lessons?.[lIndex]) {
                    parsedModules[mIndex].lessons[lIndex].videoUrl = videoUrl;
                }
            }
        }

        if (modulesStr || parsedModules.length > 0) {
            course.modules = parsedModules;
        }

        // Handle image upload → S3
        const imageField = formData.get('image');
        if (imageField && typeof imageField !== 'string') {
            const file = imageField as File;
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            const filename = `${Date.now()}-${Math.round(Math.random() * 1E9)}${file.name.substring(file.name.lastIndexOf('.'))}`;
            course.image = await uploadToS3(buffer, filename, file.type);
        } else if (typeof imageField === 'string' && imageField.startsWith('http')) {
            course.image = imageField;
        }

        await course.save();
        return NextResponse.json({ success: true, course });
    } catch (err) {
        console.error("Admin Edit Course Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}

export async function DELETE(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
        }

        const { id } = await context.params;
        await connectDB();

        const deletedCourse = await Course.findByIdAndDelete(id);
        if (!deletedCourse) {
            return NextResponse.json({ error: "Course not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, message: "Course successfully deleted" });
    } catch (err) {
        console.error("Admin Delete Course Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
