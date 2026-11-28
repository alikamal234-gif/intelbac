"use client";

import React, { useState, useRef, useCallback } from "react";

interface BeforeAfterSliderProps {
  originalUrl: string;
  processedUrl: string;
}

export function BeforeAfterSlider({
  originalUrl,
  processedUrl,
}: BeforeAfterSliderProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percent);
  }, []);

  const handleMouseDown = () => {
    isDragging.current = true;
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    handleMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches[0]) {
      handleMove(e.touches[0].clientX);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchMove={handleTouchMove}
      className="relative w-full max-h-[600px] overflow-hidden rounded-xl border border-gray-200 select-none cursor-ew-resize bg-checkerboard shadow-sm flex items-center justify-center"
    >
      {/* Background Layer: Processed Transparent PNG with Checkerboard */}
      <img
        src={processedUrl}
        alt="Removed Background"
        className="max-h-[600px] w-auto h-auto object-contain block mx-auto pointer-events-none"
      />

      {/* Top Layer: Original Image Clipped by Slider Position */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${sliderPosition}%` }}
      >
        <img
          src={originalUrl}
          alt="Original"
          className="max-h-[600px] w-auto h-auto object-contain block mx-auto pointer-events-none"
        />
      </div>

      {/* Dividing Divider Line & Drag Handle */}
      <div
        className="absolute top-0 bottom-0 w-1 bg-white shadow-lg pointer-events-none"
        style={{ left: `${sliderPosition}%` }}
      >
        <div
          onMouseDown={handleMouseDown}
          className="absolute top-1/2 -translate-y-1/2 -left-3.5 w-8 h-8 rounded-full bg-white shadow-md border-2 border-emerald-500 flex items-center justify-center cursor-ew-resize pointer-events-auto"
        >
          <div className="w-1.5 h-3 border-l border-r border-gray-400" />
        </div>
      </div>

      {/* Badges */}
      <div className="absolute bottom-3 left-3 bg-gray-900/80 text-white text-xs px-2.5 py-1 rounded font-medium backdrop-blur-sm">
        Original
      </div>
      <div className="absolute bottom-3 right-3 bg-emerald-600/90 text-white text-xs px-2.5 py-1 rounded font-medium backdrop-blur-sm">
        Background Removed
      </div>
    </div>
  );
}
