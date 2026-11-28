import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Intellbac — Remove Background from Your Images",
  description: "Select the objects you want to keep and get a clean, transparent result in seconds.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-gray-900 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        {children}
      </body>
    </html>
  );
}
