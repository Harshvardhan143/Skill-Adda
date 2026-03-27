import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { Course } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        
        const url = new URL(req.url);
        
        const page = parseInt(url.searchParams.get("page") || "1");
        const limit = parseInt(url.searchParams.get("limit") || "15");
        const search = url.searchParams.get("search");
        const category = url.searchParams.get("category");
        const type = url.searchParams.get("type");
        const duration = url.searchParams.get("duration");
        const sortBy = url.searchParams.get("sortBy");
        
        const filter: any = {};
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }
        if (category && category !== "All Topics") filter.category = category;
        if (type && type !== "All Types") filter.type = type;
        if (duration && duration !== "All Durations") filter.duration = duration;
        
        const sort: any = {};
        if (sortBy === "oldest") sort.createdAt = 1;
        else sort.createdAt = -1; // newest
        
        const total = await Course.countDocuments(filter);
        const courses = await Course.find(filter)
                                    .sort(sort)
                                    .skip((page - 1) * limit)
                                    .limit(limit);

        return NextResponse.json({ 
            success: true, 
            courses,
            pagination: {
                total,
                page,
                totalPages: Math.ceil(total / limit) || 1
            }
        });
    } catch (err) {
        console.error("Fetch Courses Error:", err);
        return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
}
// POST will no longer be handled here since Admin has /api/admin/courses
