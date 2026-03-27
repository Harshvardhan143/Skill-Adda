import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Course } from '@/lib/models';
import { verifyAuth, requireRole } from '@/lib/auth';
import { uploadToS3 } from '@/lib/s3';

export async function GET(req: NextRequest) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded || !requireRole(decoded, ['admin'])) {
            return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
        }

        await connectDB();
        const courses = await Course.find({}).populate('createdBy', 'firstName lastName email');
        return NextResponse.json({ success: true, courses });
    } catch (err) {
        console.error("Admin Fetch Courses Error:", err);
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

        const formData = await req.formData();
        const title = formData.get('title') as string;
        const description = formData.get('description') as string;
        const type = (formData.get('type') as string) || 'Free';
        let price = Number(formData.get('price')) || 0;
        if (type === 'Paid' && price <= 0) price = 299; // Default if not set for paid course
        const duration = (formData.get('duration') as string) || '10 Hours';
        const category = (formData.get('category') as string) || 'General';
        const featured = formData.get('featured') === 'true';
        const offerCertificate = formData.get('offerCertificate') === 'true';
        const certificateLink = (formData.get('certificateLink') as string) || '';

        let modules: any[] = [];
        let assignments: any[] = [];
        const modulesStr = formData.get('modules') as string;
        const assignmentsStr = formData.get('assignments') as string;
        if (modulesStr) try { modules = JSON.parse(modulesStr); } catch (e) { }
        if (assignmentsStr) try { assignments = JSON.parse(assignmentsStr); } catch (e) { }

        // Handle lesson video uploads to S3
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
                if (modules[mIndex]?.lessons?.[lIndex]) {
                    modules[mIndex].lessons[lIndex].videoUrl = videoUrl;
                }
            }
        }

        // Handle course image upload to S3
        let imageUrl = "https://placehold.co/600x400";
        const imageField = formData.get('image');
        if (imageField && typeof imageField !== 'string') {
            const file = imageField as File;
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            const filename = `${Date.now()}-${Math.round(Math.random() * 1E9)}${file.name.substring(file.name.lastIndexOf('.'))}`;
            imageUrl = await uploadToS3(buffer, filename, file.type);
        } else if (imageField && typeof imageField === 'string' && imageField.startsWith('http')) {
            imageUrl = imageField;
        }

        const newCourse = new Course({
            title, description, category, featured, type, price,
            duration, image: imageUrl, modules, assignments,
            offerCertificate, certificateLink,
            createdBy: decoded.id
        });

        await newCourse.save();
        return NextResponse.json({ success: true, course: newCourse });
    } catch (err) {
        console.error("Admin Create Course Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
