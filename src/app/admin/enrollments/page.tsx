'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

interface Enrollment {
    _id: string;
    studentId?: { _id: string, firstName: string, lastName: string, email: string };
    courseId?: { _id: string, title: string, price: number, type: string };
    paymentStatus: string;
    transactionId?: string;
    enrollmentDate: string;
    progress: number;
}

export default function EnrollmentManagement() {
    const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchEnrollments();
    }, []);

    const fetchEnrollments = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/admin/enrollments', { credentials: 'include' });
            const data = await res.json();
            if (data.success) {
                setEnrollments(data.enrollments);
            } else {
                toast.error(data.error || 'Failed to fetch enrollments');
            }
        } catch (error) {
            toast.error('Network error finding enrollments');
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) return <div className="text-gray-400">Loading Enrollment Data...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div className="flex items-center space-x-4">
                    <Link href="/admin" className="text-gray-400 hover:text-white transition-colors">&larr; Back</Link>
                    <h1 className="text-2xl font-bold text-white">Enrollments & Payments</h1>
                </div>
                <button 
                    onClick={fetchEnrollments}
                    className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-all"
                >
                    Refresh List
                </button>
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                        <thead>
                            <tr className="bg-gray-800/50 border-b border-gray-700 text-gray-400 uppercase tracking-tighter">
                                <th className="p-4 font-semibold">Student</th>
                                <th className="p-4 font-semibold">Course</th>
                                <th className="p-4 font-semibold">Status</th>
                                <th className="p-4 font-semibold">Price</th>
                                <th className="p-4 font-semibold">Transaction ID</th>
                                <th className="p-4 font-semibold">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700/50">
                            {enrollments.map((en) => (
                                <tr key={en._id} className="hover:bg-gray-700/30 transition-colors group">
                                    <td className="p-4">
                                        <div className="font-medium text-white">{en.studentId?.firstName} {en.studentId?.lastName}</div>
                                        <div className="text-xs text-gray-500 italic max-w-[150px] truncate">{en.studentId?.email}</div>
                                    </td>
                                    <td className="p-4">
                                        <div className="font-medium text-blue-400">{en.courseId?.title}</div>
                                        <div className="text-xs text-gray-500">{en.courseId?.type || 'Free'}</div>
                                    </td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                                            en.paymentStatus === 'completed' 
                                            ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                                            : en.paymentStatus === 'pending'
                                            ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                                            : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                                        }`}>
                                            {en.paymentStatus === 'free' ? 'FREE' : en.paymentStatus}
                                        </span>
                                    </td>
                                    <td className="p-4 font-medium text-white">
                                        {en.courseId?.type === 'Paid' ? `₹${en.courseId?.price || 0}` : '-'}
                                    </td>
                                    <td className="p-4">
                                        <code className="text-xs text-cyan-400/80 bg-cyan-900/10 px-1.5 py-0.5 rounded border border-cyan-800/20">
                                            {en.transactionId || '---'}
                                        </code>
                                    </td>
                                    <td className="p-4 text-xs text-gray-500">
                                        {new Date(en.enrollmentDate).toLocaleDateString()}
                                    </td>
                                </tr>
                            ))}
                            {enrollments.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-12 text-center text-gray-500 italic">
                                        No enrollment records found.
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
