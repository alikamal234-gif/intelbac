import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Background Removal Examples",
  description: "See how to upload an image, select objects and export a transparent PNG with Intellbac.",
  alternates: { canonical: "/examples" },
};

const EXAMPLES = [
  {
    src: "/etape_1.png",
    width: 1521,
    height: 780,
    title: "Upload an Image",
    description: "Choose a JPG, JPEG, PNG, or WEBP image.",
  },
  {
    src: "/etape_2.png",
    width: 1518,
    height: 779,
    title: "Select Objects",
    description: "Pick the objects you want to keep.",
  },
  {
    src: "/etape_3.png",
    width: 1518,
    height: 779,
    title: "Remove Background",
    description: "Download a clean transparent PNG.",
  },
];

export default function ExamplesPage() {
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
            Background Removal Examples
          </h1>

          <p className="mx-auto mt-4 max-w-[680px] text-[16px] leading-relaxed text-[#6B7280] sm:text-[18px]">
            See how Intellbac turns an image into a clean transparent result.
          </p>

          <div className="mx-auto mt-14 grid max-w-[1080px] grid-cols-1 gap-6 md:grid-cols-3">
            {EXAMPLES.map((example, index) => (
              <article
                key={example.src}
                className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white text-left shadow-sm"
              >
                <div className="bg-[#FAFAFA] p-3">
                  <Image
                    src={example.src}
                    alt={`${example.title} example`}
                    width={example.width}
                    height={example.height}
                    priority={index === 0}
                    className="h-auto w-full rounded-xl border border-[#E5E7EB]"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#10B981]">
                    Step {index + 1}
                  </p>
                  <h2 className="mt-2 text-base font-bold text-[#111827]">{example.title}</h2>
                  <p className="mt-2 text-sm text-[#6B7280]">{example.description}</p>
                </div>
              </article>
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
