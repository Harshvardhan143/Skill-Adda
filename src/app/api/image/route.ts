import { NextRequest, NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
    region: process.env.AWS_REGION || "ap-south-1",
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
});

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const key = searchParams.get("key");

        if (!key) {
            return NextResponse.json({ error: "Missing key parameter" }, { status: 400 });
        }

        const bucketName = process.env.AWS_S3_BUCKET_NAME;

        if (!bucketName) {
            return NextResponse.json({ error: "AWS bucket configuration missing" }, { status: 500 });
        }

        const command = new GetObjectCommand({
            Bucket: bucketName,
            Key: key,
        });

        const s3Response = await s3Client.send(command);

        if (!s3Response.Body) {
             return NextResponse.json({ error: "Image body empty" }, { status: 404 });
        }

        // Safely convert AWS streaming body to byte array to seamlessly pass to Next.js Response
        const responseBody = await s3Response.Body.transformToByteArray();
        
        let headers = new Headers();
        headers.set('Content-Type', s3Response.ContentType || 'image/jpeg');
        headers.set('Cache-Control', 'public, max-age=31536000'); // Cache for excellent performance
        
        return new NextResponse(Buffer.from(responseBody), {
            status: 200,
            headers,
        });

    } catch (error: any) {
        if (error.name === 'NoSuchKey') {
            return NextResponse.json({ error: "Image not found" }, { status: 404 });
        }
        console.error("S3 proxy error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
