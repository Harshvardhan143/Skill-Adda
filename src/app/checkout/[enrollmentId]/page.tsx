"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { paymentGateways } from "@/lib/payment-gateways";
import { toast } from "react-hot-toast";

export default function CheckoutPage({ params }: { params: Promise<{ enrollmentId: string }> }) {
    const router = useRouter();
    const { enrollmentId } = use(params);
    const [enrollment, setEnrollment] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isRedirecting, setIsRedirecting] = useState(false);
    const [selectedGateway, setSelectedGateway] = useState<string>(paymentGateways[0]?.id || "");

    useEffect(() => {
        if (!localStorage.getItem("isAuthenticated")) {
            router.push("/login");
            return;
        }

        fetch(`/api/enrollments/${enrollmentId}`, { credentials: "include" })
            .then(res => res.json())
            .then(data => {
                if (data.success && data.enrollment) {
                    setEnrollment(data.enrollment);
                } else {
                    toast.error("Enrollment not found");
                    router.push("/course");
                }
            })
            .catch(err => {
                console.error("Fetch error:", err);
                toast.error("Failed to fetch enrollment details.");
                router.push("/course");
            })
            .finally(() => setLoading(false));
    }, [enrollmentId, router]);

    if (loading) return (
        <div className="flex justify-center items-center min-h-screen">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
        </div>
    );

    if (!enrollment) return null;

    const course = enrollment.courseId;

    const handleProceed = () => {
        if (!selectedGateway) {
            toast.error("Please select a payment gateway");
            return;
        }
        
        const gateway = paymentGateways.find(g => g.id === selectedGateway);
        if (gateway) {
            setIsRedirecting(true);
            const returnPath = new URLSearchParams(window.location.search).get('return') || '/course';
            // Small delay to let the animation show
            setTimeout(() => {
                router.push(`${gateway.sandboxUrl}?enrollmentId=${enrollmentId}&return=${encodeURIComponent(returnPath)}`);
            }, 800);
        }
    };

    return (
        <div className="min-h-screen pt-32 pb-12 px-6 flex justify-center bg-transparent">
            {isRedirecting && (
                <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300">
                    <div className="relative">
                        <div className="w-24 h-24 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <svg className="w-8 h-8 text-blue-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        </div>
                    </div>
                    <p className="mt-8 text-xl font-bold text-white tracking-widest uppercase animate-pulse">Redirecting to Secure Gateway...</p>
                    <p className="mt-2 text-blue-400/60 text-sm font-medium">Please do not refresh the page.</p>
                </div>
            )}
            {/* Background elements */}
            <div className="fixed top-20 left-10 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl -z-10 mix-blend-screen pointer-events-none animate-pulse"></div>
            <div className="fixed bottom-20 right-10 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-3xl -z-10 mix-blend-screen pointer-events-none"></div>

            <div className="max-w-4xl w-full animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="mb-10 text-center">
                    <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent inline-block drop-shadow-sm">Secure Checkout</h1>
                    <p className="text-foreground opacity-60 text-lg font-medium">Complete your purchase to unlock your learning journey.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                    {/* Order Summary (Left side, takes 2 cols) */}
                    <div className="md:col-span-2 space-y-6">
                        <div className="backdrop-blur-2xl bg-white/5 top-24 border border-white/10 rounded-3xl p-8 shadow-2xl sticky">
                            <h2 className="text-lg font-bold mb-6 text-foreground opacity-90 uppercase tracking-widest flex items-center gap-2">
                                <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                                Order Summary
                            </h2>
                            
                            <div className="flex flex-col gap-5 mb-8">
                                <div className="w-full aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-blue-600/20 to-purple-600/20 shadow-inner p-1 group">
                                    <div className="w-full h-full rounded-xl overflow-hidden relative">
                                        {course.image && !course.image.includes("placehold.co") ? (
                                            <img src={course.image} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center font-black bg-gradient-to-br from-blue-600 to-indigo-700 text-white group-hover:scale-105 transition-transform duration-700">
                                                COURSE
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div>
                                    <h3 className="font-extrabold text-xl leading-snug text-foreground">{course.title}</h3>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className="bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider">{course.category || "General"}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4 pt-6 border-t border-white/10">
                                <div className="flex justify-between font-medium text-foreground opacity-70">
                                    <span>Course Price</span>
                                    <span>₹{course.price || "0"}</span>
                                </div>
                                <div className="flex justify-between font-medium text-emerald-400">
                                    <span>Taxes</span>
                                    <span>Included</span>
                                </div>
                                <div className="flex justify-between items-center font-black text-2xl text-foreground pt-4 border-t border-white/10 border-dashed">
                                    <span>Total</span>
                                    <span className="text-blue-400">₹{course.price || "0"}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Payment Gateways (Right side, takes 3 cols) */}
                    <div className="md:col-span-3 backdrop-blur-2xl bg-white/5 border border-white/10 rounded-3xl p-8 shadow-2xl flex flex-col relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none"></div>
                        
                        <h2 className="text-xl font-bold mb-6 text-foreground flex items-center gap-2">
                            <span className="bg-blue-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-md shadow-blue-500/30">1</span>
                            Select Payment Method
                        </h2>
                        
                        <div className="flex flex-col gap-4 flex-1 mb-10 z-10">
                            {paymentGateways.map(gw => (
                                <label key={gw.id} 
                                    className={`relative flex items-center p-5 rounded-2xl border-2 cursor-pointer transition-all duration-300 group hover:scale-[1.01] ${
                                        selectedGateway === gw.id 
                                            ? "border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-900/20" 
                                            : "border-white/10 hover:border-white/30 bg-black/20"
                                    }`}>
                                    <div className="flex-shrink-0 relative flex items-center justify-center">
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                                            selectedGateway === gw.id ? "border-blue-500" : "border-gray-500 group-hover:border-gray-400"
                                        }`}>
                                            {selectedGateway === gw.id && <div className="w-3 h-3 bg-blue-500 rounded-full animate-in zoom-in-0 duration-200"></div>}
                                        </div>
                                        {/* actual visible focus outline, but visually hidden input */}
                                        <input type="radio" name="paymentGateway" value={gw.id} 
                                            checked={selectedGateway === gw.id} 
                                            onChange={() => setSelectedGateway(gw.id)}
                                            className="opacity-0 absolute inset-0 cursor-pointer" />
                                    </div>
                                    <div className="ml-5 flex-1">
                                        <h3 className={`font-bold text-lg ${selectedGateway === gw.id ? "text-blue-400" : "text-foreground"}`}>{gw.name}</h3>
                                        <p className="text-sm text-foreground opacity-60 mt-0.5">{gw.description}</p>
                                    </div>
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${selectedGateway === gw.id ? 'bg-blue-500/20' : 'bg-white/5'}`}>
                                        <svg className={`w-6 h-6 ${selectedGateway === gw.id ? 'text-blue-400' : 'text-foreground/50'}`} fill="currentColor" viewBox="0 0 24 24"><path d="M21 4H3a1 1 0 00-1 1v14a1 1 0 001 1h18a1 1 0 001-1V5a1 1 0 00-1-1zm-1 14H4V6h16v12zM5 8h14v2H5V8zm0 5h6v2H5v-2z" /></svg>
                                    </div>
                                </label>
                            ))}
                            {paymentGateways.length === 0 && (
                                <div className="p-8 text-center text-foreground opacity-50 border border-dashed border-white/20 rounded-2xl">
                                    <p className="text-lg">No payment gateways available.</p>
                                </div>
                            )}
                        </div>

                        <div className="z-10 mt-auto pt-6 border-t border-white/10">
                            <button onClick={handleProceed}
                                className="w-full relative group overflow-hidden bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-lg py-5 rounded-2xl shadow-[0_0_40px_-10px_rgba(37,99,235,0.6)] transition-all hover:scale-[1.02] active:scale-[0.98]">
                                <span className="relative z-10 flex items-center justify-center gap-3">
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                    Pay ₹{course.price || "0"} Securely
                                </span>
                                <div className="absolute inset-0 h-full w-full bg-linear-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] skew-x-[-15deg] group-hover:animate-[shimmer_1.5s_infinite]"></div>
                            </button>
                            <div className="flex items-center justify-center gap-2 mt-4 text-foreground opacity-40 text-xs font-medium">
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                                Payments are secured and encrypted
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
