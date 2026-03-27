import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
    region: process.env.AWS_REGION || "ap-south-1",
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
    },
});

export async function uploadToS3(buffer: Buffer, filename: string, mimetype: string): Promise<string> {
    const bucketName = process.env.AWS_S3_BUCKET_NAME;

    if (!bucketName) {
        throw new Error("AWS_S3_BUCKET_NAME environment variable is missing.");
    }

    const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: `uploads/${filename}`,
        Body: buffer,
        ContentType: mimetype,
    });

    await s3Client.send(command);

    // Instead of forcing the user to make their S3 bucket public,
    // we return a secure local proxy URL that uses their existing credentials to stream it!
    return `/api/image?key=uploads/${filename}`;
}
