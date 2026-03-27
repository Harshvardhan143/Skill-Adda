"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getCourseColor } from "@/lib/utils";

/* ── Inline SVG Icons ── */
const IconUser = () => (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
);
const IconBook = () => (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
);
const IconPlus = () => (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
);
const IconLogout = () => (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
);
const IconCamera = () => (
    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);
const IconSearch = () => (
    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
);

/* ── Shared styles using CSS variables ── */
const card: React.CSSProperties = {
    background: "var(--card)",
    backdropFilter: "blur(20px)",
    WebkitBackdropFilter: "blur(20px)",
    border: "1px solid var(--glass-border)",
    borderRadius: 24,
    padding: "28px 24px",
    boxShadow: "0 20px 48px rgba(0,0,0,0.08)",
};

const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "11px 14px",
    boxSizing: "border-box",
    background: "var(--input-bg)",
    border: "1.5px solid var(--input-border)",
    borderRadius: 12,
    fontWeight: 600,
    fontSize: "0.9rem",
    color: "var(--foreground)",
    outline: "none",
    transition: "border-color 0.2s, box-shadow 0.2s",
};

export default function Dashboard() {
    const router = useRouter();

    const [name, setName] = useState("Admin User");
    const [email, setEmail] = useState("admin@test.com");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("student");
    const [photo, setPhoto] = useState("https://placehold.co/400");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [activeTab, setActiveTab] = useState("enrollments");
    const [enrollments, setEnrollments] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [saveSuccess, setSaveSuccess] = useState(false);

    const [newCourse, setNewCourse] = useState({
        title: "", description: "", type: "Free", duration: "10 Hours", imageFile: null as File | null
    });
    const [modules, setModules] = useState([{ title: "", description: "", lessons: [{ title: "", content: "", materials: [] }] }]);
    const [quiz, setQuiz] = useState([{ question: "", options: ["", "", "", ""], correctAnswer: "" }]);

    useEffect(() => {
        if (!localStorage.getItem("isAuthenticated")) { router.push("/login"); return; }
        fetch("/api/dashboard", { credentials: "include" })
            .then(r => { if (!r.ok) throw new Error(); return r.json(); })
            .then(data => {
                if (data.user) {
                    setName(`${data.user.firstName} ${data.user.lastName}`);
                    setEmail(data.user.email);
                    setRole(data.user.role);
                    if (data.user.photo) setPhoto(data.user.photo);
                } else { localStorage.removeItem("isAuthenticated"); router.push("/login"); }
            })
            .catch(() => router.push("/login"));

        fetch("/api/enrollments", { credentials: "include" })
            .then(r => { if (!r.ok) throw new Error(); return r.json(); })
            .then(data => { if (data.success) setEnrollments(data.enrollments || []); })
            .catch(() => { });
    }, [router]);

    const doLogout = async () => {
        await fetch('/api/logout', { method: 'POST', credentials: 'include' });
        localStorage.removeItem("isAuthenticated");
        router.push("/login");
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const fd = new FormData();
        fd.append("photo", file);
        try {
            const res = await fetch("/api/upload", { method: "POST", credentials: "include", body: fd });
            const data = await res.json();
            if (data.success && data.url) setPhoto(data.url);
            else alert("Upload failed: " + (data.error || "Unknown error"));
        } catch { alert("Upload failed"); }
        finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
    };

    const handleSaveChanges = async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ name, email, password: password || undefined }),
            });
            const data = await res.json();
            if (data.success) { setSaveSuccess(true); setPassword(""); setTimeout(() => setSaveSuccess(false), 3000); }
            else alert(data.error || "Update failed");
        } catch { alert("Update failed"); }
        finally { setSaving(false); }
    };

    const handleCreateCourse = async () => {
        if (!newCourse.title || !newCourse.description) { alert("Title and description are required."); return; }
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append("title", newCourse.title); fd.append("description", newCourse.description);
            fd.append("type", newCourse.type); fd.append("duration", newCourse.duration);
            if (newCourse.imageFile) fd.append("image", newCourse.imageFile);
            fd.append("modules", JSON.stringify(modules)); fd.append("quiz", JSON.stringify(quiz));
            const res = await fetch("/api/courses", { method: "POST", credentials: "include", body: fd });
            const data = await res.json();
            if (data.success) {
                alert("Course created successfully!");
                setActiveTab("profile");
                setNewCourse({ title: "", description: "", type: "Free", duration: "10 Hours", imageFile: null });
                setModules([{ title: "", description: "", lessons: [{ title: "", content: "", materials: [] }] }]);
                setQuiz([{ question: "", options: ["", "", "", ""], correctAnswer: "" }]);
            } else alert(data.error || "Failed to create course");
        } catch { alert("Failed to create course."); } finally { setSaving(false); }
    };

    const navItems = [
        { id: "profile", label: "Profile Settings", icon: <IconUser /> },
        { id: "enrollments", label: "My Enrollments", icon: <IconBook /> },
        ...(role === "admin" ? [{ id: "admin", label: "Course Builder", icon: <IconPlus /> }] : []),
    ];

    const filtered = enrollments.filter(e =>
        e.courseId?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.courseId?.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const avgProgress = enrollments.length
        ? Math.round(enrollments.reduce((s, e) => s + (e.progress || 0), 0) / enrollments.length)
        : 0;

    return (
        <div style={{ minHeight: "100vh", paddingTop: 128, paddingBottom: 64, paddingLeft: 24, paddingRight: 24 }}>
            <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", flexDirection: "row", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>

                {/* ── Sidebar ── */}
                <aside style={{ ...card, width: 256, minWidth: 220, flexShrink: 0 }}>
                    {/* Avatar */}
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24 }}>
                        <div style={{ position: "relative", marginBottom: 12 }}>
                            <div style={{
                                padding: 3, borderRadius: "50%",
                                background: "linear-gradient(135deg,#6366f1,#38bdf8)",
                                boxShadow: "0 6px 20px rgba(99,102,241,0.35)",
                            }}>
                                <img src={photo} alt="avatar" style={{
                                    width: 80, height: 80, borderRadius: "50%", objectFit: "cover",
                                    border: "3px solid var(--card)",
                                    display: "block",
                                }} />
                            </div>
                            <button onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{
                                position: "absolute", bottom: 2, right: 2,
                                width: 26, height: 26, borderRadius: "50%",
                                background: "linear-gradient(135deg,#6366f1,#38bdf8)",
                                border: "2px solid var(--card)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                cursor: "pointer", color: "#fff",
                            }}>
                                <IconCamera />
                            </button>
                            <input type="file" accept="image/*" style={{ display: "none" }} ref={fileInputRef} onChange={handlePhotoUpload} />
                        </div>
                        <h3 style={{ fontWeight: 800, fontSize: "1rem", color: "var(--foreground)", margin: 0, textAlign: "center" }}>{name}</h3>
                        <span style={{
                            marginTop: 6, fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.1em",
                            textTransform: "uppercase", borderRadius: 100, padding: "3px 12px", color: "#fff",
                            background: role === "admin"
                                ? "linear-gradient(90deg,#a855f7,#6366f1)"
                                : "linear-gradient(90deg,#6366f1,#38bdf8)",
                        }}>
                            {role}
                        </span>
                    </div>

                    {/* Stats */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
                        {[{ label: "Enrolled", val: enrollments.length }, { label: "Avg Progress", val: `${avgProgress}%` }].map(s => (
                            <div key={s.label} style={{
                                background: "rgba(99,102,241,0.08)",
                                border: "1px solid rgba(99,102,241,0.18)",
                                borderRadius: 14, padding: "12px 8px", textAlign: "center",
                            }}>
                                <div style={{ fontWeight: 900, fontSize: "1.3rem", color: "#6366f1", lineHeight: 1 }}>{s.val}</div>
                                <div style={{ fontSize: "0.65rem", fontWeight: 600, color: "var(--foreground)", opacity: 0.55, marginTop: 4 }}>{s.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Nav */}
                    <nav style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {navItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                style={{
                                    display: "flex", alignItems: "center", gap: 10,
                                    padding: "10px 14px", borderRadius: 14, border: "none",
                                    cursor: "pointer", fontWeight: 700, fontSize: "0.88rem",
                                    transition: "all 0.2s",
                                    background: activeTab === item.id
                                        ? "linear-gradient(135deg,#6366f1,#38bdf8)"
                                        : "transparent",
                                    color: activeTab === item.id ? "#fff" : "var(--foreground)",
                                    opacity: activeTab === item.id ? 1 : 0.7,
                                    boxShadow: activeTab === item.id
                                        ? "0 6px 20px rgba(99,102,241,0.3)"
                                        : "none",
                                    transform: activeTab === item.id ? "translateX(4px)" : "none",
                                    textAlign: "left",
                                    width: "100%",
                                }}
                            >
                                {item.icon} {item.label}
                            </button>
                        ))}
                        <div style={{ height: 1, background: "var(--glass-border)", margin: "6px 0" }} />
                        <button
                            onClick={doLogout}
                            style={{
                                display: "flex", alignItems: "center", gap: 10,
                                padding: "10px 14px", borderRadius: 14, border: "none",
                                cursor: "pointer", fontWeight: 700, fontSize: "0.88rem",
                                background: "transparent", color: "#ef4444",
                                textAlign: "left", width: "100%",
                            }}
                        >
                            <IconLogout /> Log out
                        </button>
                    </nav>
                </aside>

                {/* ── Main Content ── */}
                <main style={{ ...card, flex: 1, minWidth: 0, minHeight: 540 }}>

                    {/* ── Profile Tab ── */}
                    {activeTab === "profile" && (
                        <div>
                            <GradientBanner title="Profile Settings" sub="Manage your account details and preferences" grad="linear-gradient(135deg,#6366f1,#38bdf8)" />

                            <div style={{ maxWidth: 500, marginTop: 28 }}>
                                {/* Photo */}
                                <div style={{
                                    display: "flex", alignItems: "center", gap: 20,
                                    padding: 18, borderRadius: 16, marginBottom: 20,
                                    background: "rgba(99,102,241,0.07)",
                                    border: "1px solid rgba(99,102,241,0.15)",
                                }}>
                                    <div style={{ padding: 2.5, borderRadius: "50%", background: "linear-gradient(135deg,#6366f1,#38bdf8)", flexShrink: 0 }}>
                                        <img src={photo} alt="profile" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", border: "3px solid var(--card)", display: "block" }} />
                                    </div>
                                    <div>
                                        <p style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--foreground)", margin: "0 0 8px" }}>Profile Photo</p>
                                        <div style={{ display: "flex", gap: 8 }}>
                                            <button onClick={() => fileInputRef.current?.click()} disabled={uploading} style={{
                                                padding: "6px 14px", borderRadius: 10, border: "none",
                                                background: "linear-gradient(135deg,#6366f1,#38bdf8)",
                                                color: "#fff", fontWeight: 700, fontSize: "0.78rem", cursor: "pointer",
                                            }}>
                                                {uploading ? "Uploading…" : "Change Photo"}
                                            </button>
                                            <button onClick={() => setPhoto("https://placehold.co/400")} style={{
                                                padding: "6px 14px", borderRadius: 10,
                                                border: "1px solid rgba(239,68,68,0.3)",
                                                background: "rgba(239,68,68,0.07)",
                                                color: "#ef4444", fontWeight: 700, fontSize: "0.78rem", cursor: "pointer",
                                            }}>Remove</button>
                                        </div>
                                    </div>
                                </div>

                                {/* Fields */}
                                {[
                                    { label: "Full Name", type: "text", value: name, set: setName, ph: "" },
                                    { label: "Email Address", type: "email", value: email, set: setEmail, ph: "" },
                                    { label: "New Password", type: "password", value: password, set: setPassword, ph: "Leave blank to keep current" },
                                ].map(f => (
                                    <div key={f.label} style={{ marginBottom: 16 }}>
                                        <label style={{ display: "block", fontWeight: 700, fontSize: "0.75rem", color: "var(--foreground)", opacity: 0.55, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 5 }}>{f.label}</label>
                                        <input
                                            type={f.type} value={f.value} placeholder={f.ph}
                                            onChange={e => f.set(e.target.value)}
                                            style={inputStyle}
                                            onFocus={e => { e.target.style.borderColor = "#6366f1"; e.target.style.boxShadow = "0 0 0 4px rgba(99,102,241,0.12)"; }}
                                            onBlur={e => { e.target.style.borderColor = "var(--input-border)"; e.target.style.boxShadow = "none"; }}
                                        />
                                    </div>
                                ))}

                                <button
                                    onClick={handleSaveChanges}
                                    disabled={saving}
                                    style={{
                                        marginTop: 8, padding: "12px 32px", borderRadius: 14, border: "none",
                                        fontWeight: 800, fontSize: "0.95rem", color: "#fff", cursor: "pointer",
                                        background: saveSuccess ? "linear-gradient(135deg,#22c55e,#16a34a)" : "linear-gradient(135deg,#6366f1,#38bdf8)",
                                        boxShadow: saveSuccess ? "0 8px 24px rgba(34,197,94,0.3)" : "0 8px 24px rgba(99,102,241,0.3)",
                                        opacity: saving ? 0.7 : 1, transition: "all 0.3s",
                                    }}
                                >
                                    {saving ? "Saving…" : saveSuccess ? "✓ Saved!" : "Save Changes"}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── Enrollments Tab ── */}
                    {activeTab === "enrollments" && (
                        <div>
                            <GradientBanner
                                title="My Enrollments"
                                sub={`Track your learning journey · ${enrollments.length} courses enrolled`}
                                grad="linear-gradient(135deg,#6366f1,#818cf8)"
                            />

                            {/* Search */}
                            <div style={{ position: "relative", maxWidth: 360, margin: "24px 0" }}>
                                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--foreground)", opacity: 0.4 }}><IconSearch /></span>
                                <input
                                    type="text" placeholder="Search enrolled courses…"
                                    value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                    style={{ ...inputStyle, paddingLeft: 40 }}
                                />
                            </div>

                            {enrollments.length === 0 ? (
                                <div style={{
                                    textAlign: "center", padding: "56px 20px",
                                    border: "2px dashed rgba(99,102,241,0.2)", borderRadius: 20,
                                    background: "rgba(99,102,241,0.04)",
                                }}>
                                    <div style={{ fontSize: "3rem", marginBottom: 10 }}>📚</div>
                                    <h3 style={{ fontWeight: 800, color: "var(--foreground)", margin: "0 0 6px" }}>No courses yet</h3>
                                    <p style={{ color: "var(--foreground)", opacity: 0.55, marginBottom: 16, fontWeight: 500 }}>Explore the catalogue and start learning!</p>
                                    <button onClick={() => router.push("/course")} style={{
                                        padding: "10px 24px", borderRadius: 12, border: "none",
                                        background: "linear-gradient(135deg,#6366f1,#38bdf8)",
                                        color: "#fff", fontWeight: 700, cursor: "pointer",
                                    }}>Browse Courses</button>
                                </div>
                            ) : filtered.length === 0 ? (
                                <p style={{ color: "var(--foreground)", opacity: 0.55, fontWeight: 500, padding: "16px 0" }}>No courses match your search.</p>
                            ) : (
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 18 }}>
                                    {filtered.map((enr, i) => (
                                        <div
                                            key={i}
                                            onClick={() => router.push(`/course/${enr.courseId?._id}`)}
                                            style={{
                                                borderRadius: 18, overflow: "hidden", cursor: "pointer",
                                                background: "var(--card)",
                                                border: "1px solid var(--glass-border)",
                                                boxShadow: "0 4px 18px rgba(0,0,0,0.07)",
                                                transition: "transform 0.22s, box-shadow 0.22s",
                                                display: "flex", flexDirection: "column",
                                            }}
                                            onMouseOver={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "0 14px 36px rgba(99,102,241,0.18)"; }}
                                            onMouseOut={e => { (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 18px rgba(0,0,0,0.07)"; }}
                                        >
                                            <div style={{ height: 148, position: "relative", background: "var(--input-bg)" }}>
                                                {enr.courseId?.image && !enr.courseId.image.includes("placehold") ? (
                                                    <img src={enr.courseId.image} alt={enr.courseId.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                                ) : (
                                                    <div style={{
                                                        width: "100%", height: "100%", display: "flex",
                                                        alignItems: "center", justifyContent: "center",
                                                        fontWeight: 900, fontSize: "2rem", color: "rgba(255,255,255,0.9)",
                                                        background: getCourseColor(enr.courseId?._id || enr.courseId?.title),
                                                    }}>
                                                        {enr.courseId?.title?.substring(0, 5) || "CRSE"}
                                                    </div>
                                                )}
                                                <span style={{
                                                    position: "absolute", top: 10, right: 10,
                                                    background: "var(--glass)", backdropFilter: "blur(8px)",
                                                    border: "1px solid var(--glass-border)",
                                                    color: "var(--foreground)",
                                                    borderRadius: 100, padding: "3px 10px",
                                                    fontSize: "0.7rem", fontWeight: 700,
                                                }}>
                                                    {enr.courseId?.type || "Free"}
                                                </span>
                                            </div>
                                            <div style={{ padding: "14px 16px", flex: 1, display: "flex", flexDirection: "column" }}>
                                                <h3 style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--foreground)", margin: "0 0 5px" }}>
                                                    {enr.courseId?.title || "Unknown"}
                                                </h3>
                                                <p style={{ fontSize: "0.78rem", color: "var(--foreground)", opacity: 0.55, fontWeight: 500, lineHeight: 1.5, margin: "0 0 10px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                                    {enr.courseId?.description}
                                                </p>
                                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", fontWeight: 600, color: "var(--foreground)", opacity: 0.45, marginBottom: 10 }}>
                                                    <span>Enrolled {new Date(enr.enrollmentDate).toLocaleDateString()}</span>
                                                    <span>⏱ {enr.courseId?.duration || "10 Hrs"}</span>
                                                </div>
                                                <div style={{ marginTop: "auto", paddingTop: 10, borderTop: "1px solid var(--glass-border)" }}>
                                                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                                                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--foreground)", opacity: 0.7 }}>Progress</span>
                                                        <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#6366f1" }}>{enr.progress}%</span>
                                                    </div>
                                                    <div style={{ height: 6, borderRadius: 100, background: "rgba(99,102,241,0.12)", overflow: "hidden" }}>
                                                        <div style={{ height: "100%", borderRadius: 100, background: "linear-gradient(90deg,#6366f1,#38bdf8)", width: `${enr.progress}%`, transition: "width 0.6s" }} />
                                                    </div>
                                                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
                                                        <button
                                                            onClick={e => { e.stopPropagation(); router.push(`/course/${enr.courseId?._id}`); }}
                                                            style={{
                                                                padding: "7px 16px", borderRadius: 10, border: "none",
                                                                background: "linear-gradient(135deg,#6366f1,#38bdf8)",
                                                                color: "#fff", fontWeight: 700, fontSize: "0.78rem", cursor: "pointer",
                                                            }}
                                                        >
                                                            {enr.progress > 0 ? "Continue →" : "Start →"}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── Admin Course Builder ── */}
                    {activeTab === "admin" && role === "admin" && (
                        <div>
                            <GradientBanner title="🚀 Course Builder" sub="Create, structure and publish new courses" grad="linear-gradient(135deg,#a855f7,#6366f1)" />

                            <div style={{ maxWidth: 700, marginTop: 28 }}>
                                <AdminSection title="📋 Basic Information">
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                                        <div style={{ gridColumn: "1/-1" }}>
                                            <FLabel>Course Title</FLabel>
                                            <input value={newCourse.title} onChange={e => setNewCourse({ ...newCourse, title: e.target.value })} placeholder="e.g. Master React 18" style={inputStyle} />
                                        </div>
                                        <div style={{ gridColumn: "1/-1" }}>
                                            <FLabel>Description</FLabel>
                                            <textarea value={newCourse.description} onChange={e => setNewCourse({ ...newCourse, description: e.target.value })} rows={3} style={{ ...inputStyle, resize: "vertical" }} />
                                        </div>
                                        <div>
                                            <FLabel>Type</FLabel>
                                            <select value={newCourse.type} onChange={e => setNewCourse({ ...newCourse, type: e.target.value })} style={inputStyle}>
                                                <option>Free</option><option>Paid</option>
                                            </select>
                                        </div>
                                        <div>
                                            <FLabel>Duration</FLabel>
                                            <input value={newCourse.duration} onChange={e => setNewCourse({ ...newCourse, duration: e.target.value })} placeholder="e.g. 5 Hours" style={inputStyle} />
                                        </div>
                                        <div style={{ gridColumn: "1/-1" }}>
                                            <FLabel>Course Banner Image</FLabel>
                                            <input type="file" accept="image/*" onChange={e => setNewCourse({ ...newCourse, imageFile: e.target.files?.[0] || null })} style={{ ...inputStyle, padding: "9px 12px" }} />
                                        </div>
                                    </div>
                                </AdminSection>

                                <AdminSection title="📚 Modules & Lessons">
                                    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
                                        <button onClick={() => setModules([...modules, { title: "", description: "", lessons: [{ title: "", content: "", materials: [] }] }])} style={{ ...pillBtn, color: "#6366f1", border: "1px solid rgba(99,102,241,0.3)", background: "rgba(99,102,241,0.08)" }}>+ Add Module</button>
                                    </div>
                                    {modules.map((mod, mi) => (
                                        <div key={mi} style={{ marginBottom: 14, border: "1px solid rgba(139,92,246,0.25)", borderRadius: 16, padding: "14px 16px", background: "rgba(139,92,246,0.04)" }}>
                                            <div style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "center" }}>
                                                <span style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#8b5cf6,#6366f1)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "0.78rem", flexShrink: 0 }}>{mi + 1}</span>
                                                <input value={mod.title} onChange={e => { const nm = [...modules]; nm[mi].title = e.target.value; setModules(nm); }} placeholder="Module Title" style={{ ...inputStyle, flex: 1, fontWeight: 700 }} />
                                            </div>
                                            <input value={mod.description} onChange={e => { const nm = [...modules]; nm[mi].description = e.target.value; setModules(nm); }} placeholder="Module Description" style={inputStyle} />
                                            <div style={{ marginLeft: 38, marginTop: 10, paddingLeft: 14, borderLeft: "2px solid rgba(139,92,246,0.2)" }}>
                                                {mod.lessons.map((l, li) => (
                                                    <div key={li} style={{ marginBottom: 10, padding: "10px 12px", borderRadius: 12, background: "var(--input-bg)", border: "1px solid var(--input-border)" }}>
                                                        <div style={{ display: "flex", gap: 8, marginBottom: 7, alignItems: "center" }}>
                                                            <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "#8b5cf6", background: "rgba(139,92,246,0.12)", padding: "2px 7px", borderRadius: 6, flexShrink: 0 }}>L{li + 1}</span>
                                                            <input value={l.title} onChange={e => { const nm = [...modules]; nm[mi].lessons[li].title = e.target.value; setModules(nm); }} placeholder="Lesson Title" style={{ ...inputStyle, fontSize: "0.85rem", flex: 1 }} />
                                                        </div>
                                                        <textarea value={l.content} onChange={e => { const nm = [...modules]; nm[mi].lessons[li].content = e.target.value; setModules(nm); }} placeholder="Lesson content…" rows={2} style={{ ...inputStyle, fontSize: "0.85rem", resize: "vertical" }} />
                                                    </div>
                                                ))}
                                                <button onClick={() => { const nm = [...modules]; nm[mi].lessons.push({ title: "", content: "", materials: [] }); setModules(nm); }} style={{ fontSize: "0.8rem", color: "#8b5cf6", fontWeight: 700, background: "none", border: "none", cursor: "pointer" }}>+ Add Lesson</button>
                                            </div>
                                        </div>
                                    ))}
                                </AdminSection>

                                <AdminSection title="🏆 Final Quiz">
                                    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
                                        <button onClick={() => setQuiz([...quiz, { question: "", options: ["", "", "", ""], correctAnswer: "" }])} style={{ ...pillBtn, color: "#d946ef", border: "1px solid rgba(217,70,239,0.3)", background: "rgba(217,70,239,0.08)" }}>+ Add Question</button>
                                    </div>
                                    {quiz.map((q, qi) => (
                                        <div key={qi} style={{ marginBottom: 14, border: "1px solid rgba(217,70,239,0.25)", borderRadius: 16, padding: "14px 16px", background: "rgba(217,70,239,0.04)" }}>
                                            <p style={{ fontWeight: 800, fontSize: "0.7rem", color: "#d946ef", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.1em" }}>Question {qi + 1}</p>
                                            <input value={q.question} onChange={e => { const nq = [...quiz]; nq[qi].question = e.target.value; setQuiz(nq); }} placeholder="e.g. What is React?" style={inputStyle} />
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
                                                {q.options.map((opt, oi) => (
                                                    <div key={oi} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                        <span style={{ fontWeight: 800, fontSize: "0.75rem", color: "var(--foreground)", opacity: 0.4, width: 16 }}>{oi + 1}.</span>
                                                        <input value={opt} onChange={e => { const nq = [...quiz]; nq[qi].options[oi] = e.target.value; setQuiz(nq); }} placeholder={`Option ${oi + 1}`} style={{ ...inputStyle, flex: 1, fontSize: "0.85rem" }} />
                                                    </div>
                                                ))}
                                            </div>
                                            <div style={{ marginTop: 10 }}>
                                                <FLabel>✅ Correct Answer (exact text)</FLabel>
                                                <input value={q.correctAnswer} onChange={e => { const nq = [...quiz]; nq[qi].correctAnswer = e.target.value; setQuiz(nq); }} placeholder="Paste exact option text" style={{ ...inputStyle, borderColor: "rgba(34,197,94,0.4)", background: "rgba(34,197,94,0.05)" }} />
                                            </div>
                                        </div>
                                    ))}
                                </AdminSection>

                                <button onClick={handleCreateCourse} disabled={saving} style={{
                                    width: "100%", padding: "14px", borderRadius: 16, border: "none",
                                    fontWeight: 800, fontSize: "1rem", color: "#fff", cursor: "pointer",
                                    background: "linear-gradient(135deg,#a855f7,#6366f1)",
                                    boxShadow: "0 10px 32px rgba(168,85,247,0.3)",
                                    opacity: saving ? 0.7 : 1, transition: "all 0.25s",
                                }}>
                                    {saving ? "Publishing…" : "🚀 Publish Course"}
                                </button>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

/* ── Sub-components ── */
function GradientBanner({ title, sub, grad }: { title: string; sub: string; grad: string }) {
    return (
        <div style={{
            position: "relative", overflow: "hidden", borderRadius: 18,
            padding: "24px 28px", background: grad,
            boxShadow: "0 10px 32px rgba(99,102,241,0.25)",
            display: "flex", alignItems: "center", gap: 18,
        }}>
            <div style={{ position: "absolute", right: -24, top: -24, width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
            <div style={{ position: "relative" }}>
                <h2 style={{ fontWeight: 900, fontSize: "1.5rem", color: "#fff", margin: 0 }}>{title}</h2>
                <p style={{ margin: "4px 0 0", color: "rgba(255,255,255,0.75)", fontSize: "0.85rem", fontWeight: 500 }}>{sub}</p>
            </div>
        </div>
    );
}

function AdminSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div style={{
            marginBottom: 20, border: "1px solid var(--glass-border)",
            borderRadius: 18, overflow: "hidden",
            background: "var(--card)",
        }}>
            <div style={{ padding: "12px 18px", borderBottom: "1px solid var(--glass-border)", background: "rgba(99,102,241,0.05)" }}>
                <h3 style={{ fontWeight: 800, fontSize: "0.92rem", color: "var(--foreground)", margin: 0 }}>{title}</h3>
            </div>
            <div style={{ padding: "18px 18px" }}>{children}</div>
        </div>
    );
}

function FLabel({ children }: { children: React.ReactNode }) {
    return <label style={{ display: "block", fontWeight: 700, fontSize: "0.73rem", color: "var(--foreground)", opacity: 0.5, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 5 }}>{children}</label>;
}

const pillBtn: React.CSSProperties = {
    padding: "6px 14px", borderRadius: 10, fontWeight: 700, fontSize: "0.78rem", cursor: "pointer",
};
