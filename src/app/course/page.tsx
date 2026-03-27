"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { getCourseColor } from "@/lib/utils";

const CATEGORIES = ["All Topics", "Web Development", "Data Science", "Design", "Marketing", "Business"];
const TYPES = ["All Types", "Free", "Paid"];
const DURATIONS = ["All Durations", "0-5 Hours", "6-10 Hours", "11+ Hours"];
const SORTS = ["newest", "oldest"];
const SORT_LABELS: Record<string, string> = { newest: "Newest", oldest: "Oldest" };
const COURSES_PER_PAGE = 15;

function CourseCatalogInner() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Read initial state from URL
    const [courses, setCourses] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
    const [enrollments, setEnrollments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState<string | null>(null);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const [isDark, setIsDark] = useState(false);

    const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
    const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "All Topics");
    const [selectedType, setSelectedType] = useState(searchParams.get("type") || "All Types");
    const [selectedDuration, setSelectedDuration] = useState(searchParams.get("duration") || "All Durations");
    const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "newest");
    const [currentPage, setCurrentPage] = useState(parseInt(searchParams.get("page") || "1"));

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Build query string from current filters
    const buildQuery = useCallback((overrides: Record<string, string> = {}) => {
        const params = new URLSearchParams();
        const vals: Record<string, string> = {
            search: searchInput,
            category: selectedCategory,
            type: selectedType,
            duration: selectedDuration,
            sortBy,
            page: String(currentPage),
            ...overrides,
        };
        if (vals.search) params.set("search", vals.search);
        if (vals.category && vals.category !== "All Topics") params.set("category", vals.category);
        if (vals.type && vals.type !== "All Types") params.set("type", vals.type);
        if (vals.duration && vals.duration !== "All Durations") params.set("duration", vals.duration);
        if (vals.sortBy && vals.sortBy !== "newest") params.set("sortBy", vals.sortBy);
        if (vals.page && vals.page !== "1") params.set("page", vals.page);
        return params.toString();
    }, [searchInput, selectedCategory, selectedType, selectedDuration, sortBy, currentPage]);

    // Update URL without full navigation
    const updateURL = useCallback((overrides: Record<string, string> = {}) => {
        const qs = buildQuery(overrides);
        router.replace(`${pathname}${qs ? "?" + qs : ""}`, { scroll: false });
    }, [buildQuery, pathname, router]);

    // Fetch from server
    const fetchCourses = useCallback(async (overrides: Record<string, string> = {}) => {
        setLoading(true);
        const vals: Record<string, string> = {
            search: searchInput,
            category: selectedCategory,
            type: selectedType,
            duration: selectedDuration,
            sortBy,
            page: String(currentPage),
            limit: String(COURSES_PER_PAGE),
            ...overrides,
        };
        const params = new URLSearchParams();
        if (vals.search) params.set("search", vals.search);
        if (vals.category && vals.category !== "All Topics") params.set("category", vals.category);
        if (vals.type && vals.type !== "All Types") params.set("type", vals.type);
        if (vals.duration && vals.duration !== "All Durations") params.set("duration", vals.duration);
        if (vals.sortBy) params.set("sortBy", vals.sortBy);
        params.set("page", vals.page);
        params.set("limit", vals.limit);

        try {
            const res = await fetch(`/api/courses?${params.toString()}`, { credentials: "include" });
            if (res.status === 401) { router.push("/login"); return; }
            const data = await res.json();
            if (data.success) {
                setCourses(data.courses);
                if (data.pagination) setPagination(data.pagination);
            }
        } catch (err) {
            console.error("Fetch courses error:", err);
        } finally {
            setLoading(false);
        }
    }, [searchInput, selectedCategory, selectedType, selectedDuration, sortBy, currentPage, router]);

    // Initial auth check + enrollments fetch
    useEffect(() => {
        if (!localStorage.getItem("isAuthenticated")) { router.push("/login"); return; }

        // Track dark mode from the .dark class on <html>
        const checkDark = () => setIsDark(document.documentElement.classList.contains("dark"));
        checkDark();
        const observer = new MutationObserver(checkDark);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

        fetch("/api/enrollments", { credentials: "include" })
            .then(r => r.json())
            .then(d => { if (d.success) setEnrollments(d.enrollments); })
            .catch(console.error);

        return () => observer.disconnect();
    }, [router]);

    // Fetch courses whenever filters change
    useEffect(() => {
        fetchCourses();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCategory, selectedType, selectedDuration, sortBy, currentPage]);

    // Debounce search
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setCurrentPage(1);
            fetchCourses({ search: searchInput, page: "1" });
            updateURL({ search: searchInput, page: "1" });
        }, 400);
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchInput]);

    const applyFilter = (key: string, value: string) => {
        const newPage = "1";
        if (key === "category") setSelectedCategory(value);
        if (key === "type") setSelectedType(value);
        if (key === "duration") setSelectedDuration(value);
        if (key === "sortBy") setSortBy(value);
        setCurrentPage(1);
        updateURL({ [key]: value, page: newPage });
        fetchCourses({ [key]: value, page: newPage });
        setOpenDropdown(null);
    };

    const changePage = (p: number) => {
        setCurrentPage(p);
        updateURL({ page: String(p) });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const clearAll = () => {
        setSelectedCategory("All Topics");
        setSelectedType("All Types");
        setSelectedDuration("All Durations");
        setSortBy("newest");
        setSearchInput("");
        setCurrentPage(1);
        router.replace(pathname, { scroll: false });
        fetchCourses({ category: "All Topics", type: "All Types", duration: "All Durations", sortBy: "newest", search: "", page: "1" });
    };

    const handleEnroll = async (courseId: string) => {
        if (!localStorage.getItem("isAuthenticated")) return;
        setEnrolling(courseId);
        try {
            const res = await fetch("/api/enroll", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ courseId })
            });
            const data = await res.json();
            if (data.requiresPayment) {
                router.push(`/checkout/${data.enrollmentId}?return=/course`);
                return;
            }
            if (data.success) {
                const er = await fetch("/api/enrollments", { credentials: "include" });
                const ed = await er.json();
                if (ed.success) setEnrollments(ed.enrollments);
            } else {
                alert(data.error || "Failed to enroll");
            }
        } catch (err) {
            alert("Enrollment failed.");
        } finally {
            setEnrolling(null);
        }
    };

    const getEnrollmentStatus = (courseId: string) => {
        const enrollment = enrollments.find(e => e.courseId?._id === courseId);
        if (!enrollment) return 'none';
        if (enrollment.paymentStatus === 'pending') return 'pending_payment';
        return 'enrolled';
    };

    const hasActiveFilters = selectedCategory !== "All Topics" || selectedType !== "All Types" || selectedDuration !== "All Durations" || sortBy !== "newest" || searchInput;

    // Dropdown colours derived from JS isDark state (Tailwind v4 has no dark: variant by default)
    const dropdownBg   = isDark ? "#1e293b" : "#ffffff";
    const dropdownBorder = isDark ? "#334155" : "#e2e8f0";
    const optionText   = isDark ? "#f1f5f9" : "#1e293b";
    const optionHoverBg = isDark ? "#334155" : "#f1f5f9";
    const optionActiveBg = isDark ? "rgba(59,130,246,0.25)" : "#eff6ff";

    const DropdownButton = ({ id, label, options, value, onChange }: { id: string; label: string; options: string[]; value: string; onChange: (v: string) => void }) => (
        <div className="relative group" onMouseEnter={() => setOpenDropdown(id)} onMouseLeave={() => setOpenDropdown(null)}>
            <button
                className={`px-4 py-2 text-sm font-semibold text-foreground rounded-xl flex items-center gap-1.5 transition-colors ${openDropdown === id ? "bg-black/10" : "hover:bg-black/10"}`}
                style={{ background: openDropdown === id ? (isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)") : undefined }}>
                {value}
                <svg className={`w-3 h-3 opacity-70 transition-transform duration-200 ${openDropdown === id ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {openDropdown === id && (
                <div className="absolute top-full left-0 pt-1 z-[100] min-w-[160px]">
                    <div className="rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150"
                        style={{ background: dropdownBg, border: `1px solid ${dropdownBorder}` }}>
                        {options.map(opt => (
                            <button key={opt} onClick={() => onChange(opt)}
                                style={{
                                    color: value === opt ? "#3b82f6" : optionText,
                                    background: value === opt ? optionActiveBg : undefined,
                                }}
                                onMouseEnter={e => { if (value !== opt) (e.currentTarget as HTMLButtonElement).style.background = optionHoverBg; }}
                                onMouseLeave={e => { if (value !== opt) (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
                                className="w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors">
                                {opt}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-screen bg-transparent text-foreground pt-32 pb-12 px-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight mb-4">Course Catalog</h1>
                    <p className="text-xl text-foreground opacity-80 max-w-2xl mx-auto">
                        Explore our comprehensive library. Filters and search run on the server for blazing fast results.
                    </p>
                    {pagination.total > 0 && (
                        <p className="mt-3 text-sm text-foreground opacity-50 font-medium">
                            Showing {courses.length} of <strong>{pagination.total}</strong> courses
                        </p>
                    )}
                </div>

                {/* Search + Filter bar */}
                <div className="max-w-4xl mx-auto mb-12">
                    {/* Search */}
                    <div className="relative mb-4">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            {loading
                                ? <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                : <svg className="h-5 w-5 text-foreground opacity-50" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                                </svg>
                            }
                        </div>
                        <input
                            type="text"
                            placeholder="Search courses by title or description..."
                            value={searchInput}
                            onChange={e => setSearchInput(e.target.value)}
                            style={{ background: "var(--input-bg)", borderColor: "var(--input-border)" }}
                            className="w-full pl-11 pr-4 py-4 text-foreground border rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-lg shadow-sm placeholder:text-foreground/50"
                        />
                        {searchInput && (
                            <button onClick={() => setSearchInput("")} className="absolute inset-y-0 right-4 flex items-center text-foreground opacity-40 hover:opacity-80 transition-opacity">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        )}
                    </div>

                    {/* Filters */}
                    <div className="relative z-50 flex flex-wrap items-center gap-3 bg-white/5 backdrop-blur-xl p-2 rounded-2xl border border-white/10 shadow-sm">
                        <div className="flex items-center gap-2 px-4 py-2 text-sm font-bold opacity-70 border-r border-white/10">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                            Server Filters
                        </div>

                        <DropdownButton id="sort" label={SORT_LABELS[sortBy] || "Newest"} options={SORTS.map(s => SORT_LABELS[s])} value={SORT_LABELS[sortBy] || "Newest"}
                            onChange={v => applyFilter("sortBy", SORTS.find(s => SORT_LABELS[s] === v) || "newest")} />

                        <DropdownButton id="category" label={selectedCategory} options={CATEGORIES} value={selectedCategory}
                            onChange={v => applyFilter("category", v)} />

                        <DropdownButton id="duration" label={selectedDuration} options={DURATIONS} value={selectedDuration}
                            onChange={v => applyFilter("duration", v)} />

                        <DropdownButton id="type" label={selectedType} options={TYPES} value={selectedType}
                            onChange={v => applyFilter("type", v)} />

                        {hasActiveFilters && (
                            <button onClick={clearAll} className="ml-auto px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-500/10 rounded-xl transition-colors flex items-center gap-1.5">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                Clear all
                            </button>
                        )}
                    </div>
                </div>

                {/* Course Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="rounded-2xl h-80 animate-pulse" style={{ background: "var(--card)", border: "1px solid var(--card-border))" }} />
                        ))}
                    </div>
                ) : courses.length === 0 ? (
                    <div className="text-center p-16 bg-white/5 rounded-2xl border border-dashed border-white/20">
                        <p className="text-5xl mb-4">🔍</p>
                        <p className="text-xl font-bold text-foreground mb-2">No courses found</p>
                        <p className="text-foreground opacity-60">{searchInput ? `No results for "${searchInput}".` : "Try adjusting your filters."}</p>
                        {hasActiveFilters && <button onClick={clearAll} className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors">Clear Filters</button>}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {courses.map((course, i) => {
                            const enrollmentStatus = getEnrollmentStatus(course._id);
                            return (
                                <div
                                    key={course._id || i}
                                    onClick={() => router.push(`/course/${course._id}`)}
                                    className="text-foreground rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col group cursor-pointer animate-in fade-in slide-in-from-bottom-6"
                                    style={{ animationDelay: `${i * 60}ms`, background: "var(--card)", border: "1px solid var(--card-border)" }}
                                >
                                    <div className="relative h-48 w-full overflow-hidden">
                                        {course.image && !course.image.includes("placehold.co") ? (
                                            <img src={course.image} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center font-black text-white/90 text-4xl tracking-tighter group-hover:scale-105 transition-transform duration-500"
                                                style={{ backgroundColor: getCourseColor(course._id || course.title) }}>
                                                {course.title?.substring(0, 5) || "COURSE"}
                                            </div>
                                        )}
                                        <div className="absolute top-4 right-4">
                                            <span className="bg-black/40 backdrop-blur text-white font-bold text-xs uppercase tracking-wider px-3 py-1 rounded-full">
                                                {course.type || "Free"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-6 flex flex-col flex-1">
                                        <h3 className="text-xl font-bold text-foreground mb-2">{course.title}</h3>
                                        <p className="text-foreground opacity-70 mb-6 line-clamp-3 leading-relaxed flex-1 text-sm">{course.description}</p>

                                        <div className="flex justify-between items-center text-xs font-semibold text-foreground opacity-60 mb-5 pt-4 border-t border-white/10">
                                            <span className="flex items-center gap-1.5">
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                {course.duration || "10 Hours"}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                                                {course.modules?.length || 0} Modules
                                            </span>
                                        </div>

                                        <div className="mt-auto">
                                            {enrollmentStatus === 'enrolled' ? (
                                                <button onClick={e => { e.stopPropagation(); router.push(`/course/${course._id}`); }}
                                                    className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 border border-emerald-500/30">
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                    Continue Learning
                                                </button>
                                            ) : enrollmentStatus === 'pending_payment' ? (
                                                <button onClick={e => { e.stopPropagation(); handleEnroll(course._id); }}
                                                    disabled={enrolling === course._id}
                                                    className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-xl shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50">
                                                    {enrolling === course._id ? "Processing..." : "Complete Payment"}
                                                </button>
                                            ) : (
                                                <button onClick={e => { e.stopPropagation(); handleEnroll(course._id); }}
                                                    disabled={enrolling === course._id}
                                                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed">
                                                    {enrolling === course._id ? "Enrolling..." : course.type === "Paid" ? "Purchase" : "Enroll Now"}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Server-Driven Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="flex justify-center items-center mt-14 gap-2">
                        <button onClick={() => changePage(currentPage - 1)} disabled={currentPage === 1}
                            className="px-5 py-2.5 border border-white/20 rounded-xl font-semibold text-foreground opacity-80 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                            Previous
                        </button>

                        {/* Smart page range — show max 7 pages centered on current */}
                        {(() => {
                            const total = pagination.totalPages;
                            const cur = currentPage;
                            const delta = 2;
                            const range: (number | "...")[] = [];
                            let last = 0;
                            for (let i = 1; i <= total; i++) {
                                if (i === 1 || i === total || (i >= cur - delta && i <= cur + delta)) {
                                    if (last && i - last > 1) range.push("...");
                                    range.push(i);
                                    last = i;
                                }
                            }
                            return range.map((item, idx) =>
                                item === "..." ? (
                                    <span key={`ellipsis-${idx}`} className="w-11 h-11 flex items-center justify-center text-foreground opacity-40 font-bold">…</span>
                                ) : (
                                    <button key={item} onClick={() => changePage(item as number)}
                                        className={`w-11 h-11 rounded-xl font-bold transition-all shadow-sm ${currentPage === item ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105" : "border border-white/20 text-foreground opacity-70 hover:bg-white/10 hover:scale-105"}`}>
                                        {item}
                                    </button>
                                )
                            );
                        })()}

                        <button onClick={() => changePage(currentPage + 1)} disabled={currentPage === pagination.totalPages}
                            className="px-5 py-2.5 border border-white/20 rounded-xl font-semibold text-foreground opacity-80 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-2">
                            Next
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </button>
                    </div>
                )}

                {/* Results summary under pagination */}
                {pagination.totalPages > 1 && (
                    <p className="text-center text-sm text-foreground opacity-40 mt-4">
                        Page {currentPage} of {pagination.totalPages} · {pagination.total} total courses
                    </p>
                )}
            </div>
        </div>
    );
}

export default function CourseCatalog() {
    return (
        <Suspense fallback={
            <div className="flex justify-center items-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
            </div>
        }>
            <CourseCatalogInner />
        </Suspense>
    );
}
