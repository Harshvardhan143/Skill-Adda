"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from 'react-hot-toast';

export default function SignupPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch('/api/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.error || "Failed to create account");
                setIsLoading(false);
                return;
            }

            // Original success handling:
            // setSuccess(true);
            // setTimeout(() => {
            //     router.push('/login');
            // }, 2000);

            // Updated success handling based on instruction
            if (data.success) {
                toast.success('Signup successful! Please log in.');
                router.push('/login');
                setIsLoading(false); // Assuming 'g(false)' was a typo for setIsLoading(false)
                return;
            }

            // Fallback if data.success is not explicitly true but response was ok
            setSuccess(true);
            setTimeout(() => {
                router.push('/login');
            }, 2000);

        } catch (err) {
            setError("An unexpected error occurred. Please try again.");
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError("");
    };

    return (
        <div className="relative flex items-center justify-center min-h-screen bg-transparent text-foreground overflow-hidden px-4 py-12">
            {/* Background Aesthetic */}
            <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-pink-300 rounded-full mix-blend-multiply filter blur-[120px] opacity-40 animate-pulse"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-300 rounded-full mix-blend-multiply filter blur-[120px] opacity-40 animate-pulse" style={{ animationDelay: '2s' }}></div>

            <div className="relative z-10 w-full max-w-lg glass-card text-foreground/80 backdrop-blur-3xl border border-white p-10 rounded-[2.5rem] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.1)] transition-transform duration-500 hover:scale-[1.01] mt-12">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-linear-to-br from-indigo-500 to-pink-500 rounded-2xl mx-auto mb-4 shadow-lg flex items-center justify-center">
                        <svg className="w-8 h-8 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg>
                    </div>
                    <h1 className="text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">Create Account</h1>
                    <p className="text-slate-600 font-medium tracking-wide">Join us and start your journey</p>
                </div>

                {error && (
                    <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm text-center font-semibold animate-pulse">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm text-center font-bold flex flex-col items-center shadow-sm">
                        <svg className="w-8 h-8 text-green-500 mb-2 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Account created successfully!
                        <span className="text-green-600/80 font-medium text-xs mt-1">Routing to login...</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-800 mb-2 ml-1">First Name</label>
                            <input
                                type="text"
                                name="firstName"
                                required
                                className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium shadow-sm"
                                placeholder="John"
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-800 mb-2 ml-1">Last Name</label>
                            <input
                                type="text"
                                name="lastName"
                                required
                                className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium shadow-sm"
                                placeholder="Doe"
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-800 mb-2 ml-1">Email Address</label>
                        <input
                            type="email"
                            name="email"
                            required
                            className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium shadow-sm"
                            placeholder="name@example.com"
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-800 mb-2 ml-1">Password</label>
                        <input
                            type="password"
                            name="password"
                            required
                            className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium shadow-sm"
                            placeholder="••••••••"
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-800 mb-2 ml-1">Confirm Password</label>
                        <input
                            type="password"
                            name="confirmPassword"
                            required
                            className="w-full px-5 py-4 glass-card text-foreground/50 border border-white/10 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium shadow-sm"
                            placeholder="••••••••"
                            onChange={handleChange}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || success}
                        className={`relative w-full py-4 text-slate-900 font-bold rounded-xl shadow-[0_10px_20px_rgba(79,70,229,0.3)] transform transition-all active:scale-95 text-lg mt-4 ${isLoading || success
                            ? 'bg-slate-400 cursor-not-allowed shadow-none'
                            : 'bg-linear-to-r from-indigo-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700'
                            }`}
                    >
                        {isLoading ? 'Creating Account...' : success ? 'Success!' : 'Create Account'}
                    </button>
                </form>

                <div className="mt-8 text-center text-slate-700 font-medium">
                    Already have an account?{" "}
                    <Link href="/login" className="text-indigo-600 hover:text-indigo-800 font-bold transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:bg-blue-600 after:transition-all">
                        Login here
                    </Link>
                </div>
            </div>
        </div>
    );
}
