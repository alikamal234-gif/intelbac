"use client";

import React from "react";
import { useBackgroundRemover } from "@/hooks/useBackgroundRemover";
import { ImageUploader } from "@/components/ImageUploader";
import { ImageCanvas } from "@/components/ImageCanvas";
import { ObjectSelector } from "@/components/ObjectSelector";
import { ProcessingPanel } from "@/components/ProcessingPanel";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { ExportButton } from "@/components/ExportButton";
import { SiteHeader } from "@/components/SiteHeader";
import { ProcessSteps } from "@/components/ProcessSteps";
import { SiteFooter } from "@/components/SiteFooter";
import { LoadingPipeline } from "@/components/LoadingPipeline";
import { ApiService } from "@/services/api";
import {
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Info,
  MousePointer2,
  Plus,
  Minus,
  SquareDashed,
  Play,
  Loader2,
} from "lucide-react";

export default function Home() {
  const {
    step,
    imageUpload,
    localPreviewUrl,
    detectedObjects,
    selectedObjectIds,
    hoveredObjectId,
    setHoveredObjectId,
    useBriaRefinement,
    setUseBriaRefinement,
    featherRadius,
    setFeatherRadius,
    removalResult,
    errorMessage,
    notification,
    interactionMode,
    setInteractionMode,
    promptPoints,
    promptBox,
    setPromptBox,
    addPromptPoint,
    clearPromptInputs,
    promptLoading,
    runPromptSegmentation,
    mergeSelectedRegions,
    previewUrl,
    previewLoading,
    previewSelectedRegions,
    clearPreview,
    handleUpload,
    toggleObjectSelection,
    selectAllObjects,
    deselectAllObjects,
    invertSelection,
    processRemoval,
    reset,
  } = useBackgroundRemover();

  const isUploaded = !!imageUpload;
  const isCompleted = step === "completed" && !!removalResult;
  const displayOriginalUrl = localPreviewUrl || (imageUpload ? ApiService.getOriginalImageUrl(imageUpload.image_id) : "");
  const hasPromptInput = promptPoints.length > 0 || promptBox !== null;

  return (
    <main id="top" className="flex min-h-screen flex-col overflow-x-hidden bg-white text-[#111827]">
      <SiteHeader uploadHref={isUploaded ? "#workspace" : "#upload"} />

      {!isUploaded ? (
        <section className="relative flex-1 overflow-hidden lg:h-[calc(100svh-125px)] lg:flex-none">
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

          <div className="relative mx-auto flex min-h-full max-w-[1240px] flex-col justify-center px-4 pb-8 pt-8 text-center sm:px-6 lg:px-8 lg:pb-5 lg:pt-5">
            <h1 className="text-[34px] font-bold leading-[1.02] tracking-tight sm:text-[40px] lg:text-[clamp(38px,4.8vh,52px)]">
              <span className="block text-[#111827]">Remove Background</span>
              <span className="block text-[#10B981]">from Your Images</span>
            </h1>

            <p className="mx-auto mt-3 max-w-[720px] text-[16px] leading-relaxed text-[#6B7280] sm:text-[17px] lg:text-[18px]">
              Select the objects you want to keep and get a clean, transparent result in seconds.
            </p>

            <ProcessSteps />

            {(step === "uploading" || step === "detecting") && (
              <LoadingPipeline step={step} className="mt-5" />
            )}

            <div id="upload" className="mx-auto mt-9 w-full max-w-[880px] scroll-mt-24 lg:mt-6">
              <ImageUploader
                onUpload={handleUpload}
                isLoading={step === "uploading" || step === "detecting"}
              />
            </div>
          </div>
        </section>
      ) : (
        <div id="workspace" className="mx-auto w-full max-w-[1240px] flex-1 scroll-mt-28 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Select Objects</h1>
              <p className="mt-1 text-sm text-[#6B7280]">Choose what to keep, then remove the background.</p>
            </div>
            <button
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs font-medium text-[#6B7280] transition-colors hover:bg-[#FAFAFA] hover:text-[#111827]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Start Over
            </button>
          </div>

          <LoadingPipeline step={step} className="mb-6" />

          {errorMessage && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Notice</p>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {notification && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-sm text-[#047857]">
              <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#059669]" />
              <p>{notification}</p>
            </div>
          )}

          {isCompleted && removalResult ? (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                  <div>
                    <h2 className="text-lg font-bold text-[#111827]">Background Removed</h2>
                    <p className="mt-0.5 text-xs text-[#6B7280]">Compare the original with your transparent PNG.</p>
                  </div>
                </div>

                <ExportButton
                  downloadUrl={ApiService.getDownloadUrl(imageUpload!.image_id)}
                  filename={`transparent_${imageUpload!.filename}`}
                />
              </div>

              <BeforeAfterSlider
                originalUrl={displayOriginalUrl}
                processedUrl={ApiService.getResultImageUrl(imageUpload!.image_id)}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 text-xs text-[#6B7280]">
                <span>
                  <span className="font-semibold text-[#111827]">Resolution: </span>
                  {removalResult.width} × {removalResult.height}px
                </span>
                <span>
                  <span className="font-semibold text-[#111827]">Edge Refinement: </span>
                  {removalResult.refined_with_bria ? "On" : "Standard"}
                </span>
                <span>
                  <span className="font-semibold text-[#111827]">Processing Time: </span>
                  {removalResult.execution_time_ms}ms
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="space-y-3 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#111827]">Image Preview</h2>
                  <span className="text-xs text-[#6B7280]">
                    {interactionMode === "select"
                      ? "Click a region to select or deselect it"
                      : interactionMode === "box"
                      ? "Drag on the image to draw a box"
                      : "Click the image to add or remove a point"}
                  </span>
                </div>

                <ImageCanvas
                  imageUrl={displayOriginalUrl}
                  detectedObjects={detectedObjects}
                  selectedObjectIds={selectedObjectIds}
                  hoveredId={hoveredObjectId}
                  onHover={setHoveredObjectId}
                  onToggleSelection={toggleObjectSelection}
                  originalWidth={imageUpload.metadata.width}
                  originalHeight={imageUpload.metadata.height}
                  interactionMode={interactionMode}
                  promptPoints={promptPoints}
                  promptBox={promptBox}
                  onAddPromptPoint={addPromptPoint}
                  onPromptBoxChange={setPromptBox}
                />

                {notification && (
                  <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <MousePointer2 className="h-4 w-4 text-[#059669]" />
                          <h3 className="text-sm font-semibold text-[#111827]">Manual Selection</h3>
                        </div>
                        <p className="mt-1 text-xs text-[#6B7280]">
                          Add points or draw a box around the object you want to keep.
                        </p>
                      </div>
                      <span className="rounded-md border border-[#A7F3D0] bg-white px-2 py-1 text-xs font-medium text-[#059669]">
                        {promptPoints.length} point{promptPoints.length === 1 ? "" : "s"}
                        {promptBox ? " · 1 box" : ""}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setInteractionMode("select")}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          interactionMode === "select"
                            ? "border-[#10B981] bg-[#10B981] text-white"
                            : "border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <MousePointer2 className="h-3.5 w-3.5" />
                        Select
                      </button>
                      <button
                        onClick={() => setInteractionMode("positive")}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          interactionMode === "positive"
                            ? "border-[#10B981] bg-[#10B981] text-white"
                            : "border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add point
                      </button>
                      <button
                        onClick={() => setInteractionMode("negative")}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          interactionMode === "negative"
                            ? "border-[#059669] bg-[#059669] text-white"
                            : "border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                        Remove point
                      </button>
                      <button
                        onClick={() => setInteractionMode("box")}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          interactionMode === "box"
                            ? "border-[#10B981] bg-[#10B981] text-white"
                            : "border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <SquareDashed className="h-3.5 w-3.5" />
                        Draw box
                      </button>
                      <div className="ml-auto flex items-center gap-2">
                        <button
                          onClick={clearPromptInputs}
                          disabled={!hasPromptInput}
                          className="rounded-lg px-3 py-2 text-xs font-medium text-[#6B7280] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Clear
                        </button>
                        <button
                          onClick={runPromptSegmentation}
                          disabled={!hasPromptInput || promptLoading}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {promptLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          {promptLoading ? "Processing..." : "Run selection"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-6 lg:col-span-4">
                <ObjectSelector
                  objects={detectedObjects}
                  selectedIds={selectedObjectIds}
                  hoveredId={hoveredObjectId}
                  onHover={setHoveredObjectId}
                  onToggle={toggleObjectSelection}
                  onSelectAll={selectAllObjects}
                  onDeselectAll={deselectAllObjects}
                  onInvert={invertSelection}
                  onMerge={mergeSelectedRegions}
                  onPreview={previewSelectedRegions}
                  canMerge={selectedObjectIds.size >= 2}
                  previewLoading={previewLoading}
                  showRegionTools={notification !== null}
                />

                {previewUrl && (
                  <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#111827]">Selection Preview</h3>
                      <button onClick={clearPreview} className="text-xs text-[#6B7280] hover:text-[#111827]">
                        Close
                      </button>
                    </div>
                    <img
                      src={previewUrl}
                      alt="Selected regions preview"
                      className="w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAFA]"
                    />
                  </div>
                )}

                <ProcessingPanel
                  step={step}
                  useBria={useBriaRefinement}
                  onToggleBria={setUseBriaRefinement}
                  featherRadius={featherRadius}
                  onChangeFeather={setFeatherRadius}
                  selectedCount={selectedObjectIds.size}
                  onProcess={processRemoval}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <SiteFooter />
    </main>
  );
}
