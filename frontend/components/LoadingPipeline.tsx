import { Check, CloudUpload, Eraser, ImageDown, MousePointer2, ScanSearch } from "lucide-react";
import type { WorkflowStep } from "@/types";

interface LoadingPipelineProps {
  step: WorkflowStep;
  className?: string;
}

const stages = [
  { label: "Upload", Icon: CloudUpload },
  { label: "Detect", Icon: ScanSearch },
  { label: "Select", Icon: MousePointer2 },
  { label: "Remove", Icon: Eraser },
  { label: "Export", Icon: ImageDown },
];

const steps: Partial<Record<WorkflowStep, { index: number; status?: string }>> = {
  uploading: { index: 0, status: "Uploading your image" },
  detecting: { index: 1, status: "Looking for objects" },
  selecting: { index: 2 },
  segmenting: { index: 3, status: "Isolating your selection" },
  removing_background: { index: 3, status: "Creating your transparent PNG" },
  completed: { index: 4 },
};

export function LoadingPipeline({ step, className = "" }: LoadingPipelineProps) {
  const current = steps[step];
  if (!current) return null;

  return (
    <div className={`mx-auto w-full max-w-[820px] overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm ${className}`}>
      <ol aria-label="Editing steps" className="grid grid-cols-5 gap-0.5 p-1.5 sm:gap-1 sm:p-2">
        {stages.map(({ label, Icon }, index) => {
          const isActive = index === current.index;
          const isDone = index < current.index;

          return (
            <li
              key={label}
              aria-current={isActive ? "step" : undefined}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-xs ${
                isActive ? "bg-emerald-50 text-emerald-900" : isDone ? "text-emerald-800" : "text-slate-500"
              }`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors ${
                  isActive ? "bg-emerald-700 text-white shadow-sm" : isDone ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-500"
                }`}
              >
                {isDone ? (
                  <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.5} />
                ) : (
                  <Icon aria-hidden="true" className="h-4 w-4" />
                )}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      <div role="status" aria-live="polite" aria-atomic="true">
        {current.status && (
          <div className="flex items-center gap-2 border-t border-emerald-100/80 bg-emerald-50/40 px-4 py-2.5 text-xs font-medium text-emerald-950">
            <span aria-hidden="true" className="editor-status-light h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
            {current.status}
          </div>
        )}
        {step === "completed" && <span className="sr-only">Transparent PNG ready</span>}
      </div>
      {current.status && (
        <div aria-hidden="true" className="h-1 overflow-hidden bg-emerald-100">
          <div className="editor-progress h-full w-2/5 bg-gradient-to-r from-emerald-300 via-emerald-600 to-emerald-300" />
        </div>
      )}
    </div>
  );
}
