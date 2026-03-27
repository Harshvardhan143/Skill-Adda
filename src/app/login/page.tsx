"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from 'react-hot-toast';

export default function LoginPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
                credentials: 'include', // ensure cookie is accepted
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Only store a simple flag — the JWT cookie carries all auth state.
                // Clean up any stale keys from previous sessions.
                localStorage.setItem("isAuthenticated", "true");
                for (const key of Object.keys(localStorage)) {
                    if (key !== "isAuthenticated") localStorage.removeItem(key);
                }
                if (data.user.role === 'admin') {
                    toast.success('Admin Login Successful! Redirecting to Admin Panel...');
                    router.push('/admin');
                } else {
                    toast.success('Login Successful! Redirecting to Course Catalog...');
                    router.push('/course');
                }
            } else {
                setError(data.error || "Invalid email or password");
                setIsLoading(false);
            }
        } catch (err) {
            setError("Failed to connect to the server.");
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError("");
    };

    return (
        <div className="relative flex items-center justify-center min-h-screen bg-transparent text-foreground overflow-hidden px-4">
            {/* Background Aesthetic */}
            <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-pulse"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-pulse" style={{ animationDelay: '2s' }}></div>

            <div className="relative z-10 w-full max-w-md glass-card text-foreground/70 backdrop-blur-2xl border border-white p-10 rounded-4xl shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] transition-transform duration-500 hover:scale-[1.01]">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-linear-to-br from-blue-500 to-purple-600 rounded-2xl mx-auto mb-4 shadow-lg flex items-center justify-center">
                        <svg className="w-8 h-8 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                    </div>
                    <h1 className="text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">Login to Skill Adda</h1>
                    <p className="text-slate-600 font-medium tracking-wide">Enter your details to access your account</p>
                </div>

                {error && (
                    <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm text-center font-semibold animate-pulse">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-slate-800 mb-2 ml-1">Email Address</label>
                        <input
                            type="email"
                            name="email"
                            required
                            className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium shadow-sm"
                            placeholder="xyz@example.com"
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-2 ml-1">
                            <label className="block text-sm font-bold text-slate-800">Password</label>
                            <Link href="/forgot-password" className="text-sm text-blue-400 hover:text-blue-300 font-bold transition-colors">
                                Forgot password?
                            </Link>
                        </div>
                        <input
                            type="password"
                            name="password"
                            required
                            className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium shadow-sm"
                            placeholder="••••••••"
                            onChange={handleChange}
                        />
                    </div>

                    <div className="flex items-center ml-1">
                        <input
                            id="remember-me"
                            type="checkbox"
                            className="h-4 w-4 rounded border-white/20 glass-card text-foreground text-blue-400 focus:ring-4 focus:ring-blue-500/20"
                        />
                        <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-700 font-semibold cursor-pointer">
                            Remember me
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className={`relative w-full py-4 text-white font-bold rounded-xl shadow-[0_10px_20px_rgba(59,130,246,0.3)] transform transition-all active:scale-95 text-lg ${isLoading ? 'bg-slate-400 cursor-not-allowed shadow-none' : 'bg-linear-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
                            }`}
                    >
                        {isLoading ? 'Signing In...' : 'Sign In'}
                    </button>
                </form>

                <div className="mt-8 text-center text-slate-700 font-medium">
                    Don't have an account?{" "}
                    <Link href="/signup" className="text-blue-400 hover:text-blue-800 font-bold transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-600 after:transition-all">
                        Sign up for free
                    </Link>
                </div>
            </div>
        </div>
    );
}
