import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment, Transaction } from '@/lib/models';
import mongoose from 'mongoose';

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const { enrollmentId, status, transactionId, gateway } = await req.json();

        if (!mongoose.Types.ObjectId.isValid(enrollmentId)) {
            return NextResponse.json({ error: "Invalid enrollment ID" }, { status: 400 });
        }

        const enrollment = await Enrollment.findById(enrollmentId);
        if (!enrollment) {
            return NextResponse.json({ error: "Enrollment not found" }, { status: 404 });
        }

        // Create transaction record
        await Transaction.create({
            enrollmentId,
            studentId: enrollment.studentId,
            courseId: enrollment.courseId,
            gateway,
            transactionId,
            status
        });

        if (status === 'success') {
            enrollment.paymentStatus = 'completed';
            enrollment.paymentMethod = gateway;
            enrollment.transactionId = transactionId;
            await enrollment.save();
        } else if (status === 'failed') {
            // we can either delete or keep pending. Deleting allows them to enroll anew.
            await Enrollment.deleteOne({ _id: enrollmentId });
        }

        return NextResponse.json({ 
            success: true, 
            status, 
            courseId: enrollment.courseId 
        });
    } catch (err) {
        console.error("Payment Callback Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
