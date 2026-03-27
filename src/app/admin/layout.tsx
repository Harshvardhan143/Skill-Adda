'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const verifyAdmin = async () => {
            // Check presence of the auth flag first (instant, no network)
            if (!localStorage.getItem("isAuthenticated")) {
                router.push("/login");
                return;
            }
            try {
                const res = await fetch("/api/me", { credentials: "include" });
                if (res.status === 401) {
                    localStorage.removeItem("isAuthenticated");
                    router.push("/login");
                    return;
                }
                const data = await res.json();
                if (!data.success || data.user.role !== "admin") {
                    router.push("/course");
                    return;
                }
                setIsAuthorized(true);
            } catch {
                router.push("/login");
            } finally {
                setIsLoading(false);
            }
        };

        verifyAdmin();
    }, [router]);

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">Loading Admin Panel...</div>;
    }

    if (!isAuthorized) {
        return null; // Will redirect
    }

    return (
        <div className="min-h-screen bg-gray-900 flex text-white font-sans">
            {/* Sidebar */}
            <aside className="w-64 bg-gray-800 border-r border-gray-700 flex flex-col">
                <div className="p-6 border-b border-gray-700">
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                        Skill Adda Admin
                    </h1>
                </div>
                <nav className="flex-1 p-4 space-y-2">
                    <Link href="/admin" className="block px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors">
                        Dashboard
                    </Link>
                    <Link href="/admin/users" className="block px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors">
                        User Management
                    </Link>
                    <Link href="/admin/courses" className="block px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors">
                        Course Management
                    </Link>
                </nav>
                <div className="p-4 border-t border-gray-700 space-y-2">
                    <Link href="/course" className="block px-4 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-700 hover:text-white transition-colors">
                        &larr; Exit Admin
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
                <header className="h-16 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-8">
                    <h2 className="text-xl font-semibold">Admin Control Panel</h2>
                    <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-400">Connected as Administrator</span>
                        <div className="h-6 w-px bg-gray-700 mx-2"></div>
                        <button
                            onClick={async () => {
                                await fetch('/api/logout', { method: 'POST', credentials: 'include' });
                                localStorage.removeItem("isAuthenticated");
                                router.push("/login");
                            }}
                            className="px-4 py-1.5 rounded-lg text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 hover:border-red-500/50 transition-colors"
                        >
                            Log out
                        </button>
                    </div>
                </header>
                <div className="flex-1 overflow-auto p-8 bg-gray-900">
                    {children}
                </div>
            </main>
        </div>
    );
}
