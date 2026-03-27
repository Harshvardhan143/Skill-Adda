'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

interface Course {
    _id: string;
    title: string;
    category: string;
    featured: boolean;
    type: string;
    duration: string;
    createdAt: string;
}

export default function CourseManagement() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchCourses();
    }, []);

    const fetchCourses = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/admin/courses', { credentials: 'include' });
            const data = await res.json();
            if (data.success) {
                setCourses(data.courses);
            } else {
                toast.error(data.error || 'Failed to fetch courses');
            }
        } catch (error) {
            toast.error('Network error finding courses');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: string, title: string) => {
        if (!confirm(`Are you sure you want to permanently delete course: ${title}?`)) return;

        try {
            const res = await fetch(`/api/admin/courses/${id}`, {
                method: 'DELETE',
                credentials: 'include',
            });
            const data = await res.json();
            if (data.success) {
                toast.success('Course deleted');
                setCourses(courses.filter(c => c._id !== id));
            } else {
                toast.error(data.error || 'Failed to delete');
            }
        } catch (err) {
            toast.error('Network error');
        }
    };

    if (isLoading) return <div className="text-gray-400">Loading Courses...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">Course Management</h1>
                <Link
                    href="/admin/courses/create"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white font-medium shadow-lg shadow-blue-500/20 transition-colors"
                >
                    + Create New Course
                </Link>
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-800 border-b border-gray-700 text-sm tracking-wide text-gray-400">
                                <th className="p-4 font-semibold uppercase">Course Title</th>
                                <th className="p-4 font-semibold uppercase">Category</th>
                                <th className="p-4 font-semibold uppercase">Type</th>
                                <th className="p-4 font-semibold uppercase">Featured</th>
                                <th className="p-4 font-semibold uppercase text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700/50">
                            {courses.map((course) => (
                                <tr key={course._id} className="hover:bg-gray-700/30 transition-colors">
                                    <td className="p-4">
                                        <div className="font-medium text-white">{course.title}</div>
                                        <div className="text-sm text-gray-400">{course.duration}</div>
                                    </td>
                                    <td className="p-4 text-gray-300">{course.category}</td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${course.type === 'Paid' ? 'bg-blue-500/10 text-blue-400 border border-indigo-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'
                                            }`}>
                                            {course.type || 'Free'}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${course.featured ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 'text-gray-500'
                                            }`}>
                                            {course.featured ? 'Yes' : 'No'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right space-x-2">
                                        <Link
                                            href={`/course/${course._id}`}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg text-blue-400 hover:bg-blue-500/10 transition-colors"
                                            target="_blank"
                                        >
                                            Preview
                                        </Link>
                                        <Link
                                            href={`/admin/courses/${course._id}/edit`}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-700 text-white hover:bg-gray-600 transition-colors"
                                        >
                                            Edit
                                        </Link>
                                        <button
                                            onClick={() => handleDelete(course._id, course.title)}
                                            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/50 transition-colors"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {courses.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-gray-400">
                                        No courses available. Create one to get started!
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
