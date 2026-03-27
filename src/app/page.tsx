"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // The user requested the landing page to always be the login page
    router.push("/login");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
      <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  );
}
