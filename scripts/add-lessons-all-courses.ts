import mongoose from 'mongoose';
import connectDB from '../src/lib/db';
import { Course } from '../src/lib/models';

const VIDEO_URLS = [
    "https://www.youtube.com/embed/8nAqcugOSRo", // Jujutsu Kaisen OP
    "https://www.youtube.com/embed/6TolbTZXDjI", // Attack on Titan OP
    "https://www.youtube.com/embed/pmanD_s7G3U", // Demon Slayer OP
    "https://www.youtube.com/embed/OqjgO5KceS8", // Spy x Family OP
    "https://www.youtube.com/embed/dFlDRhvM4L0", // Chainsaw Man OP
    "https://www.youtube.com/embed/2dtFyaKHLyA", // Naruto OP
    "https://www.youtube.com/embed/S8_YwFLCh4U", // One Piece OP
    "https://www.youtube.com/embed/ASeQYItrXN0"  // Bleach OP
];

const runUpdate = async () => {
    try {
        console.log("Connecting to the database...");
        await connectDB();

        console.log("Fetching all courses...");
        const courses = await Course.find();

        let updatedCount = 0;
        for (const course of courses) {
            let videoIndex = Math.floor(Math.random() * VIDEO_URLS.length);
            const newModules = Array.from({ length: 3 }, (_, moduleIndex) => ({
                title: `Module ${moduleIndex + 1}: Core Concepts`,
                description: `Complete content for module ${moduleIndex + 1}`,
                lessons: Array.from({ length: 4 }, (_, lessonIndex) => {
                    const vIndex = videoIndex % VIDEO_URLS.length;
                    videoIndex++;
                    return {
                        title: `Lesson ${lessonIndex + 1}: Topic ${(moduleIndex * 4) + lessonIndex + 1}`,
                        content: `This is the comprehensive content for Lesson ${(moduleIndex * 4) + lessonIndex + 1}.`,
                        videoUrl: VIDEO_URLS[vIndex]
                    };
                })
            }));

            course.modules = newModules;
            await course.save();
            updatedCount++;
        }

        console.log(`Successfully updated ${updatedCount} courses with new modules and varied videos!`);

    } catch (err) {
        console.error("Error during updating courses:", err);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
};

runUpdate();
