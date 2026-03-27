import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: { type: String, required: false },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: "student", enum: ["admin", "student"] },
    status: { type: String, default: 'active', enum: ['active', 'banned', 'suspended'] },
    photo: { type: String },
    createdAt: { type: Date, default: Date.now }
});

const courseSchema = new mongoose.Schema({
    title: String,
    description: String,
    category: { type: String, default: 'General' },
    featured: { type: Boolean, default: false },
    image: { type: String, default: 'https://placehold.co/600x400' },
    type: { type: String, default: 'Free' },
    price: { type: Number, default: 0 },
    duration: { type: String, default: '10 Hours' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    modules: [{
        title: String,
        description: String,
        lessons: [{
            title: String,
            description: String,
            duration: String,
            content: String,
            videoUrl: String,
            materials: [{
                title: String,
                type: { type: String },
                filePath: String
            }]
        }],
        quiz: [{
            question: String,
            options: [String],
            correctAnswer: String,
            marks: { type: Number, default: 1 }
        }]
    }],
    assignments: [{
        title: String,
        description: String,
        dueDate: Date,
        totalMarks: Number
    }],
    offerCertificate: { type: Boolean, default: false },
    certificateLink: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now }
});

const enrollmentSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    paymentStatus: { type: String, default: 'free', enum: ['free', 'pending', 'completed'] },
    paymentMethod: { type: String, default: '' },
    transactionId: { type: String, default: '' },
    progress: { type: Number, default: 0 },
    completedLessons: [{ type: String }],
    quizScores: { type: Map, of: Number, default: {} },
    enrollmentDate: { type: Date, default: Date.now }
});

// Check if the models are already defined to prevent OverwriteModelError in Next.js development
export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);
export const Enrollment = mongoose.models.Enrollment || mongoose.model('Enrollment', enrollmentSchema);

const transactionSchema = new mongoose.Schema({
    enrollmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment' },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    gateway: { type: String, required: true },
    transactionId: { type: String, required: true },
    status: { type: String, required: true, enum: ['success', 'failed', 'pending'] },
    createdAt: { type: Date, default: Date.now },
});

export const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
