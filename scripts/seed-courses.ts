import mongoose from 'mongoose';
import connectDB from '../src/lib/db';
import { Course } from '../src/lib/models';

const MOCK_CATEGORIES = ['Web Development', 'Data Science', 'Design', 'Marketing', 'Business'];
const MOCK_TYPES = ['Free', 'Paid'];

const generateMockCourses = (count: number) => {
    const courses = [];
    for (let i = 1; i <= count; i++) {
        const category = MOCK_CATEGORIES[Math.floor(Math.random() * MOCK_CATEGORIES.length)];
        const type = MOCK_TYPES[Math.floor(Math.random() * MOCK_TYPES.length)];

        courses.push({
            title: `Ultimate Course on ${category} - Vol ${i}`,
            description: `This is a comprehensive dummy course designed to teach you everything about ${category}. Ideal for beginners and professionals alike. Complete this course to master new skills!`,
            category: category,
            type: type,
            featured: i % 10 === 0, // make every 10th course featured
            image: `https://placehold.co/600x400?text=Course+${i}`,
            duration: `${Math.floor(Math.random() * 20) + 1} Hours`,
            modules: Array.from({ length: 3 }, (_, moduleIndex) => ({
                title: `Module ${moduleIndex + 1}: Core Concepts`,
                description: `Complete content for module ${moduleIndex + 1}`,
                lessons: Array.from({ length: 4 }, (_, lessonIndex) => ({
                    title: `Lesson ${lessonIndex + 1}: Topic ${(moduleIndex * 4) + lessonIndex + 1}`,
                    content: `This is the comprehensive content for Lesson ${(moduleIndex * 4) + lessonIndex + 1}.`,
                    videoUrl: "https://www.youtube.com/embed/8nAqcugOSRo"
                }))
            })),
            createdAt: new Date()
        });
    }
    return courses;
};

const runSeed = async () => {
    try {
        console.log("Connecting to the database...");
        await connectDB();

        console.log("Generating 50 mockup courses...");
        const mockCourses = generateMockCourses(50);

        // Insert into the database
        await Course.insertMany(mockCourses);
        console.log("Successfully inserted 50 courses into the database!");

    } catch (err) {
        console.error("Error during seeding:", err);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

runSeed();
