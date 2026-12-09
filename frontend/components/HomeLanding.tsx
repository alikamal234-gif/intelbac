"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronsLeftRight } from "lucide-react";
import type { WorkflowStep } from "@/types";
import { ImageUploader } from "@/components/ImageUploader";
import { LoadingPipeline } from "@/components/LoadingPipeline";
import { ProcessSteps } from "@/components/ProcessSteps";

interface HomeLandingProps {
  step: WorkflowStep;
  errorMessage: string | null;
  onUpload: (file: File) => void;
}

const BACKGROUND_REMOVAL_QUESTIONS = [
  {
    question: "Can I keep more than one object in a photo?",
    answer: "Yes. Select each object you want to keep before removing the background. You can also use points or a box to refine the selection.",
  },
  {
    question: "Does removing the background resize my image?",
    answer: "The transparent PNG keeps the original width and height. You can place the cutout over a new color or photo, or use it in a product listing or design.",
  },
];

export function HomeLanding({ step, errorMessage, onUpload }: HomeLandingProps) {
  const [split, setSplit] = useState(52);
  const isUploading = step === "uploading";

  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-[#e1ebe4] bg-[#f4f8f3] bg-[radial-gradient(ellipse_at_top_right,_#e4f1e7,_transparent_62%)]">
        <div className="mx-auto grid max-w-[1240px] items-center gap-9 px-4 pb-10 pt-11 sm:px-6 sm:py-14 lg:grid-cols-[0.94fr_1.06fr] lg:gap-14 lg:px-8 lg:py-[72px]">
          <div className="min-w-0">
            <h1 className="text-[clamp(2.65rem,5.7vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.056em] text-[#122820]">
              Remove image <span className="block text-[#147354]">backgrounds.</span>
            </h1>
            <p className="mt-5 max-w-[420px] text-base leading-7 text-[#456056] sm:text-[17px]">
              Remove a photo background online with Intellbac. Choose what to keep and download a transparent PNG.
            </p>

            <div id="upload" className="mt-7 max-w-[465px] scroll-mt-24">
              <ImageUploader onUpload={onUpload} isLoading={isUploading} />
              {isUploading && <LoadingPipeline step={step} className="mt-3" />}
              {errorMessage && (
                <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {errorMessage}
                </p>
              )}
            </div>
          </div>

          <figure className="min-w-0 rounded-[1.5rem] border border-[#dce8df] bg-white/95 p-2 shadow-[0_24px_65px_-35px_rgba(26,73,58,0.45)] sm:p-3">
            <div className="relative isolate aspect-[5/4] overflow-hidden rounded-[1rem] bg-checkerboard focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#147354]">
              <Image
                src="/home/backpack-cutout.webp"
                alt=""
                fill
                loading="eager"
                unoptimized
                className="pointer-events-none select-none object-cover"
                draggable={false}
              />
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                <Image
                  src="/home/backpack-original.webp"
                  alt=""
                  fill
                  priority
                  unoptimized
                  className="pointer-events-none select-none object-cover"
                  draggable={false}
                />
              </div>

              <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#132b23] px-3 py-1.5 text-xs font-semibold text-white sm:left-4 sm:top-4">
                Before
              </span>
              <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#145941] shadow-sm sm:right-4 sm:top-4">
                After
              </span>

              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_#183e3050]" style={{ left: `${split}%` }}>
                <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#146347] shadow-[0_2px_12px_#142d2940]">
                  <ChevronsLeftRight className="h-5 w-5" strokeWidth={2} />
                </span>
              </div>
              <input
                aria-label="Compare the original backpack photo and the transparent cutout"
                aria-valuetext={`${split}% original photo`}
                type="range"
                min="0"
                max="100"
                value={split}
                onChange={(event) => setSplit(Number(event.target.value))}
                className="absolute inset-x-0 top-1/2 h-16 w-full -translate-y-1/2 cursor-ew-resize touch-pan-y opacity-0"
              />
            </div>

            <figcaption className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-2 pb-1.5 pt-3 text-xs text-[#4b6359] sm:px-3 sm:pb-1.5 sm:pt-3.5 sm:text-sm">
              <span>Drag to compare</span>
              <Link href="/examples" className="inline-flex items-center gap-1 font-semibold text-[#146347] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#147354]">
                View examples <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </figcaption>
          </figure>
        </div>
      </section>

      <ProcessSteps />

      <section className="border-t border-[#e1ebe4] bg-[#f4f8f3]" aria-labelledby="background-removal-questions">
        <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8 lg:py-9">
          <h2 id="background-removal-questions" className="text-lg font-bold tracking-tight text-[#122820]">
            Questions about background removal
          </h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2 sm:gap-6">
            {BACKGROUND_REMOVAL_QUESTIONS.map(({ question, answer }) => (
              <div key={question}>
                <dt className="text-sm font-semibold text-[#122820]">{question}</dt>
                <dd className="mt-1 text-sm leading-6 text-[#4b6359]">{answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
