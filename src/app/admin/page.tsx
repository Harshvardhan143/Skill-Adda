'use client';

import { useState, useEffect } from 'react';

interface AdminStats {
    totalUsers: number;
    totalCourses: number;
    totalEnrollments: number;
    freeEnrollments: number;
    paidEnrollments: number;
    activeSessions: number;
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchAdminStats();
    }, []);

    const fetchAdminStats = async () => {
        try {
            const res = await fetch('/api/admin/stats', { credentials: 'include' });
            const data = await res.json();

            if (res.ok && data.success) {
                setStats(data.stats);
            } else {
                setError(data.error || 'Failed to fetch overall stats');
            }
        } catch (err) {
            setError('Network error occurred while fetching stats.');
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) return <div className="text-gray-400">Loading Dashboard Metrics...</div>;
    if (error) return <div className="text-red-400 bg-red-900/20 p-4 rounded-lg border border-red-800/50">{error}</div>;

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">Platform Overview</h1>
            <p className="text-gray-400">Welcome to the Skill Adda administrative dashboard. Here is a high-level view of platform activity.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
                <StatCard title="Total Users" value={stats?.totalUsers || 0} icon="Users" color="from-blue-500 to-cyan-400" />
                <StatCard title="Total Courses" value={stats?.totalCourses || 0} icon="BookOpen" color="from-purple-500 to-pink-500" />
                <StatCard title="Total Enrollments" value={stats?.totalEnrollments || 0} icon="GraduationCap" color="from-indigo-500 to-blue-500" />
                <StatCard title="Free Enrollments" value={stats?.freeEnrollments || 0} icon="Gift" color="from-green-400 to-emerald-600" />
                <StatCard title="Paid Enrollments" value={stats?.paidEnrollments || 0} icon="CreditCard" color="from-orange-400 to-red-500" />
                <StatCard title="Active Sessions" value={stats?.activeSessions || 0} icon="Activity" color="from-gray-400 to-gray-600" />
            </div>

            <div className="mt-12 bg-gray-800 rounded-xl p-6 border border-gray-700">
                <h3 className="text-xl font-semibold mb-4 border-b border-gray-700 pb-2">Quick Actions</h3>
                <div className="flex space-x-4">
                    <a href="/admin/users" className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm font-medium">Manage Users</a>
                    <a href="/admin/courses" className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm font-medium">Manage Courses</a>
                    <a href="/admin/enrollments" className="px-4 py-2 bg-emerald-700/30 hover:bg-emerald-700/50 border border-emerald-500/20 rounded-lg transition-colors text-emerald-400 text-sm font-medium">Manage Payments</a>
                    <a href="/admin/courses/create" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors text-sm font-medium shadow-lg shadow-blue-500/20">Create New Course</a>
                </div>
            </div>
        </div>
    );
}

function StatCard({ title, value, icon, color }: { title: string, value: number, icon: string, color: string }) {
    return (
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 flex flex-col relative overflow-hidden group hover:border-gray-600 transition-all duration-300">
            <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${color}`}></div>
            <span className="text-gray-400 text-sm font-medium mb-2">{title}</span>
            <span className="text-4xl font-bold text-white">{value}</span>
            {/* Optional subtle decorative background element */}
            <div className={`absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br ${color} opacity-10 rounded-full blur-xl group-hover:opacity-20 transition-opacity duration-300`}></div>
        </div>
    );
}
