import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { User } from '@/lib/models';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';

const SECRET_KEY = process.env.JWT_SECRET || "my_super_secret_jwt_key_for_auth";

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const body = await req.json();
        const { email } = body;
        
        const user = await User.findOne({ email });

        if (user) {
            const resetToken = jwt.sign({ id: user._id }, SECRET_KEY, { expiresIn: '15m' });
            // In NextJs, host is often dynamic. For now using localhost or env
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
            const resetLink = `${baseUrl}/reset-password?token=${resetToken}`;

            let testAccount = await nodemailer.createTestAccount();
            let transporter = nodemailer.createTransport({
                host: "smtp.ethereal.email",
                port: 587,
                secure: false, 
                auth: {
                    user: testAccount.user, 
                    pass: testAccount.pass, 
                },
            });

            let info = await transporter.sendMail({
                from: '"Skill Adda Support" <no-reply@skilladda.com>', 
                to: email, 
                subject: "Password Reset Request", 
                text: `You requested a password reset. Click the following link: ${resetLink}`, 
                html: `<b>You requested a password reset.</b><br/> <a href="${resetLink}">Click here to reset your password</a>`, 
            });

            console.log("Message sent: %s", info.messageId);
            console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));

            return NextResponse.json({ success: true, message: "Reset link sent to your email! (Check backend terminal for preview link)" });
        } else {
            return NextResponse.json({ success: true, message: "If an account exists, a reset link was sent." });
        }
    } catch (err) {
        console.error("Forgot Password Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
