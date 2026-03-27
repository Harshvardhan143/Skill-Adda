"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";

// --- Cookie helpers (keep localStorage clean) ---
function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}
function setCookie(name: string, value: string, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Immediately purge any stale localStorage keys that are not 'isAuthenticated'
    // to satisfy the requirement of ONLY having isAuthenticated in storage.
    for (const key of Object.keys(localStorage)) {
      if (key !== "isAuthenticated") {
        localStorage.removeItem(key);
      }
    }

    const isAuth = !!localStorage.getItem("isAuthenticated");
    setIsAuthenticated(isAuth);

    // FORCE LIGHT MODE ON CERTIFICATE PAGE
    if (pathname.includes('/certificate')) {
      document.documentElement.classList.remove("dark");
      setIsDark(false);
      return;
    }

    if (!isAuth) {
      setIsAdmin(false);
      // Apply theme for guest
      const storedTheme = getCookie("theme_guest");
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (storedTheme === "dark" || (!storedTheme && prefersDark)) {
        document.documentElement.classList.add("dark");
        setIsDark(true);
      } else {
        document.documentElement.classList.remove("dark");
        setIsDark(false);
      }
      return;
    }

    // Fetch role + userId from the /me endpoint (no localStorage.user needed)
    fetch("/api/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setIsAdmin(data.user.role === "admin");
          const userId = data.user.id || "guest";
          userIdRef.current = userId;
          const themeKey = `theme_${userId}`;
          const storedTheme = getCookie(themeKey);
          const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
          if (storedTheme === "dark" || (!storedTheme && prefersDark)) {
            document.documentElement.classList.add("dark");
            setIsDark(true);
          } else {
            document.documentElement.classList.remove("dark");
            setIsDark(false);
          }
        }
      })
      .catch(() => {
        // If /api/me fails (token expired), silently clear auth
        setIsAdmin(false);
      });
  }, [pathname]);

  const userIdRef = useRef("guest");

  const toggleTheme = () => {
    // Don't allow theme toggling on certificate page
    if (pathname.includes('/certificate')) return;
    
    const themeKey = `theme_${userIdRef.current}`;
    if (isDark) {
      document.documentElement.classList.remove("dark");
      setCookie(themeKey, "light");
      setIsDark(false);
    } else {
      document.documentElement.classList.add("dark");
      setCookie(themeKey, "dark");
      setIsDark(true);
    }
  };

  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        // Scrolling down
        setIsVisible(false);
      } else {
        // Scrolling up
        setIsVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    // After printing, always show the navbar again
    const handleAfterPrint = () => setIsVisible(true);
    const handleBeforePrint = () => setIsVisible(false);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('afterprint', handleAfterPrint);
    window.addEventListener('beforeprint', handleBeforePrint);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('afterprint', handleAfterPrint);
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, [lastScrollY]);

  if (pathname === '/login' || pathname === '/signup' || pathname.startsWith('/admin') || pathname.includes('/learn') || pathname.includes('/certificate')) {
    return null;
  }

  return (
    <nav className={`fixed top-4 left-1/2 -translate-x-1/2 w-[95%] max-w-7xl z-50 transition-transform duration-300 print:hidden ${isVisible ? 'translate-y-0' : '-translate-y-[150%]'} `}>
      <div className="relative group">
        {/* 3D Depth Layer - Bottom shadow/bevel */}
        <div className="absolute -inset-0.5 bg-linear-to-r from-blue-400 to-purple-400 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>

        {/* Main Navbar Body */}
        <div className="relative flex items-center justify-between h-16 px-6 bg-(--glass) backdrop-blur-xl border border-(--glass-border) rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.05)] transition-transform duration-300 hover:scale-[1.01] hover:-translate-y-0.5">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-2 group/logo">
              <div className="w-8 h-8 bg-linear-to-br from-blue-500 to-purple-600 rounded-lg shadow-md transform rotate-12 group-hover/logo:rotate-0 transition-transform duration-300"></div>
              <span className="text-2xl font-bold bg-linear-to-r from-blue-600 to-purple-700 bg-clip-text text-transparent">
                Skill Adda
              </span>
            </Link>

            {isAuthenticated && (
              <div className="flex items-center space-x-2">
                <Link
                  href="/course"
                  className={`relative px-4 py-2 text-sm font-semibold transition-all ${pathname.startsWith('/course')
                    ? isDark ? 'text-blue-400' : 'text-black'
                    : isDark ? 'text-white' : 'text-black'
                    }`}
                >
                  Course
                  {pathname.startsWith('/course') && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 dark:bg-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></span>
                  )}
                </Link>

                {isAdmin ? (
                  <Link
                    href="/admin"
                    className={`relative px-4 py-2 text-sm font-semibold transition-all ${pathname.startsWith('/admin')
                      ? isDark ? 'text-purple-400' : 'text-black'
                      : isDark ? 'text-white' : 'text-black'
                      }`}
                  >
                    Admin Panel
                    {pathname.startsWith('/admin') && (
                      <span className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-600 dark:bg-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.5)]"></span>
                    )}
                  </Link>
                ) : (
                  <Link
                    href="/dashboard"
                    className={`relative px-4 py-2 text-sm font-semibold transition-all ${pathname.startsWith('/dashboard')
                      ? isDark ? 'text-blue-400' : 'text-black'
                      : isDark ? 'text-white' : 'text-black'
                      }`}
                  >
                    Dashboard
                    {pathname.startsWith('/dashboard') && (
                      <span className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 dark:bg-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]"></span>
                    )}
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-6">
            {!isAuthenticated && (
              <>
                <Link
                  href="/login"
                  className={`relative px-4 py-2 text-sm font-semibold transition-all hover:text-black dark:hover:text-white ${pathname === '/login' ? 'text-black dark:text-white' : 'text-black opacity-80 hover:opacity-100 dark:text-white dark:opacity-100'
                    }`}
                >
                  Login
                  {pathname === '/login' && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary shadow-[0_0_10px_rgba(59,130,246,0.5)]"></span>
                  )}
                </Link>

                <Link
                  href="/signup"
                  className="relative inline-flex items-center justify-center px-6 py-2.5 overflow-hidden font-bold text-white transition-all duration-300 bg-blue-600 rounded-xl group/btn hover:scale-105 active:scale-95 shadow-[0_10px_20px_rgba(37,99,235,0.2)]"
                >
                  <span className="absolute inset-0 w-full h-full bg-linear-to-br from-primary to-accent opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></span>
                  <span className="relative">Sign Up</span>
                </Link>
              </>
            )}

            <button
              onClick={toggleTheme}
              className="p-2 rounded-full bg-background hover:bg-(--secondary) transition-colors border border-(--input-border) text-foreground"
              aria-label="Toggle Dark Mode"
            >
              {isDark ? (
                <svg className="w-5 h-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {isAuthenticated && (
              <button
                onClick={async () => {
                  await fetch('/api/logout', { method: 'POST', credentials: 'include' });
                  localStorage.removeItem("isAuthenticated");
                  setIsAuthenticated(false);
                  router.push("/login");
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-500 bg-red-500/10 border border-red-400/25 hover:bg-red-500/20 transition-all"
              >
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Log out
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
