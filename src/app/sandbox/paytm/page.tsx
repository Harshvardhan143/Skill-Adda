"use client";

import { useSearchParams, useRouter } from 'next/navigation';
import { useState, Suspense } from 'react';
import { toast } from 'react-hot-toast';

function SandboxPaytmInner() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const enrollmentId = searchParams.get('enrollmentId');
    const returnPath = searchParams.get('return') || '/course';
    const [loading, setLoading] = useState(false);
    const [selectedBank, setSelectedBank] = useState('gehlot');

    const handlePayment = async (status: 'success' | 'failed') => {
        setLoading(true);
        try {
            const res = await fetch('/api/payment/callback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    enrollmentId,
                    gateway: 'paytm',
                    status,
                    transactionId: `TXN_${Math.random().toString(36).substr(2, 9).toUpperCase()}`
                })
            });
            const data = await res.json();
            if (data.success) {
                if (status === 'success') {
                    toast.success('Payment Successful!');
                    router.push(returnPath); 
                } else {
                    toast.error('Payment Failed');
                    router.push(`/checkout/${enrollmentId}`);
                }
            } else {
                toast.error('Payment callback failed.');
            }
        } catch (err) {
            toast.error('Payment processing error');
        } finally {
            setLoading(false);
        }
    };

    if (!enrollmentId) return <div className="text-center p-20">Invalid Session</div>;

    return (
        <div className="min-h-screen bg-(--background) flex items-center justify-center p-6 text-(--foreground) relative overflow-hidden">
            {/* Ambient Backgrounds */}
            <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-600/30 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-purple-600/20 rounded-full blur-[100px] pointer-events-none mix-blend-screen"></div>

            <div className="max-w-lg w-full relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
                
                <div className="backdrop-blur-2xl bg-(--card) rounded-[2rem] shadow-2xl border border-(--glass-border) overflow-hidden relative">
                    {loading && (
                        <div className="absolute inset-0 bg-(--background) opacity-90 backdrop-blur-sm z-50 flex flex-col items-center justify-center fade-in duration-300">
                            <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                            <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent animate-pulse">Processing Payment...</h2>
                            <p className="text-sm font-bold mt-2 text-(--foreground) opacity-80">Please do not close this window</p>
                        </div>
                    )}
                    
                    <div className="p-8 border-b border-(--glass-border) flex justify-between items-center bg-(--glass)">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                                <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                            </div>
                            <div>
                                <h1 className="text-2xl font-black bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Paytm Engine</h1>
                                <p className="text-xs font-bold text-(--foreground) opacity-60 uppercase tracking-widest mt-0.5">Mock Environment</p>
                            </div>
                        </div>
                        <span className="bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase shadow-[0_0_15px_-3px_rgba(234,179,8,0.3)]">Sandbox</span>
                    </div>

                    <div className="p-8 space-y-8">
                        <div className="space-y-4">
                            <label className="block text-sm font-black text-(--foreground) opacity-90 uppercase tracking-wider">Processing Bank</label>
                            <div className="relative group">
                                <select 
                                    value={selectedBank}
                                    onChange={(e) => setSelectedBank(e.target.value)}
                                    className="w-full bg-(--input-bg) border-2 border-(--input-border) rounded-2xl p-4 pl-5 focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 font-bold text-lg text-(--foreground) appearance-none cursor-pointer hover:opacity-90 transition-all">
                                    <option value="gehlot" className="bg-(--background) text-(--foreground)">Gehlot Cooperative Bank</option>
                                    <option value="sbi" className="bg-(--background) text-(--foreground)">State Bank of India</option>
                                    <option value="hdfc" className="bg-(--background) text-(--foreground)">HDFC Bank</option>
                                    <option value="icici" className="bg-(--background) text-(--foreground)">ICICI Bank</option>
                                </select>
                                <div className="absolute inset-y-0 right-5 flex items-center pointer-events-none group-hover:text-blue-400 transition-colors">
                                    <svg className="w-5 h-5 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                </div>
                            </div>
                        </div>

                        <div className="bg-blue-600/10 p-5 rounded-2xl border border-blue-600/20 flex gap-4">
                            <div className="flex-shrink-0 mt-0.5">
                                <svg className="w-6 h-6 text-blue-600 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed font-bold">
                                Dev environment active. No real funds will be deducted from your simulated account.
                            </p>
                        </div>

                        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <button 
                                disabled={loading}
                                onClick={() => handlePayment('failed')}
                                className="w-full group relative overflow-hidden py-4 rounded-xl font-bold bg-transparent border-2 border-red-500/30 text-red-400 hover:border-red-500 hover:bg-red-500/10 transition-all disabled:opacity-50">
                                <span className="relative z-10 flex items-center justify-center gap-2">
                                    <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    Simulate Failure
                                </span>
                            </button>
                            <button 
                                disabled={loading}
                                onClick={() => handlePayment('success')}
                                className="w-full relative group overflow-hidden py-4 rounded-xl font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_30px_-5px_rgba(37,99,235,0.5)] transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50">
                                <span className="relative z-10 flex items-center justify-center gap-2">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    Authorize Payment
                                </span>
                                <div className="absolute inset-0 h-full w-full bg-linear-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] skew-x-[-15deg] group-hover:animate-[shimmer_1.5s_infinite]"></div>
                            </button>
                        </div>
                    </div>
                </div>
                <div className="text-center mt-6">
                    <p className="text-slate-500 text-xs font-medium">Sandbox Simulator System v2.0</p>
                </div>
            </div>
        </div>
    );
}

export default function SandboxPaytm() {
    return (
        <Suspense fallback={<div className="p-20 text-center animate-pulse">Loading Sandbox...</div>}>
            <SandboxPaytmInner />
        </Suspense>
    );
}
