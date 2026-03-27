import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import { User } from '@/lib/models';
import connectDB from '@/lib/db';
import { uploadToS3 } from '@/lib/s3';

export async function POST(req: NextRequest) {
    try {
        const decoded = verifyAuth(req);
        if (!decoded) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        await connectDB();

        const formData = await req.formData();
        const file = formData.get('photo') as File | null;

        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = file.name.substring(file.name.lastIndexOf('.'));
        const filename = uniqueSuffix + ext;

        // Upload to AWS S3
        const photoUrl = await uploadToS3(buffer, filename, file.type);

        const user = await User.findOne({ email: decoded.email });
        if (user) {
            user.photo = photoUrl;
            await user.save();
        }

        return NextResponse.json({ success: true, url: photoUrl });
    } catch (error) {
        console.error("Upload error:", error);
        return NextResponse.json({ error: "Database error during upload" }, { status: 500 });
    }
}
