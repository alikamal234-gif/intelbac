"use client";

import React, { useId, useRef, useState } from "react";
import { ImagePlus, Upload, Loader2, AlertCircle } from "lucide-react";

interface ImageUploaderProps {
  onUpload: (file: File) => void;
  isLoading: boolean;
}

export function ImageUploader({ onUpload, isLoading }: ImageUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formatsId = useId();

  const openPicker = () => {
    if (!isLoading) fileInputRef.current?.click();
  };

  const validateAndHandle = (file: File) => {
    if (isLoading) return;
    setError(null);
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setError("Supported formats: JPG, JPEG, PNG, WEBP.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError("File exceeds the 25MB limit.");
      return;
    }
    onUpload(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) validateAndHandle(file);
  };

  return (
    <div className="w-full">
      <div
        aria-busy={isLoading}
        onClick={openPicker}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isLoading) setIsDragOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragOver(false);
        }}
        onDrop={handleDrop}
        className={`flex w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-3 rounded-[1.15rem] border border-dashed p-3 shadow-[0_8px_24px_-17px_rgba(20,65,49,0.45)] transition-colors sm:p-4 ${
          isDragOver
            ? "border-[#147354] bg-[#e6f5ec]"
            : "border-[#abc8b8] bg-white hover:border-[#147354]"
        } ${isLoading ? "cursor-wait" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) validateAndHandle(file);
            event.target.value = "";
          }}
        />

        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eaf4ed] text-[#146347]">
          <ImagePlus aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#122820]">Drop an image here</p>
          <p id={formatsId} className="mt-0.5 text-xs leading-5 text-[#4b6359]">JPG, PNG or WebP, up to 25 MB</p>
        </div>

        <button
          type="button"
          aria-describedby={formatsId}
          onClick={(event) => {
            event.stopPropagation();
            openPicker();
          }}
          disabled={isLoading}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[0.7rem] bg-[#146347] px-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0d4e36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146347] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
        >
          {isLoading ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />
              Uploading…
            </>
          ) : (
            <>
              <Upload aria-hidden="true" className="h-4 w-4" />
              Choose image
            </>
          )}
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-3 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
