import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ClientMain from "@/components/ClientMain";

export const metadata: Metadata = {
  title: "Premium Auth - Next.js",
  description: "Secure login and signup pages with Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Navbar />
        <ClientMain>
          {children}
        </ClientMain>
      </body>
    </html>
  );
}
