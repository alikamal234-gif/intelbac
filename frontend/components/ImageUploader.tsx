"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Upload, Loader2, AlertCircle } from "lucide-react";

interface ImageUploaderProps {
  onUpload: (file: File) => void;
  isLoading: boolean;
}

export function ImageUploader({ onUpload, isLoading }: ImageUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    if (!isLoading) fileInputRef.current?.click();
  };

  const validateAndHandle = (file: File) => {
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
        onClick={openPicker}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isLoading) setIsDragOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragOver(false);
        }}
        onDrop={handleDrop}
        className={`relative flex min-h-[230px] w-full cursor-pointer flex-col items-center justify-center rounded-[20px] border-2 border-dashed px-5 py-7 text-center transition-colors ${
          isDragOver
            ? "border-[#059669] bg-[#ECFDF5]"
            : "border-[#10B981] bg-[#FAFAFA] hover:border-[#059669] hover:bg-[#ECFDF5]/40"
        } ${isLoading ? "pointer-events-none opacity-70" : ""}`}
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

        <ImagePlus className="h-14 w-14 text-[#10B981]" strokeWidth={1.5} />

        <h2 className="mt-4 text-[24px] font-bold leading-tight text-[#111827]">
          Upload an Image
        </h2>

        <p className="mt-2 text-[15px] text-[#6B7280] sm:text-[16px]">
          Drag &amp; drop your image here, or click to browse
        </p>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            openPicker();
          }}
          disabled={isLoading}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Upload className="h-5 w-5" />
              Choose Image
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-red-600">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
