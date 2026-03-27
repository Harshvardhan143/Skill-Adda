const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

require('dotenv').config({ path: '.env.local' });
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/lms_db';

const userSchema = new mongoose.Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: "student", enum: ["admin", "student"] },
});

// Avoid OverwriteModelError if it exists though it shouldn't here
const User = mongoose.models.User || mongoose.model('User', userSchema);

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash('admin123', salt);
        const existing = await User.findOne({ email: 'admin@lms.com' });

        if (!existing) {
            await User.create({
                firstName: 'Admin',
                lastName: 'User',
                email: 'admin@lms.com',
                password: passwordHash,
                role: 'admin'
            });
            console.log('Admin user created successfully with password "password"');
        } else {
            console.log('Admin user already exists.');
            existing.password = passwordHash;
            await existing.save();
            console.log('Admin password reset to "password"');
        }
    } catch (error) {
        console.error('Error seeding admin:', error);
    } finally {
        await mongoose.disconnect();
    }
}

seed();
