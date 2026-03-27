"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { getCourseColor } from "@/lib/utils";

export default function LearnPage() {
    const params = useParams();
    const router = useRouter();
    const courseId = params.id as string;

    const [course, setCourse] = useState<any>(null);
    const [enrollment, setEnrollment] = useState<any>(null);
    const [isAdminView, setIsAdminView] = useState(false);
    const [loading, setLoading] = useState(true);
    const [activeItem, setActiveItem] = useState<any>(null);
    const [activeType, setActiveType] = useState<"lesson" | "module_complete" | "module_quiz">("lesson");
    const [moduleQuizAns, setModuleQuizAns] = useState<Record<string, Record<number, string>>>({});
    const [moduleQuizSubs, setModuleQuizSubs] = useState<Record<string, boolean>>({});
    const [moduleQuizScores, setModuleQuizScores] = useState<Record<string, number>>({});
    const mainRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!localStorage.getItem("isAuthenticated")) {
            router.push("/login");
            return;
        }

        const fetchCourseAndEnrollment = async () => {
            try {
                const [courseRes, enrollmentsRes] = await Promise.all([
                    fetch(`/api/courses/${courseId}`, { credentials: "include" }),
                    fetch(`/api/enrollments`, { credentials: "include" }),
                ]);
                const courseData = await courseRes.json();
                const enrollmentsData = await enrollmentsRes.json();

                if (courseData.success && enrollmentsData.success) {
                    setCourse(courseData.course);

                    // Fetch role from /api/me — no localStorage.user needed
                    const meRes = await fetch("/api/me", { credentials: "include" });
                    const meData = await meRes.json();
                    const isAdmin = meData.success && meData.user.role === "admin";
                    setIsAdminView(isAdmin);

                    const currentEnrollment = enrollmentsData.enrollments.find(
                        (e: any) => e.courseId?._id === courseId
                    );

                    if (!currentEnrollment && !isAdmin) {
                        alert("You are not enrolled in this course.");
                        router.push("/dashboard");
                        return;
                    }

                    const envt = currentEnrollment || { progress: 0, completedLessons: [] };
                    setEnrollment(envt);

                    // If course already finished
                    if (envt.completedLessons?.includes("course_complete") || allLessonsDone) {
                        setActiveType("module_complete");
                        setActiveItem({ _moduleIndex: (courseData.course.modules?.length || 1) - 1, _isCourseComplete: true });
                        return;
                    }

                    // Find first uncompleted lesson to resume
                    let resumed = false;
                    for (const module of courseData.course.modules || []) {
                        for (const lesson of module.lessons || []) {
                            if (!envt.completedLessons?.includes(lesson._id)) {
                                setActiveItem(lesson);
                                setActiveType("lesson");
                                resumed = true;
                                break;
                            }
                        }
                        if (resumed) break;
                    }

                    // All lessons done — show completion automatically
                    if (!resumed) {
                        const lastModIdx = (courseData.course.modules?.length || 1) - 1;
                        setActiveType("module_complete");
                        setActiveItem({ _moduleIndex: lastModIdx, _isCourseComplete: true });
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
        if (!enrollment?._id || !course) return;
        if (enrollment.completedLessons?.includes(lessonId)) return;

        const updatedCompletedLessons = [...(enrollment.completedLessons || []), lessonId];
        
        const validLessonIds = new Set<string>();
        course.modules?.forEach((module: any) => {
            module.lessons?.forEach((l: any) => validLessonIds.add(l._id));
        });
        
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
                body: JSON.stringify({ completedLessonId: lessonId }),
            });
            const data = await res.json();
            if (data.success) {
                setEnrollment((prev: any) => ({
                    ...prev,
                    progress: data.progress,
                    completedLessons: data.completedLessons,
                }));
            }
        } catch (err) {
            console.error("Progress update failed:", err);
        }
    };

    const handleNextLesson = () => {
        if (!course?.modules || !activeItem) return;
        markLessonCompleted(activeItem._id);

        let currentModuleIndex = -1;
        let currentLessonIndex = -1;
        for (let mIdx = 0; mIdx < course.modules.length; mIdx++) {
            const lessons = course.modules[mIdx].lessons || [];
            const lIdx = lessons.findIndex((l: any) => l._id === activeItem._id);
            if (lIdx !== -1) {
                currentModuleIndex = mIdx;
                currentLessonIndex = lIdx;
                break;
            }
        }

        if (currentModuleIndex === -1) return;

        const currentModule = course.modules[currentModuleIndex];
        const currentModuleLessons = currentModule.lessons || [];
        const isLastLessonInModule = currentLessonIndex === currentModuleLessons.length - 1;
        const isLastModule = currentModuleIndex === course.modules.length - 1;
        const hasModuleQuiz = currentModule.quiz && currentModule.quiz.length > 0;

        if (!isLastLessonInModule) {
            setActiveItem(currentModuleLessons[currentLessonIndex + 1]);
            setActiveType("lesson");
        } else if (hasModuleQuiz) {
            setActiveType("module_quiz");
            setActiveItem({ ...currentModule, _moduleIndex: currentModuleIndex, _isLastModule: isLastModule });
        } else if (!isLastModule) {
            setActiveType("module_complete");
            setActiveItem({ _moduleIndex: currentModuleIndex, _nextModuleIndex: currentModuleIndex + 1 });
        } else {
            setActiveType("module_complete");
            setActiveItem({ _moduleIndex: currentModuleIndex, _isCourseComplete: true });
        }

        setTimeout(() => {
            mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            window.scrollTo({ top: 0, behavior: "smooth" });
        }, 50);
    };

    const isLessonCompleted = (id: string) => enrollment?.completedLessons?.includes(id);

    // A module is unlocked if all lessons in ALL previous modules are completed
    const isModuleUnlocked = (mIndex: number) => {
        if (isAdminView) return true;
        if (mIndex === 0) return true;
        for (let i = 0; i < mIndex; i++) {
            const mod = course?.modules?.[i];
            for (const lesson of mod?.lessons || []) {
                if (!isLessonCompleted(lesson._id)) return false;
            }
        }
        return true;
    };

    // Within a module, lessons unlock one at a time
    const isLessonUnlocked = (lessonId: string) => {
        if (isAdminView) return true;
        for (let mIdx = 0; mIdx < (course?.modules?.length || 0); mIdx++) {
            const mod = course.modules[mIdx];
            if (!isModuleUnlocked(mIdx)) return false;
            let prevLessonId: string | null = null;
            for (const lesson of mod.lessons || []) {
                if (lesson._id === lessonId) {
                    return !prevLessonId || isLessonCompleted(prevLessonId);
                }
                prevLessonId = lesson._id;
            }
        }
        return false;
    };

    // Count total lessons and completed lessons
    const totalLessons = course?.modules?.reduce((acc: number, m: any) => acc + (m.lessons?.length || 0), 0) || 0;
    const completedCount = (enrollment?.completedLessons || []).filter((id: string) => id !== "quiz").length;
    const allLessonsDone = completedCount >= totalLessons && totalLessons > 0;

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-center space-y-4">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-foreground opacity-60 text-lg">Loading course...</p>
            </div>
        </div>
    );

    if (!course) return null;

    const courseColor = getCourseColor(course.title);

    return (
        <div className="min-h-screen bg-background">
            {/* Top bar */}
            <div className="sticky top-0 z-40 glass-card border-b border-white/10 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => router.push(`/course/${courseId}`)} className="text-foreground opacity-60 hover:opacity-100 transition-opacity">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h1 className="font-bold text-foreground text-sm md:text-base line-clamp-1">{course.title}</h1>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-xs text-foreground opacity-60">{completedCount}/{totalLessons} lessons</div>
                    <div className="w-24 h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0}%` }} />
                    </div>
                </div>
            </div>

            <div className="flex h-[calc(100vh-57px)]">
                {/* Sidebar */}
                <aside className="w-72 hidden md:flex flex-col border-r border-white/10 glass-card overflow-y-auto">
                    <div className="p-4 space-y-2">
                        {course.modules?.map((module: any, mIndex: number) => {
                            const moduleUnlocked = isModuleUnlocked(mIndex);
                            const allModuleLessonsDone = (module.lessons || []).every((l: any) => isLessonCompleted(l._id));
                            return (
                                <div key={mIndex} className={`space-y-1 ${!moduleUnlocked ? "opacity-40" : ""}`}>
                                    <div className={`px-3 py-2 text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${allModuleLessonsDone ? "text-emerald-400" : moduleUnlocked ? "text-foreground opacity-70" : "text-foreground opacity-40"}`}>
                                        {allModuleLessonsDone ? "✓" : !moduleUnlocked ? "🔒" : `${mIndex + 1}.`}
                                        <span>{module.title || `Module ${mIndex + 1}`}</span>
                                    </div>
                                    {moduleUnlocked && (module.lessons || []).map((lesson: any) => {
                                        const done = isLessonCompleted(lesson._id);
                                        const unlocked = isLessonUnlocked(lesson._id);
                                        const active = activeItem?._id === lesson._id;
                                        return (
                                            <button
                                                key={lesson._id}
                                                onClick={() => { if (unlocked) { setActiveItem(lesson); setActiveType("lesson"); } }}
                                                disabled={!unlocked}
                                                className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center gap-3 text-sm ${active ? "bg-blue-600 text-white" : done ? "text-foreground opacity-70 hover:opacity-100" : !unlocked ? "opacity-30 cursor-not-allowed text-foreground" : "text-foreground hover:bg-white/10"}`}
                                            >
                                                <span className={`w-5 h-5 flex items-center justify-center rounded-full flex-shrink-0 text-xs font-bold ${done ? "bg-emerald-500 text-white" : active ? "bg-white/20 text-white" : "bg-white/10 text-foreground"}`}>
                                                    {done ? "✓" : !unlocked ? "🔒" : "▶"}
                                                </span>
                                                <span className="flex-1 leading-snug line-clamp-2">{lesson.title}</span>
                                            </button>
                                        );
                                    })}
                                    {!moduleUnlocked && (
                                        <div className="px-3 py-2 text-xs text-foreground opacity-40 italic pl-6">
                                            Complete previous module to unlock
                                        </div>
                                    )}
                                </div>
                            );
                        })}



                    </div>
                </aside>

                {/* Main content */}
                <main ref={mainRef} className="flex-1 p-6 md:p-10 overflow-y-auto">
                    <div className="max-w-4xl mx-auto">

                        {/* Lesson View */}
                        {activeType === "lesson" && activeItem && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="mb-6 flex items-center gap-3">
                                    <div className={`w-2 h-8 rounded-full bg-gradient-to-b ${courseColor}`} />
                                    <h1 className="text-3xl font-extrabold text-foreground">{activeItem.title}</h1>
                                </div>

                                {activeItem.videoUrl && (
                                    <div className="mb-8 rounded-2xl overflow-hidden shadow-xl border border-white/10 bg-black aspect-video">
                                        {activeItem.videoUrl.includes("youtube.com") || activeItem.videoUrl.includes("youtu.be") ? (
                                            <iframe
                                                className="w-full h-full"
                                                src={activeItem.videoUrl.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")}
                                                title={activeItem.title}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                            />
                                        ) : (
                                            <video className="w-full h-full" controls src={activeItem.videoUrl} />
                                        )}
                                    </div>
                                )}

                                {(activeItem.description || activeItem.content) && (
                                    <div className="glass-card border border-white/10 rounded-2xl p-8 mb-8 space-y-4">
                                        {activeItem.description && <div className="prose prose-invert max-w-none text-foreground font-medium text-lg border-b border-white/10 pb-4">{activeItem.description}</div>}
                                        {activeItem.content && <div className="prose prose-invert max-w-none text-foreground opacity-80 leading-relaxed whitespace-pre-wrap">{activeItem.content}</div>}
                                    </div>
                                )}

                                {activeItem.materials?.length > 0 && (
                                    <div className="mb-8">
                                        <h4 className="text-sm font-bold text-foreground opacity-60 uppercase tracking-widest mb-4">Resources</h4>
                                        <div className="flex flex-wrap gap-4">
                                            {activeItem.materials.map((mat: any, i: number) => (
                                                <a key={i} href={mat.filePath} className="flex items-center gap-3 glass-card text-foreground border border-white/10 px-5 py-3 rounded-xl hover:border-blue-300 hover:shadow-md transition-all">
                                                    <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                    <span className="font-semibold text-sm">{mat.title}</span>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}


                                <div className="flex justify-between items-center border-t border-white/10 pt-6">
                                    <div className="text-sm text-foreground opacity-50">
                                        {completedCount}/{totalLessons} lessons completed
                                    </div>
                                    <button
                                        onClick={handleNextLesson}
                                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-8 rounded-xl shadow-md transition-all hover:scale-[1.02] flex items-center gap-2"
                                    >
                                        {(() => {
                                            // Find module & lesson index for current lesson
                                            let mIdx = -1, lIdx = -1;
                                            for (let mi = 0; mi < course.modules.length; mi++) {
                                                const li = (course.modules[mi].lessons || []).findIndex((l: any) => l._id === activeItem._id);
                                                if (li !== -1) { mIdx = mi; lIdx = li; break; }
                                            }
                                            const mod = course.modules[mIdx];
                                            const isLastInModule = lIdx === (mod?.lessons?.length || 0) - 1;
                                            const isLastModule = mIdx === course.modules.length - 1;
                                            const hasModuleQuiz = mod?.quiz && mod.quiz.length > 0;
                                            
                                            // If last in module and has quiz -> Take Quiz
                                            if (isLastInModule && hasModuleQuiz) return "Take Module Quiz 📝";

                                            if (isLastInModule && isLastModule) return "Finish Course ✅";
                                            if (isLastInModule) return "Complete Module ✓";
                                            return "Next Lesson";
                                        })()}
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Empty lesson state */}
                        {activeType === "lesson" && !activeItem && (
                            <div className="text-center py-20 text-foreground opacity-60">
                                <p className="text-xl">Select a lesson from the sidebar to begin.</p>
                            </div>
                        )}

                        {/* ===== MODULE COMPLETE SCREEN ===== */}
                        {(activeType as any) === "module_complete" && activeItem && (
                            <div className="animate-in fade-in zoom-in-95 duration-500">
                                <div className="text-center py-16 space-y-6">
                                    <div className="relative inline-block">
                                        <div className="w-28 h-28 rounded-full bg-emerald-500/20 border-4 border-emerald-500/40 flex items-center justify-center mx-auto">
                                            <span className="text-5xl">{(activeItem as any)._isCourseComplete ? "🎓" : "✅"}</span>
                                        </div>
                                    </div>
                                    <div>
                                        <h1 className="text-4xl font-extrabold text-foreground mb-3">
                                            {(activeItem as any)._isCourseComplete ? "Course Completed!" : "Module Complete!"}
                                        </h1>
                                        <p className="text-xl text-emerald-400 font-semibold mb-2">
                                            🎉 You finished Module {(activeItem as any)._moduleIndex + 1}:{" "}
                                            {course.modules[(activeItem as any)._moduleIndex]?.title}
                                        </p>
                                        {!(activeItem as any)._isCourseComplete && (
                                            <p className="text-foreground opacity-60">
                                                Next up: Module {(activeItem as any)._nextModuleIndex + 1} —{" "}
                                                {course.modules[(activeItem as any)._nextModuleIndex]?.title}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex gap-4 justify-center flex-wrap">
                                        <button
                                            onClick={() => router.push(`/course/${courseId}`)}
                                            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-foreground rounded-xl transition-colors font-medium"
                                        >
                                            Course Overview
                                        </button>
                                        
                                        {(activeItem as any)._isCourseComplete ? (
                                            <button
                                                onClick={() => {
                                                    if (course.certificateLink) {
                                                        window.open(course.certificateLink, "_blank");
                                                    } else {
                                                        router.push(`/course/${courseId}/certificate`);
                                                    }
                                                }}
                                                className="bg-amber-500 hover:bg-amber-400 text-white font-bold px-10 py-3 rounded-xl shadow-lg transition-all hover:scale-105 flex items-center gap-2"
                                            >
                                                🏆 Get Course Certificate
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => {
                                                    const nextMod = course.modules[(activeItem as any)._nextModuleIndex];
                                                    const firstLesson = nextMod?.lessons?.[0];
                                                    if (firstLesson) {
                                                        setActiveItem(firstLesson);
                                                        setActiveType("lesson");
                                                    }
                                                }}
                                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-10 py-3 rounded-xl shadow-lg transition-all hover:scale-105 flex items-center gap-2"
                                            >
                                                Start Module {(activeItem as any)._nextModuleIndex + 1}
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ===== MODULE QUIZ VIEW ===== */}
                        {activeType === "module_quiz" && activeItem && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                {(() => {
                                    const mod = activeItem as any;
                                    const qId = mod._id || String(mod._moduleIndex);
                                    const currentAnswers = moduleQuizAns[qId] || {};
                                    const isSubmitted = moduleQuizSubs[qId] || false;
                                    const score = moduleQuizScores[qId] || 0;

                                    return (
                                        <div>
                                            <div className="text-center mb-12">
                                                <span className="inline-block p-5 bg-purple-500/20 rounded-full mb-6">
                                                    <span className="text-5xl block">📝</span>
                                                </span>
                                                <h1 className="text-4xl font-extrabold text-foreground mb-3">Module {mod._moduleIndex + 1} Quiz</h1>
                                                <p className="text-foreground opacity-70 text-lg max-w-xl mx-auto">
                                                    Answer the following questions to complete {mod.title}.
                                                </p>
                                                <div className="mt-4 inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 px-4 py-2 rounded-full text-sm text-blue-400">
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                    {mod.quiz.length} questions
                                                </div>
                                            </div>

                                            <div className="space-y-8">
                                                {mod.quiz.map((q: any, i: number) => (
                                                    <div key={i} className="glass-card border border-white/10 p-8 rounded-2xl shadow-sm">
                                                        <h3 className="text-xl font-bold text-foreground mb-6 flex gap-3">
                                                            <span className="text-purple-400 shrink-0">Q{i + 1}.</span>
                                                            {q.question}
                                                        </h3>
                                                        <div className="space-y-3">
                                                            {q.options.map((opt: string, optIdx: number) => {
                                                                const isSelected = currentAnswers[i] === opt;
                                                                const isCorrect = isSubmitted && opt === q.correctAnswer;
                                                                const isIncorrect = isSubmitted && isSelected && !isCorrect;
                                                                return (
                                                                    <label
                                                                        key={optIdx}
                                                                        className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all cursor-pointer ${isCorrect && isSelected ? "border-emerald-500 bg-emerald-500/10" : isIncorrect ? "border-red-400 bg-red-500/10" : isSelected && !isSubmitted ? "border-purple-500 bg-purple-500/10 shadow-md" : isSubmitted ? "border-white/5 opacity-50" : "border-white/10 hover:border-purple-400/50 hover:bg-white/5"}`}
                                                                    >
                                                                        <input
                                                                            type="radio"
                                                                            name={`mod-${qId}-q-${i}`}
                                                                            value={opt}
                                                                            checked={isSelected}
                                                                            onChange={() => !isSubmitted && setModuleQuizAns(prev => ({ ...prev, [qId]: { ...prev[qId], [i]: opt } }))}
                                                                            disabled={isSubmitted}
                                                                            className="w-5 h-5 text-purple-500"
                                                                        />
                                                                        <span className={`font-medium ${isCorrect && isSelected ? "text-emerald-400 font-bold" : isIncorrect ? "text-red-400 line-through" : "text-foreground"}`}>{opt}</span>
                                                                        {isCorrect && isSelected && <span className="ml-auto text-sm text-emerald-400 font-black">✓ Correct</span>}
                                                                        {isIncorrect && <span className="ml-auto text-sm bg-red-500/30 text-red-400 px-4 py-1.5 rounded-full font-black border border-red-500/50">✗ Your Answer</span>}
                                                                    </label>
                                                                );
                                                            })}
                                                        </div>
                                                        {isSubmitted && (
                                                            <div className={`mt-4 p-4 rounded-xl border animate-in slide-in-from-top-2 duration-300 ${currentAnswers[i] === q.correctAnswer ? "bg-emerald-500/5 border-emerald-500/10" : "bg-emerald-500/10 border-emerald-500/20"}`}>
                                                                <p className="text-emerald-400 font-bold flex items-center gap-2 text-sm">
                                                                    <span className="text-base">{currentAnswers[i] === q.correctAnswer ? "✅" : "💡"}</span>
                                                                    {currentAnswers[i] === q.correctAnswer ? "Well done! The answer is correct." : <>Correct Answer: <span className="underline">{q.correctAnswer}</span></>}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="mt-12 pt-8 border-t border-white/10 flex justify-end">
                                                {!isSubmitted ? (
                                                    <button
                                                        onClick={() => {
                                                            let s = 0;
                                                            mod.quiz.forEach((q: any, i: number) => {
                                                                if (currentAnswers[i] === q.correctAnswer) s += (q.marks || 1);
                                                            });
                                                            setModuleQuizScores(prev => ({ ...prev, [qId]: s }));
                                                            setModuleQuizSubs(prev => ({ ...prev, [qId]: true }));
                                                            // Provide a small delay to read the score before allowing them to proceed, but they can examine below
                                                            setTimeout(() => {
                                                                window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
                                                            }, 100);
                                                        }}
                                                        disabled={Object.keys(currentAnswers).length < mod.quiz.length}
                                                        className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 px-12 rounded-xl shadow-lg transition-all text-lg hover:scale-105"
                                                    >
                                                        Submit Module Quiz
                                                    </button>
                                                ) : (
                                                    <div className="w-full">
                                                        <div className="mb-6 p-8 bg-purple-500/10 border border-purple-500/30 rounded-2xl text-center">
                                                            <div className="flex justify-center gap-8 mb-4">
                                                                <div>
                                                                    <p className="text-sm text-purple-300 uppercase tracking-wider mb-1">Score</p>
                                                                    <p className="text-3xl font-bold text-foreground">
                                                                        {(() => {
                                                                            let totalMarks = 0;
                                                                            let achievedMarks = 0;
                                                                            mod.quiz.forEach((q: any, i: number) => {
                                                                                const qMarks = q.marks || 1;
                                                                                totalMarks += qMarks;
                                                                                if (currentAnswers[i] === q.correctAnswer) achievedMarks += qMarks;
                                                                            });
                                                                            return `${achievedMarks} / ${totalMarks}`;
                                                                        })()}
                                                                    </p>
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm text-purple-300 uppercase tracking-wider mb-1">Percentage</p>
                                                                    <p className="text-3xl font-bold text-foreground">
                                                                        {(() => {
                                                                            let totalMarks = 0;
                                                                            let achievedMarks = 0;
                                                                            mod.quiz.forEach((q: any, i: number) => {
                                                                                const qMarks = q.marks || 1;
                                                                                totalMarks += qMarks;
                                                                                if (currentAnswers[i] === q.correctAnswer) achievedMarks += qMarks;
                                                                            });
                                                                            return totalMarks > 0 ? `${Math.round((achievedMarks / totalMarks) * 100)}%` : "0%";
                                                                        })()}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <p className="text-foreground opacity-70 text-lg">
                                                                {score === mod.quiz.length ? "Perfect score! Outstanding." : "Great effort! Review your answers above."}
                                                            </p>
                                                        </div>
                                                        <div className="flex justify-between items-center gap-4">
                                                            <button
                                                                onClick={() => {
                                                                    setModuleQuizSubs(prev => ({ ...prev, [qId]: false }));
                                                                    setModuleQuizAns(prev => ({ ...prev, [qId]: {} }));
                                                                    setModuleQuizScores(prev => ({ ...prev, [qId]: 0 }));
                                                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                                                }}
                                                                className="px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl transition-all font-bold text-base shadow-lg shadow-purple-500/20 hover:scale-105 active:scale-95 flex items-center gap-2"
                                                            >
                                                                Retake Quiz 🔄
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    if (!mod._isLastModule) {
                                                                        setActiveType("module_complete");
                                                                        setActiveItem({ _moduleIndex: mod._moduleIndex, _nextModuleIndex: mod._moduleIndex + 1 } as any);
                                                                    } else {
                                                                        setActiveType("module_complete");
                                                                        setActiveItem({ _moduleIndex: mod._moduleIndex, _isCourseComplete: true } as any);
                                                                    }
                                                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                                                }}
                                                                className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 px-10 rounded-xl shadow-lg transition-all text-lg hover:scale-105"
                                                            >
                                                                {mod._isLastModule ? "Finish Course ✅" : "Complete Module ✓"}
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        )}
                        {/* ===== QUIZ VIEW ===== */}

                    </div>
                </main>
            </div>
        </div>
    );
}
