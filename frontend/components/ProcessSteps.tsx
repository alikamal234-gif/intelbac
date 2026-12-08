import { ImageDown, MousePointer2, Upload } from "lucide-react";

const STEPS = [
  { title: "Upload your image", description: "Drop a photo or pick one from your device.", icon: Upload },
  { title: "Choose what stays", description: "Select the objects you want in the final image.", icon: MousePointer2 },
  { title: "Download the PNG", description: "Save your cutout with a transparent background.", icon: ImageDown },
];

export function ProcessSteps() {
  return (
    <section className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8 lg:py-9" aria-labelledby="home-steps">
      <h2 id="home-steps" className="text-lg font-bold tracking-tight text-[#122820]">How it works</h2>
      <ol className="mt-4 grid gap-5 sm:grid-cols-3 sm:gap-6">
        {STEPS.map(({ title, description, icon: Icon }) => (
          <li key={title} className="flex items-start gap-3 sm:border-t sm:border-[#e1ebe4] sm:pt-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[0.65rem] bg-[#edf6ef] text-[#146347]">
              <Icon aria-hidden="true" className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#122820]">{title}</h3>
              <p className="mt-0.5 text-sm leading-5 text-[#4b6359]">{description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
