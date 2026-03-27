'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

interface User {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    status: string;
    createdAt: string;
    enrollments?: {
        courseId: string;
        title: string;
        type: string;
        progress: number;
    }[];
}

export default function UserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '', role: '', status: '' });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/admin/users', { credentials: 'include' });
            const data = await res.json();
            if (data.success) {
                setUsers(data.users);
            } else {
                toast.error(data.error || 'Failed to fetch users');
            }
        } catch (error) {
            toast.error('Network error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: string, email: string) => {
        if (!confirm(`Are you sure you want to permanently delete user ${email}?`)) return;

        try {
            const res = await fetch(`/api/admin/users/${id}`, {
                method: 'DELETE',
                credentials: 'include',
            });
            const data = await res.json();
            if (data.success) {
                toast.success('User deleted successfully');
                setUsers(users.filter(u => u._id !== id));
            } else {
                toast.error(data.error || 'Failed to delete');
            }
        } catch (err) {
            toast.error('Network error');
        }
    };

    const openEditModal = (user: User) => {
        setEditingUser(user);
        setEditForm({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            status: user.status
        });
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        try {
            const res = await fetch(`/api/admin/users/${editingUser._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(editForm)
            });
            const data = await res.json();

            if (data.success) {
                toast.success('User updated successfully');
                setUsers(users.map(u => u._id === editingUser._id ? { ...u, ...editForm } : u));
                setIsEditModalOpen(false);
            } else {
                toast.error(data.error || 'Failed to update user');
            }
        } catch (err) {
            toast.error('Network error');
        }
    };

    if (isLoading) return <div className="text-gray-400">Loading Users...</div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h1 className="text-2xl font-bold text-white">User Management</h1>
                
                {!isLoading && users.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                        {(() => {
                            let totalE = 0, freeE = 0, paidE = 0;
                            users.forEach(u => {
                                if (u.enrollments) {
                                    totalE += u.enrollments.length;
                                    u.enrollments.forEach(e => {
                                        if (e.type === 'Free') freeE++;
                                        else if (e.type === 'Paid') paidE++;
                                    });
                                }
                            });
                            return (
                                <>
                                    <div className="bg-gray-800/50 border border-gray-700 px-4 py-2 rounded-lg flex items-center gap-3">
                                        <span className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Total</span>
                                        <span className="text-lg font-bold text-white">{totalE}</span>
                                    </div>
                                    <div className="bg-green-500/5 border border-green-500/20 px-4 py-2 rounded-lg flex items-center gap-3">
                                        <span className="text-green-400/70 text-xs font-semibold uppercase tracking-wider">Free</span>
                                        <span className="text-lg font-bold text-green-400">{freeE}</span>
                                    </div>
                                    <div className="bg-blue-500/5 border border-blue-500/20 px-4 py-2 rounded-lg flex items-center gap-3">
                                        <span className="text-blue-400/70 text-xs font-semibold uppercase tracking-wider">Paid</span>
                                        <span className="text-lg font-bold text-blue-400">{paidE}</span>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                )}
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-800 border-b border-gray-700 text-sm tracking-wide text-gray-400">
                                <th className="p-4 font-semibold uppercase">User</th>
                                <th className="p-4 font-semibold uppercase">Role</th>
                                <th className="p-4 font-semibold uppercase">Status</th>
                                <th className="p-4 font-semibold uppercase">Enrollments</th>
                                <th className="p-4 font-semibold uppercase">Joined</th>
                                <th className="p-4 font-semibold uppercase text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700/50">
                            {users.map((user) => (
                                <tr key={user._id} className="hover:bg-gray-700/30 transition-colors">
                                    <td className="p-4">
                                        <div className="font-medium text-white">{user.firstName} {user.lastName}</div>
                                        <div className="text-sm text-gray-400">{user.email}</div>
                                    </td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                            }`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.status === 'active' ? 'bg-green-500/10 text-green-400' :
                                            user.status === 'banned' ? 'bg-red-500/10 text-red-400' :
                                                'bg-yellow-500/10 text-yellow-400'
                                            }`}>
                                            {user.status}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        {user.enrollments && user.enrollments.length > 0 ? (
                                            <div className="flex gap-3">
                                                {(() => {
                                                    const free = user.enrollments.filter(e => e.type === 'Free').length;
                                                    const paid = user.enrollments.filter(e => e.type === 'Paid').length;
                                                    return (
                                                        <>
                                                            <div className="px-4 py-2 rounded-xl bg-green-500/10 border border-green-500/20 flex flex-col items-center min-w-[70px]">
                                                                <span className="text-[10px] text-green-500/80 font-bold uppercase tracking-wider mb-0.5">Free</span>
                                                                <span className="text-lg font-black text-green-400 leading-none">{free}</span>
                                                            </div>
                                                            <div className="px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 flex flex-col items-center min-w-[70px]">
                                                                <span className="text-[10px] text-blue-500/80 font-bold uppercase tracking-wider mb-0.5">Paid</span>
                                                                <span className="text-lg font-black text-blue-400 leading-none">{paid}</span>
                                                            </div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-500 italic pl-2">No enrollments</span>
                                        )}
                                    </td>
                                    <td className="p-4 text-sm text-gray-300">
                                        {new Date(user.createdAt).toLocaleDateString()}
                                    </td>
                                    <td className="p-4 text-right space-x-2">
                                        {user.role !== 'admin' && (
                                            <>
                                                <button
                                                    onClick={() => openEditModal(user)}
                                                    className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-700 text-white hover:bg-gray-600 transition-colors"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(user._id, user.email)}
                                                    className="px-3 py-1.5 text-sm font-medium rounded-lg bg-red-900/30 text-red-400 border border-red-800/50 hover:bg-red-900/50 transition-colors"
                                                >
                                                    Delete
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Edit Modal */}
            {isEditModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-2xl w-full max-w-md">
                        <h2 className="text-xl font-bold text-white mb-4">Edit User</h2>
                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">First Name</label>
                                    <input type="text" value={editForm.firstName} onChange={e => setEditForm({ ...editForm, firstName: e.target.value })} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" required />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Last Name</label>
                                    <input type="text" value={editForm.lastName} onChange={e => setEditForm({ ...editForm, lastName: e.target.value })} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" required />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Email</label>
                                <input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Role</label>
                                    <select value={editForm.role} onChange={e => setEditForm({ ...editForm, role: e.target.value })} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500">
                                        <option value="student">Student</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Status</label>
                                    <select value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500">
                                        <option value="active">Active</option>
                                        <option value="suspended">Suspended</option>
                                        <option value="banned">Banned</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end space-x-3 mt-6">
                                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 rounded-lg text-gray-400 hover:text-white transition-colors">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors font-medium">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
