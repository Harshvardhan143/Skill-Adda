"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function CertificatePage() {
    const params = useParams();
    const router = useRouter();
    const courseId = params.id as string;

    const [course, setCourse] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [enrollment, setEnrollment] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [completionDate, setCompletionDate] = useState<string>("");
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        // Track dark mode
        const checkDark = () => setIsDark(document.documentElement.classList.contains("dark"));
        checkDark();
        const observer = new MutationObserver(checkDark);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        // Auth guard
        if (!localStorage.getItem("isAuthenticated")) {
            router.push("/login");
            return;
        }

        const fetchData = async () => {
            try {
                const [courseRes, enrollmentsRes, meRes] = await Promise.all([
                    fetch(`/api/courses/${courseId}`, { credentials: "include" }),
                    fetch(`/api/enrollments`, { credentials: "include" }),
                    fetch("/api/me", { credentials: "include" }),
                ]);

                const courseData = await courseRes.json();
                const enrollmentsData = await enrollmentsRes.json();
                const meData = await meRes.json();

                if (courseData.success && enrollmentsData.success && meData.success) {
                    setCourse(courseData.course);
                    setUser(meData.user);

                    const currentEnrollment = enrollmentsData.enrollments.find(
                        (e: any) => e.courseId?._id === courseId
                    );

                    if (!currentEnrollment) {
                        alert("You are not enrolled in this course.");
                        router.push("/dashboard");
                        return;
                    }

                    // Grant certificate to anyone enrolled who reaches this page
                    if (courseData.course.certificateLink) {
                        window.location.href = courseData.course.certificateLink;
                        return;
                    }
                    setEnrollment(currentEnrollment);

                    // Use today's date for simplicity, or the updated at date if available
                    const date = new Date();
                    setCompletionDate(date.toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    }));

                } else {
                    router.push("/dashboard");
                }
            } catch (err) {
                console.error("Fetch error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [courseId, router]);

    if (loading) {
        return (
            <div className="flex justify-center flex-col items-center h-screen bg-background">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"></div>
                <p className="text-foreground opacity-60 font-semibold animate-pulse">Generating Certificate...</p>
            </div>
        );
    }

    if (!course || !user) {
        return <div className="p-8 text-center text-red-500 font-bold min-h-screen">Unable to load certificate.</div>;
    }

    return (
        <div className="min-h-screen bg-background pt-32 pb-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center transition-colors">
            
            {/* Action Bar (Hidden when printing) */}
            <div className="w-full max-w-5xl mb-8 flex justify-between items-center print:hidden">
                <button 
                    onClick={() => router.push(`/course/${courseId}`)}
                    className="flex items-center gap-2 text-foreground opacity-70 hover:opacity-100 bg-(--card) px-4 py-2 rounded-xl shadow-sm border border-(--glass-border) transition-all"
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Course
                </button>
                <div className="flex gap-4">
                    <button 
                        onClick={() => {
                            window.print();
                        }}
                        className="flex items-center gap-2 bg-(--primary) hover:bg-(--primary-hover) text-foreground font-bold px-6 py-3 rounded-xl shadow-lg transition-all hover:scale-[1.02] active:scale-95 group"
                    >
                        <svg className="w-5 h-5 transition-transform group-hover:translate-y-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download Certificate (PDF)
                    </button>
                </div>
            </div>

            {/* Certificate Container */}
            <div className="bg-white p-2 md:p-4 rounded shadow-2xl overflow-hidden print:shadow-none print:p-0 print:m-0 max-w-[1000px] w-full border border-slate-200 transition-colors">
                
                {/* Certificate Inner Border */}
                <div className="border-[16px] border-double border-slate-800 p-8 md:p-16 relative bg-white min-h-[600px] flex flex-col justify-center items-center text-center transition-colors">
                    
                    {/* Decorative Corner Ornaments */}
                    <div className="absolute top-4 left-4 w-16 h-16 border-t-4 border-l-4 border-slate-300"></div>
                    <div className="absolute top-4 right-4 w-16 h-16 border-t-4 border-r-4 border-slate-300"></div>
                    <div className="absolute bottom-4 left-4 w-16 h-16 border-b-4 border-l-4 border-slate-300"></div>
                    <div className="absolute bottom-4 right-4 w-16 h-16 border-b-4 border-r-4 border-slate-300"></div>

                    {/* Logo/Header */}
                    <div className="mb-10">
                        <div className="text-4xl font-black text-purple-700 tracking-tighter uppercase mb-2">
                            Skill Adda
                        </div>
                        <div className="h-1 w-24 bg-purple-600 mx-auto rounded-full"></div>
                    </div>

                    <h1 className="text-5xl md:text-6xl font-serif font-bold text-slate-800 mb-6 uppercase tracking-widest" style={{ fontFamily: 'Georgia, serif' }}>
                        Certificate of Completion
                    </h1>
                    
                    <p className="text-xl text-slate-600 italic mb-10">
                        This is to certify that
                    </p>
                    <h2 className="text-4xl md:text-5xl font-bold text-blue-700 mb-10 pb-4 border-b-2 border-slate-200 min-w-[300px] inline-block">
                        {(user.firstName + ' ' + (user.lastName || '')).trim()}
                    </h2>

                    <p className="text-xl text-slate-600 italic mb-6">
                        has successfully completed the course
                    </p>

                    <h3 className="text-3xl font-extrabold text-slate-900 mb-16 max-w-3xl">
                        {course.title}
                    </h3>

                    <div className="flex w-full justify-between items-end mt-8 px-4 md:px-12">
                        {/* Date Signature */}
                        <div className="text-center w-48">
                            <p className="text-lg font-bold text-slate-800 border-b border-slate-800 pb-2 mb-2">
                                {completionDate}
                            </p>
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">
                                Date Awarded
                            </p>
                        </div>
                        
                        {/* Seal/Badge */}
                        <div className="w-32 h-32 rounded-full border-4 border-amber-400 bg-amber-50 flex items-center justify-center relative shadow-lg">
                            <div className="absolute inset-2 border-2 border-dashed border-amber-400 rounded-full"></div>
                            <div className="text-center">
                                <span className="block text-amber-500 font-bold text-sm tracking-widest">OFFICIAL</span>
                                <span className="block text-amber-600 font-black text-xl">SEAL</span>
                            </div>
                        </div>

                        {/* CEO Signature */}
                        <div className="text-center w-48">
                            <div className="h-12 flex items-center justify-center border-b border-slate-800 mb-2">
                                <span className="font-serif text-3xl text-slate-800 italic" style={{ fontFamily: "'Brush Script MT', cursive" }}>S. Adda</span>
                            </div>
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">
                                Program Director
                            </p>
                        </div>
                    </div>

                </div>
            </div>

            {/* Custom Styles for Printing */}
            <style jsx global>{`
                @media print {
                    body {
                        background: white !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    div[class*="min-h-screen"] {
                        padding: 0 !important;
                        margin: 0 !important;
                        background: white !important;
                    }
                    .print\\:hidden {
                        display: none !important;
                    }
                    @page {
                        size: landscape;
                        margin: 0;
                    }
                    /* Ensure certificate card fits perfectly */
                    div[class*="max-w-[1000px]"] {
                        max-width: 100% !important;
                        width: 100% !important;
                        height: 100vh !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        border: none !important;
                        box-shadow: none !important;
                    }
                    div[class*="border-[16px]"] {
                        height: 100vh !important;
                        box-sizing: border-box !important;
                    }
                }
            `}</style>
        </div>
    );
}
