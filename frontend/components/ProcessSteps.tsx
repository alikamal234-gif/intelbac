import { ScanSearch, MousePointer2, Layers } from "lucide-react";

const STEPS = [
  { title: "Detect Objects", icon: ScanSearch },
  { title: "Select Objects", icon: MousePointer2 },
  { title: "Remove Background", icon: Layers },
];

export function ProcessSteps() {
  return (
    <div id="how-it-works" className="relative mx-auto mt-8 grid max-w-[760px] grid-cols-1 gap-y-7 scroll-mt-24 sm:grid-cols-3 sm:gap-y-0 lg:mt-6">
      <div className="pointer-events-none absolute left-[16.666%] right-[16.666%] top-6 hidden h-px bg-[#10B981]/25 sm:block" />

      {STEPS.map(({ title, icon: Icon }) => (
        <div key={title} className="relative z-10 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#10B981] shadow-sm">
            <Icon className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <h3 className="mt-2.5 text-xs font-semibold text-[#111827] sm:text-sm">{title}</h3>
        </div>
      ))}
    </div>
  );
}
