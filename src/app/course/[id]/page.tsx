"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { getCourseColor } from "@/lib/utils";

export default function CourseViewer() {
    const params = useParams();
    const router = useRouter();
    const courseId = params.id as string;

    const [course, setCourse] = useState<any>(null);
    const [enrollment, setEnrollment] = useState<any>(null);
    const [isAdminView, setIsAdminView] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeItem, setActiveItem] = useState<any>(null);
    const [activeType, setActiveType] = useState<"overview" | "lesson" | "quiz">("overview");
    const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
    const [quizSubmitted, setQuizSubmitted] = useState(false);
    const [quizScore, setQuizScore] = useState(0);
    const [enrolling, setEnrolling] = useState(false);

    useEffect(() => {
        // Auth guard: if no auth flag in localStorage, redirect to login
        if (!localStorage.getItem("isAuthenticated")) {
            router.push("/login");
            return;
        }

        const fetchCourseAndEnrollment = async () => {
            try {
                const courseRes = await fetch(`/api/courses/${courseId}`, {
                    credentials: "include",
                });
                if (courseRes.status === 401) {
                    localStorage.removeItem("isAuthenticated");
                    router.push("/login");
                    return;
                }
                if (!courseRes.ok) throw new Error(`Course API error: ${courseRes.status}`);
                const courseData = await courseRes.json();

                const enrollmentsRes = await fetch(`/api/enrollments`, {
                    credentials: "include",
                });
                if (enrollmentsRes.status === 401) {
                    localStorage.removeItem("isAuthenticated");
                    router.push("/login");
                    return;
                }
                if (!enrollmentsRes.ok) throw new Error(`Enrollments API error: ${enrollmentsRes.status}`);
                const enrollmentsData = await enrollmentsRes.json();

                if (courseData.success && enrollmentsData.success) {
                    setCourse(courseData.course);

                    // Get role from /api/me (no localStorage.user needed)
                    const meRes = await fetch("/api/me", { credentials: "include" });
                    const meData = await meRes.json();
                    const isAdmin = meData.success && meData.user.role === "admin";
                    setIsAdminView(isAdmin);

                    const currentEnrollment = enrollmentsData.enrollments.find((e: any) => e.courseId?._id === courseId);

                    let envtToUse = currentEnrollment;
                    if (!currentEnrollment && !isAdmin) {
                        // Allow unenrolled users to view the top-level details.
                        // We will conditionally show "Enroll" / "Resume" later in the UI.
                        setEnrollment(null);
                        envtToUse = { progress: 0, completedLessons: [] };
                    } else {
                        envtToUse = currentEnrollment || { progress: 0, completedLessons: [] };
                        setEnrollment(envtToUse);
                    }

                    if (courseData.course.modules && courseData.course.modules.length > 0 && courseData.course.modules[0].lessons.length > 0) {
                        let nextLessonToTake = courseData.course.modules[0].lessons[0];
                        let foundUncompleted = false;
                        for (const module of courseData.course.modules) {
                            for (const lesson of module.lessons || []) {
                                if (!envtToUse.completedLessons?.includes(lesson._id)) {
                                    nextLessonToTake = lesson;
                                    foundUncompleted = true;
                                    break;
                                }
                            }
                            if (foundUncompleted) break;
                        }

                        setActiveItem(nextLessonToTake);
                        setActiveType("overview");
                    }
                } else {
                    router.push("/dashboard");
                }
            } catch (err) {
                console.error("Fetch error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchCourseAndEnrollment();
    }, [courseId, router]);

    const markLessonCompleted = async (lessonId: string) => {
        if (!enrollment || !course) return;
        if (enrollment.completedLessons?.includes(lessonId)) return;

        // Optimistic update
        const updatedCompletedLessons = [...(enrollment.completedLessons || []), lessonId];
        
        // Calculate total valid lessons for progress
        const validLessonIds = new Set<string>();
        course.modules?.forEach((module: any) => {
            module.lessons?.forEach((l: any) => validLessonIds.add(l._id));
        });
        if (course.quiz && course.quiz.length > 0) {
            validLessonIds.add("quiz");
        }
        
        const newProgress = validLessonIds.size > 0 
            ? Math.min(100, Math.round((updatedCompletedLessons.length / validLessonIds.size) * 100))
            : 0;

        setEnrollment((prev: any) => ({ 
            ...prev, 
            completedLessons: updatedCompletedLessons,
            progress: newProgress
        }));

        try {
            const res = await fetch(`/api/enrollments/${enrollment._id}/progress`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ completedLessonId: lessonId })
            });
            const data = await res.json();
            if (data.success) {
                // Confirm with server response
                setEnrollment((prev: any) => ({ ...prev, progress: data.progress, completedLessons: data.completedLessons }));
            }
        } catch (err) {
            console.error("Progress update failed:", err);
            // Optionally rollback on error, but usually not needed for lesson completion
        }
    };

    const submitQuiz = async () => {
        if (!course || !course.quiz || !enrollment) return;

        let score = 0;
        course.quiz.forEach((q: any, i: number) => {
            if (quizAnswers[i] === q.correctAnswer) {
                score++;
            }
        });

        setQuizScore(score);
        setQuizSubmitted(true);

        if (!enrollment.completedLessons?.includes("quiz")) {
            // Optimistic update for quiz completion
            const updatedCompletedLessons = [...(enrollment.completedLessons || []), "quiz"];
            
            const validLessonIds = new Set<string>();
            course.modules?.forEach((module: any) => {
                module.lessons?.forEach((l: any) => validLessonIds.add(l._id));
            });
            validLessonIds.add("quiz");

            const newProgress = Math.min(100, Math.round((updatedCompletedLessons.length / validLessonIds.size) * 100));

            setEnrollment((prev: any) => ({ 
                ...prev, 
                completedLessons: updatedCompletedLessons,
                progress: newProgress
            }));

            try {
                const res = await fetch(`/api/enrollments/${enrollment._id}/progress`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ completedLessonId: "quiz" })
                });
                const data = await res.json();
                if (data.success) {
                    setEnrollment((prev: any) => ({ ...prev, progress: data.progress, completedLessons: data.completedLessons }));
                }
            } catch (err) {
                console.error("Progress update failed:", err);
            }
        }
    };

    const handleEnroll = async () => {
        const userStr = localStorage.getItem("isAuthenticated");
        if (!userStr || !courseId) return;

        setEnrolling(true);
        try {
            const res = await fetch("/api/enroll", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ courseId })
            });

            const data = await res.json();
            if (data.requiresPayment) {
                router.push(`/checkout/${data.enrollmentId}?return=/course/${courseId}`);
                return;
            }
            if (data.success) {
                // Refresh data to show Resume Course immediately
                const enrollmentsRes = await fetch("/api/enrollments", { credentials: "include" });
                const enrollmentsData = await enrollmentsRes.json();
                if (enrollmentsData.success) {
                    const currentEnrollment = enrollmentsData.enrollments.find((e: any) => e.courseId?._id === courseId);
                    if (currentEnrollment) {
                        setEnrollment(currentEnrollment);
                    }
                }
            } else {
                alert(data.error || "Failed to enroll in course.");
            }
        } catch (err) {
            console.error("Enrollment error:", err);
            alert("An error occurred while enrolling.");
        } finally {
            setEnrolling(false);
        }
    };

    const handleNextLesson = () => {
        if (!course || !course.modules || !activeItem) return;

        markLessonCompleted(activeItem._id);

        let found = false;
        let nextLesson = null;

        for (const module of course.modules) {
            for (let i = 0; i < module.lessons.length; i++) {
                if (found) {
                    nextLesson = module.lessons[i];
                    break;
                }
                if (module.lessons[i]._id === activeItem._id) {
                    found = true;
                }
            }
            if (nextLesson) break;
        }

        if (nextLesson) {
            setActiveItem(nextLesson);
            router.push(`/course/${courseId}/learn`);
        } else if (course.quiz && course.quiz.length > 0 && !enrollment?.completedLessons?.includes("quiz")) {
            setActiveType("quiz");
            setActiveItem(null);
        } else {
            router.push(`/course/${courseId}`);
        }
    };

    if (loading) return <div className="flex justify-center flex-col items-center h-screen bg-transparent text-foreground"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div><p className="text-foreground opacity-70 font-semibold animate-pulse">Loading Course Content...</p></div>;
    if (!course) return <div className="p-8 text-center text-red-500 font-bold bg-transparent text-foreground min-h-screen">Course not found.</div>;

    const isLessonCompleted = (id: string) => enrollment?.completedLessons?.includes(id);

    const isLessonUnlocked = (lessonId: string) => {
        if (isAdminView) return true;
        if (enrollment?.paymentStatus === 'pending') return false; // Block access to lessons if payment is pending
        let previousLessonId: string | null = null;
        for (const module of course?.modules || []) {
            for (const lesson of module.lessons || []) {
                if (lesson._id === lessonId) {
                    if (!previousLessonId) return true;
                    return isLessonCompleted(previousLessonId);
                }
                previousLessonId = lesson._id;
            }
        }
        return false;
    };

    const isQuizUnlocked = () => {
        if (isAdminView) return true;
        if (enrollment?.paymentStatus === 'pending') return false; // Block access to quiz if payment is pending
        for (const module of course?.modules || []) {
            for (const lesson of module.lessons || []) {
                if (!isLessonCompleted(lesson._id)) return false;
            }
        }
        return true;
    };

    return (
        <div className="flex flex-col min-h-[calc(100vh-6rem)] pt-36">
            {isAdminView && (
                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 text-center text-sm font-bold flex justify-center items-center gap-4 z-50 shadow-md border-b border-indigo-800">
                    <span className="flex items-center gap-2"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg> Admin Course Preview Mode</span>
                    <button onClick={() => router.push(`/admin/courses/${courseId}/edit`)} className="px-3 py-1 bg-(--card)/20 hover:bg-(--card)/30 rounded text-xs transition-colors">Edit Course</button>
                    <button onClick={() => router.push('/admin/courses')} className="px-3 py-1 bg-(--card)/20 hover:bg-(--card)/30 rounded text-xs transition-colors">Exit Preview</button>
                </div>
            )}

            <div className={`flex flex-col md:flex-row flex-1 border-(--glass-border) ${activeType === "overview" ? "bg-(--glass) border-t-0" : "bg-(--glass) border-t"}`}>
                {/* Sidebar Navigation */}
                {activeType !== "overview" && (
                    <div className="w-full md:w-80 bg-(--card) border-r border-(--glass-border) shadow-sm flex flex-col md:h-[calc(100vh-6rem)] sticky top-20 md:top-28">
                        <div className="p-6 border-b border-(--glass-border) bg-(--glass) flex-shrink-0">
                            <h2 className="text-xl font-extrabold text-foreground mb-2">{course.title}</h2>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold text-foreground opacity-70 uppercase tracking-wider">Your Progress</span>
                                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{enrollment?.progress || 0}%</span>
                            </div>
                            <div className="w-full bg-(--glass) rounded-full h-2 overflow-hidden">
                                <div
                                    className="bg-blue-600 h-2 rounded-full transition-all duration-700 ease-out relative"
                                    style={{ width: `${enrollment?.progress || 0}%` }}
                                >
                                    <div className="absolute inset-0 bg-(--card)/20 animate-pulse"></div>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4">
                            <div className="mb-6">
                                <button
                                    onClick={() => setActiveType("overview")}
                                     className="w-full text-left px-4 py-3 rounded-xl transition-all duration-200 flex items-center gap-3 text-sm font-bold text-foreground opacity-70 hover:bg-white/10"
                                >
                                    <span className="text-xl">ℹ️</span>
                                    Course Overview
                                </button>
                            </div>

                            {course.modules?.map((module: any, mIndex: number) => (
                                <div key={mIndex} className="mb-6">
                                    <h3 className="text-sm font-bold text-foreground opacity-90 uppercase tracking-wide mb-3 px-2 flex items-center gap-2">
                                        <span className="bg-slate-800 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px]">{mIndex + 1}</span>
                                        {module.title}
                                    </h3>
                                    <ul className="space-y-1">
                                        {module.lessons?.map((lesson: any, lIndex: number) => {
                                            const isActive = activeType === "lesson" && activeItem?._id === lesson._id;
                                            const isDone = isLessonCompleted(lesson._id);
                                            const isUnlocked = isLessonUnlocked(lesson._id);

                                            let btnClass = "";
                                            if (!isUnlocked) {
                                                btnClass = "opacity-50 cursor-not-allowed bg-(--glass) text-foreground opacity-50";
                                            } else if (isActive) {
                                                btnClass = "bg-blue-600 text-white shadow-md shadow-blue-500/20";
                                            } else if (isDone) {
                                                btnClass = "bg-(--glass) text-foreground opacity-70 hover:bg-(--glass)";
                                            } else {
                                                 btnClass = "text-foreground opacity-70 hover:bg-white/10";
                                            }

                                            let iconClass = "";
                                            if (!isUnlocked) {
                                                iconClass = "border-(--glass-border) text-foreground opacity-50 bg-(--glass)";
                                            } else if (isActive) {
                                                iconClass = "border-white/50 text-white bg-(--card)/20";
                                            } else if (isDone) {
                                                iconClass = "border-emerald-500 bg-emerald-500 text-white";
                                            } else {
                                                iconClass = "border-(--glass-border) text-transparent";
                                            }

                                            return (
                                                <li key={lIndex}>
                                                    <button
                                                        onClick={() => {
                                                            if (!isUnlocked) return;
                                                            setActiveItem(lesson);
                                                            setActiveType("lesson");
                                                            router.push(`/course/${courseId}/learn`);
                                                        }}
                                                        disabled={!isUnlocked}
                                                        className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-200 flex items-start gap-3 text-sm font-medium ${btnClass}`}
                                                    >
                                                        <div className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${iconClass}`}>
                                                            {!isUnlocked && (
                                                                <svg className="w-3 h-3 text-foreground opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                                </svg>
                                                            )}
                                                            {isDone && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                                        </div>
                                                        <span className="flex-1 leading-snug">{lesson.title}</span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            ))}                             {course.quiz && course.quiz.length > 0 && (
                                 <div className="mt-8 pt-4 border-t border-(--glass-border)">
                                     <button
                                         onClick={() => {
                                             if (!isQuizUnlocked()) return;
                                             setActiveType("quiz"); setActiveItem(null);
                                         }}
                                         disabled={!isQuizUnlocked()}
                                         className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-200 flex items-center gap-3 text-sm font-bold ${activeType === "quiz" ? 'bg-purple-600 text-white shadow-md' : (!isQuizUnlocked() ? 'opacity-40 cursor-not-allowed bg-black/5 text-foreground' : (isLessonCompleted('quiz') ? 'bg-emerald-500/10 text-emerald-400' : 'border-2 border-purple-500/30 text-purple-400 hover:bg-purple-500/10'))}`}
                                     >
                                         <span className="text-xl">{!isQuizUnlocked() ? '🔒' : '🏆'}</span>
                                         <span>Final Course Quiz</span>
                                         {isLessonCompleted('quiz') && <span className="ml-auto flex items-center text-xs bg-emerald-500 text-white px-2 py-1 rounded-full"><svg className="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>Done</span>}
                                     </button>
                                 </div>
                             )}
                        </div>
                    </div>
                )}

                {/* Main Content Area */}
                <div className={`flex-1 p-6 md:p-10 ${activeType === "overview" ? "bg-(--glass)" : "bg-(--card)"}`}>
                    <div className={activeType === "overview" ? "max-w-6xl mx-auto" : "max-w-4xl mx-auto"}>
                        {activeType === "overview" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="mb-8 p-8 bg-linear-to-br from-blue-600 to-purple-700 text-white rounded-2xl shadow-lg relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-8 opacity-10">
                                        <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>
                                    </div>
                                    <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4 relative z-10 pr-24">{course.title}</h1>
                                    <div className="flex flex-wrap gap-4 mb-8 relative z-10">
                                        <span className="bg-(--card)/20 text-white px-3 py-1 rounded-full text-sm font-bold tracking-wider uppercase border border-white/30">
                                            {course.category || 'General'}
                                        </span>
                                        <span className="bg-(--card)/20 text-white px-3 py-1 rounded-full text-sm font-bold border border-white/30 flex items-center gap-1">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                            {course.duration || '10 Hours'}
                                        </span>
                                    </div>
                                    <div className="flex gap-4 relative z-10">
                                        {enrollment && enrollment.paymentStatus !== 'pending' || isAdminView ? (
                                            <button
                                                onClick={() => router.push(`/course/${courseId}/learn`)}
                                                className="bg-white text-blue-700 hover:bg-white/90 font-bold py-3.5 px-8 rounded-xl shadow-xl transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
                                            >
                                                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>Resume Course</span>
                                            </button>
                                        ) : enrollment && enrollment.paymentStatus === 'pending' ? (
                                            <button
                                                onClick={() => router.push(`/checkout/${enrollment._id}`)}
                                                className="bg-orange-500 text-white hover:bg-orange-600 font-bold py-3.5 px-8 rounded-xl shadow-xl transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
                                            >
                                                <span>Complete Payment</span>
                                            </button>
                                        ) : (
                                            <button
                                                onClick={handleEnroll}
                                                disabled={enrolling}
                                                className="bg-white text-blue-700 hover:bg-white/90 font-bold py-3.5 px-8 rounded-xl shadow-xl transition-all hover:scale-[1.02] active:scale-95 flex items-center gap-2"
                                            >
                                                {enrolling && (
                                                    <div className="w-5 h-5 border-2 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
                                                )}
                                                <span>{enrolling ? "Processing..." : course.type === "Paid" ? "Purchase" : "Enroll Now"}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    <div className="md:col-span-2 space-y-8">
                                        <div className="bg-(--card) p-8 rounded-2xl border border-(--glass-border) shadow-sm">
                                            <h2 className="text-2xl font-bold text-foreground opacity-90 mb-4 pb-4 border-b border-(--glass-border)">Course Description</h2>
                                            <p className="text-foreground opacity-70 leading-relaxed text-lg whitespace-pre-line">
                                                {course.description || "No description provided."}
                                            </p>
                                        </div>


                                        <div className="bg-(--card) p-8 rounded-2xl border border-(--glass-border) shadow-sm">
                                            <h2 className="text-2xl font-bold text-foreground opacity-90 mb-6 pb-4 border-b border-(--glass-border)">Course Syllabus</h2>
                                            <div className="space-y-6">
                                                {course.modules && course.modules.length > 0 ? (
                                                    course.modules.map((module: any, mIdx: number) => (
                                                        <div key={mIdx} className="space-y-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-500 flex items-center justify-center font-bold text-sm">
                                                                    {mIdx + 1}
                                                                </div>
                                                                <h3 className="text-xl font-bold text-foreground opacity-90">{module.title}</h3>
                                                            </div>
                                                            <div className="ml-11 space-y-3">
                                                                {module.lessons && module.lessons.length > 0 ? (
                                                                    module.lessons.map((lesson: any, lIdx: number) => (
                                                                        <div key={lIdx} className="flex items-center justify-between p-4 bg-(--glass) rounded-xl border border-(--glass-border) hover:border-blue-500/30 transition-colors group">
                                                                            <div className="flex items-center gap-3">
                                                                                <svg className="w-5 h-5 text-foreground opacity-40 group-hover:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                                                <span className="text-foreground opacity-80 font-medium">{lesson.title}</span>
                                                                            </div>
                                                                            <span className="text-xs font-bold text-foreground opacity-40 group-hover:opacity-60 transition-opacity">{lesson.duration || "15:00"}</span>
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <p className="text-sm italic text-foreground opacity-40">No lessons in this module yet.</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="text-foreground opacity-50 italic">No syllabus available for this course.</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div className="bg-(--glass) p-6 rounded-2xl border border-(--glass-border)">
                                            <h3 className="font-bold text-foreground opacity-90 mb-4 uppercase tracking-wider text-sm">Course Details</h3>
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-foreground opacity-60 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg> Modules</span>
                                                    <span className="font-bold text-foreground opacity-80">{course.modules?.length || 0}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-foreground opacity-60 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg> Lessons</span>
                                                    <span className="font-bold text-foreground opacity-80">
                                                        {course.modules?.reduce((acc: number, mod: any) => acc + (mod.lessons?.length || 0), 0) || 0}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-foreground opacity-60 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Duration</span>
                                                    <span className="font-bold text-foreground opacity-80">{course.duration || "10 Hours"}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-sm">
                                                    <span className="text-foreground opacity-60 flex items-center gap-2"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Progress</span>
                                                    <span className="font-bold text-foreground opacity-80">{enrollment?.progress || 0}%</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeType === "lesson" && activeItem && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="mb-6 flex items-center gap-3">
                                     <span className="bg-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-blue-500/30">Lesson</span>
                                    <h1 className="text-3xl md:text-4xl font-extrabold text-foreground">{activeItem.title}</h1>
                                </div>

                                {/* Video Player */}
                                <div className="w-full aspect-video bg-slate-900 rounded-2xl mb-10 overflow-hidden shadow-2xl relative group">
                                    {activeItem.videoUrl ? (
                                        activeItem.videoUrl.match(/\.(mp4|webm|ogg)$/i) ? (
                                            <video width="100%" height="100%" controls className="w-full h-full bg-black object-contain" src={activeItem.videoUrl}>
                                                Your browser does not support the video tag.
                                            </video>
                                        ) : (
                                            <iframe width="100%" height="100%" src={activeItem.videoUrl} title="Video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen></iframe>
                                        )
                                    ) : (
                                        <>
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-all cursor-pointer z-10">
                                                <div className="w-20 h-20 bg-(--card)/10 backdrop-blur rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform">
                                                    <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[20px] border-l-white border-b-[12px] border-b-transparent ml-2"></div>
                                                </div>
                                            </div>
                                            <div
                                                className="w-full h-full flex flex-col items-center justify-center opacity-80"
                                                style={{ backgroundColor: getCourseColor(course?._id || activeItem.title) }}
                                            >
                                                <span className="text-white/30 text-8xl font-black mb-2 tracking-tighter mix-blend-overlay uppercase">
                                                    {course?.title?.substring(0, 3) || 'VID'}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="prose prose-slate max-w-none prose-lg">
                                    <h3 className="text-2xl font-bold text-foreground mb-4 pb-2 border-b border-(--glass-border)">Lesson Material</h3>
                                    {activeItem.description && (
                                        <p className="text-foreground opacity-80 leading-relaxed bg-(--glass) p-6 rounded-2xl border border-(--glass-border) mb-4 text-lg">
                                            {activeItem.description}
                                        </p>
                                    )}
                                    {activeItem.content && (
                                        <p className="text-foreground opacity-80 leading-relaxed bg-(--glass) p-6 rounded-2xl border border-(--glass-border) text-lg">
                                            {activeItem.content || "No textual content provided for this lesson."}
                                        </p>
                                    )}
                                </div>

                                {activeItem.materials && activeItem.materials.length > 0 && (
                                    <div className="mt-10">
                                        <h4 className="text-sm font-bold text-foreground opacity-70 uppercase tracking-widest mb-4">Downloadable Resources</h4>
                                        <div className="flex flex-wrap gap-4">
                                            {activeItem.materials.map((mat: any, i: number) => (
                                                <a key={i} href={mat.filePath} className="flex items-center gap-3 bg-(--card) border border-(--glass-border) px-5 py-3 rounded-xl hover:border-blue-300 hover:shadow-md hover:bg-blue-50 transition-all group">
                                                    <div className="p-2 bg-(--glass) rounded-lg group-hover:bg-blue-100 transition-colors">
                                                        <svg className="w-5 h-5 text-foreground opacity-70 group-hover:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                                    </div>
                                                    <span className="font-semibold text-foreground opacity-90 group-hover:text-blue-700 text-sm">{mat.title}</span>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="mt-12 flex justify-end border-t border-(--glass-border) pt-6">
                                    <button
                                        onClick={handleNextLesson}
                                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-8 rounded-xl shadow-md transition-all hover:scale-[1.02] flex items-center gap-2"
                                    >
                                        {(() => {
                                            if (!course || !course.modules || !activeItem) return "Next";
                                            let currentModuleIndex = -1;
                                            let currentLessonIndex = -1;
                                            for (let m = 0; m < course.modules.length; m++) {
                                                const lessons = course.modules[m].lessons || [];
                                                const lIdx = lessons.findIndex((l: any) => l._id === activeItem._id);
                                                if (lIdx !== -1) {
                                                    currentModuleIndex = m;
                                                    currentLessonIndex = lIdx;
                                                    break;
                                                }
                                            }
                                            if (currentModuleIndex === -1) return "Next";

                                            const isLastLessonInModule = currentLessonIndex === course.modules[currentModuleIndex].lessons.length - 1;
                                            const isLastModule = currentModuleIndex === course.modules.length - 1;

                                            if (isLastLessonInModule) {
                                                if (isLastModule) {
                                                    return (course.quiz && course.quiz.length > 0) ? "Go to Quiz" : "Finish Course";
                                                }
                                                return "Next Module";
                                            }
                                            return "Next";
                                        })()}
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                    </button>
                                </div>
                            </div>
                        )}

                        {activeType === "quiz" && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="text-center mb-12">
                                     <span className="inline-block p-5 bg-purple-500/20 rounded-full mb-4 shadow-lg border border-purple-500/30">
                                         <span className="text-4xl text-purple-400 block leading-none">🏆</span>
                                     </span>
                                     <h1 className="text-4xl font-extrabold text-foreground mb-4">Course Final Quiz</h1>
                                     <p className="text-foreground opacity-70 text-lg max-w-2xl mx-auto">Test your knowledge to complete the course! Answer the following questions based on what you've learned.</p>
                                 </div>

                                <div className="space-y-8">
                                    {course.quiz?.map((q: any, i: number) => (
                                        <div key={i} className="bg-(--card) border border-(--glass-border) p-8 rounded-2xl shadow-sm">
                                            <h3 className="text-xl font-bold text-foreground mb-6 flex gap-4">
                                                <span className="text-purple-600">Q{i + 1}.</span> {q.question}
                                            </h3>
                                            <div className="space-y-3">
                                                {q.options.map((opt: string, optIndex: number) => {
                                                    const isSelected = quizAnswers[i] === opt;
                                                    const showResult = quizSubmitted;
                                                    const isCorrect = showResult && opt === q.correctAnswer;
                                                    const isIncorrectSelected = showResult && isSelected && !isCorrect;

                                                    return (
                                                         <label
                                                             key={optIndex}
                                                             className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all cursor-pointer ${isSelected && !showResult ? 'border-purple-500 bg-purple-500/10' :
                                                                 isCorrect ? 'border-emerald-500 bg-emerald-500/10' :
                                                                     isIncorrectSelected ? 'border-red-400 bg-red-500/10' :
                                                                         showResult ? 'border-(--glass-border) opacity-50' : 'border-(--glass-border) hover:border-purple-400/50 hover:bg-white/5'
                                                                 }`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name={`quiz-${i}`}
                                                                value={opt}
                                                                checked={isSelected}
                                                                onChange={() => !quizSubmitted && setQuizAnswers((prev: any) => ({ ...prev, [i]: opt }))}
                                                                disabled={quizSubmitted}
                                                                className="w-5 h-5 text-purple-600 focus:ring-purple-500"
                                                            />
                                                             <span className={`font-medium ${isCorrect ? 'text-emerald-500 font-bold' : isIncorrectSelected ? 'text-red-400 line-through' : 'text-foreground opacity-90'}`}>{opt}</span>
                                                             {isCorrect && <span className="ml-auto text-emerald-400 font-bold text-sm bg-emerald-500/20 px-2 py-1 rounded-md">Correct Answer</span>}
                                                        </label>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    ))}

                                    {!quizSubmitted ? (
                                        <div className="flex justify-center mt-10">
                                            <button
                                                onClick={submitQuiz}
                                                disabled={Object.keys(quizAnswers).length < course.quiz?.length}
                                                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xl font-bold px-12 py-4 rounded-xl shadow-lg shadow-purple-500/30 transition-all hover:scale-105 active:scale-95"
                                            >
                                                Submit Quiz Answers
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="mt-10 p-10 bg-(--card) rounded-3xl border border-(--glass-border) text-center animate-in zoom-in-95 duration-500 shadow-2xl">
                                            <div className="text-6xl mb-4">
                                                {quizScore === course.quiz?.length ? "🏆" : "🎉"}
                                            </div>
                                            <h3 className="text-3xl font-extrabold text-foreground mb-2">Quiz Results</h3>
                                            <p className="text-6xl font-black text-purple-600 mb-6 drop-shadow-sm">{quizScore} / {course.quiz?.length}</p>

                                            {quizScore === course.quiz?.length ? (
                                                <p className="text-xl font-bold text-emerald-500 mb-6">Amazing! Perfect Score!</p>
                                            ) : (
                                                <p className="text-xl font-bold text-foreground opacity-80 mb-6">Great effort! Review the answers above.</p>
                                            )}

                                            <div className="flex gap-4 justify-center">
                                                <button
                                                    onClick={() => router.push(`/course/${courseId}`)}
                                                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-8 py-3 rounded-xl shadow-md transition-colors"
                                                >
                                                    Return to Course
                                                </button>
                                                {quizScore === course.quiz?.length && (
                                                    <button
                                                        onClick={() => router.push(`/course/${courseId}/certificate`)}
                                                        className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-8 py-3 rounded-xl shadow-md transition-colors flex items-center gap-2"
                                                    >
                                                        <svg className="w-5 h-5 text-amber-800" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                                                        Get Certificate
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
