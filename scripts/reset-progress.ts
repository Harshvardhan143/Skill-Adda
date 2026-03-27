import mongoose from 'mongoose';
import connectDB from '../src/lib/db';
import { Enrollment } from '../src/lib/models';

const resetProgress = async () => {
    try {
        await connectDB();
        const result = await Enrollment.updateMany({}, {
            $set: {
                progress: 0,
                completedLessons: []
            }
        });
        console.log(`Progress reset for all ${result.modifiedCount} enrollments!`);
    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}
resetProgress();
