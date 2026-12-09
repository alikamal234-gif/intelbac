import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  verification: { google: "lDKsSXgy_-vOXU9uQ3yWzCLYoMid2bsXvRoQr0CAxDY" },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.title,
    description: site.description,
    images: [{ url: "/etape_3.png", alt: "Intellbac's before-and-after background removal preview" }],
  },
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
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
