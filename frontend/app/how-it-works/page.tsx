import type { Metadata } from "next";
import Link from "next/link";
import { ScanSearch, MousePointer2, Layers } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "How to Remove an Image Background",
  description: "Learn how to select objects, refine a selection and save a transparent PNG with Intellbac.",
  alternates: { canonical: "/how-it-works" },
};

const STEPS = [
  {
    title: "Detect Objects",
    icon: ScanSearch,
    description: "Upload your image and Intellbac finds the objects it can isolate.",
  },
  {
    title: "Select Objects",
    icon: MousePointer2,
    description: "Click the items you want to keep, or use points and a box to choose them.",
  },
  {
    title: "Remove Background",
    icon: Layers,
    description: "Download a clean transparent PNG with your original image size preserved.",
  },
];

export default function HowItWorksPage() {
  return (
    <main id="top" className="flex min-h-screen flex-col overflow-x-hidden bg-white text-[#111827]">
      <SiteHeader uploadHref="/#upload" />

      <section className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 -top-44 h-[380px] w-[380px] rounded-full"
          style={{ background: "radial-gradient(circle, #ECFDF5 0%, rgba(236,253,245,0) 70%)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-52 -right-40 h-[440px] w-[440px] rounded-full"
          style={{ background: "radial-gradient(circle, #ECFDF5 0%, rgba(236,253,245,0) 70%)" }}
        />

        <div className="relative mx-auto max-w-[1240px] px-4 pb-16 pt-16 text-center sm:px-6 sm:pt-20 lg:px-8">
          <h1 className="text-[38px] font-bold leading-tight tracking-tight sm:text-[48px] lg:text-[56px]">
            How to Remove an Image Background
          </h1>

          <p className="mx-auto mt-4 max-w-[680px] text-[16px] leading-relaxed text-[#6B7280] sm:text-[18px]">
            Three simple steps from image upload to transparent PNG.
          </p>

          <div className="mx-auto mt-14 grid max-w-[980px] grid-cols-1 gap-5 md:grid-cols-3">
            {STEPS.map(({ title, icon: Icon, description }, index) => (
              <div
                key={title}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-7 text-center shadow-sm"
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#10B981]">
                  <Icon className="h-7 w-7" strokeWidth={1.8} />
                </div>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#10B981]">
                  Step {index + 1}
                </p>
                <h2 className="mt-2 text-lg font-bold text-[#111827]">{title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">{description}</p>
              </div>
            ))}
          </div>

          <Link
            href="/#upload"
            className="mt-12 inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#059669]"
          >
            Get Started
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
