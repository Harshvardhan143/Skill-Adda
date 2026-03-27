import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Enrollment, Course } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const decodedUser = verifyAuth(req);
        if (!decodedUser) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { courseId } = body;
        const studentId = decodedUser.id;

        // Check if enrollment already exists
        const existingEnrollment = await Enrollment.findOne({ studentId, courseId });
        if (existingEnrollment) {
            // If already enrolled but payment is pending, return the checkout link
            if (existingEnrollment.paymentStatus === 'pending') {
                return NextResponse.json({ 
                    requiresPayment: true, 
                    enrollmentId: existingEnrollment._id 
                });
            }
            return NextResponse.json({ error: "Already enrolled in this course" }, { status: 400 });
        }

        // Check if course is Paid
        const course = await Course.findById(courseId);
        if (!course) {
            return NextResponse.json({ error: "Course not found" }, { status: 404 });
        }

        const isPaid = course.type === 'Paid';

        const newEnrollment = new Enrollment({
            studentId,
            courseId,
            progress: 0,
            completedLessons: [],
            // Paid courses start as 'pending' until payment is confirmed
            paymentStatus: isPaid ? 'pending' : 'free',
        });

        await newEnrollment.save();

        if (isPaid) {
            return NextResponse.json({ 
                requiresPayment: true, 
                enrollmentId: newEnrollment._id,
                price: course.price,
                courseTitle: course.title,
            });
        }

        return NextResponse.json({ success: true, enrollment: newEnrollment });
    } catch (err) {
        console.error("Enrollment Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
