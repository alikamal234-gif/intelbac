import { Check, Loader2 } from "lucide-react";
import { WorkflowStep } from "@/types";

interface LoadingPipelineProps {
  step: WorkflowStep;
  className?: string;
}

const STAGES = ["Analyse", "Detections", "Selection", "Remove Background", "Export"];

function getActiveIndex(step: WorkflowStep): number {
  switch (step) {
    case "uploading":
      return 0;
    case "detecting":
      return 1;
    case "selecting":
      return 2;
    case "segmenting":
    case "removing_background":
      return 3;
    case "completed":
      return STAGES.length;
    default:
      return -1;
  }
}

export function LoadingPipeline({ step, className = "" }: LoadingPipelineProps) {
  const activeIndex = getActiveIndex(step);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mx-auto flex max-w-[820px] flex-wrap items-center justify-center gap-x-2 gap-y-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-sm sm:gap-x-3 ${className}`}
    >
      {STAGES.map((stage, index) => {
        const isDone = step === "completed" || index < activeIndex;
        const isActive = index === activeIndex && step !== "completed";
        const state = isDone ? "done" : isActive ? "active" : "pending";

        return (
          <div key={stage} className="flex items-center gap-2">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold ${
                state === "done"
                  ? "border-[#10B981] bg-[#ECFDF5] text-[#059669]"
                  : state === "active"
                  ? "border-[#10B981] bg-[#10B981] text-white"
                  : "border-[#E5E7EB] bg-white text-[#6B7280]"
              }`}
            >
              {state === "done" ? (
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              ) : state === "active" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                index + 1
              )}
            </div>

            <span
              className={`whitespace-nowrap text-[11px] font-medium sm:text-xs ${
                state === "done"
                  ? "text-[#059669]"
                  : state === "active"
                  ? "text-[#111827]"
                  : "text-[#6B7280]"
              }`}
            >
              {stage}
            </span>

            {index < STAGES.length - 1 && (
              <span className="ml-1 text-sm text-[#D1FAE5] sm:ml-2" aria-hidden="true">
                →
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
