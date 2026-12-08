"use client";

import React, { useRef } from "react";
import { CanvasInteractionMode, DetectedObject, ManualBox, PromptPoint } from "@/types";

interface ImageCanvasProps {
  imageUrl: string;
  isProcessing: boolean;
  detectedObjects: DetectedObject[];
  selectedObjectIds: Set<string>;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onToggleSelection: (id: string) => void;
  originalWidth: number;
  originalHeight: number;
  interactionMode: CanvasInteractionMode;
  promptPoints: PromptPoint[];
  promptBox: ManualBox | null;
  onAddPromptPoint: (x: number, y: number, label: 1 | -1) => void;
  onPromptBoxChange: (box: ManualBox | null) => void;
}

export function ImageCanvas({
  imageUrl,
  isProcessing,
  detectedObjects,
  selectedObjectIds,
  hoveredId,
  onHover,
  onToggleSelection,
  originalWidth,
  originalHeight,
  interactionMode,
  promptPoints,
  promptBox,
  onAddPromptPoint,
  onPromptBoxChange,
}: ImageCanvasProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const boxStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggedRef = useRef(false);

  const canvasPoint = (clientX: number, clientY: number) => {
    const rect = imageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return {
      x: Math.max(0, Math.min(originalWidth, ((clientX - rect.left) / rect.width) * originalWidth)),
      y: Math.max(0, Math.min(originalHeight, ((clientY - rect.top) / rect.height) * originalHeight)),
    };
  };

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    if (interactionMode !== "positive" && interactionMode !== "negative") return;
    const point = canvasPoint(event.clientX, event.clientY);
    if (point) onAddPromptPoint(point.x, point.y, interactionMode === "positive" ? 1 : -1);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (interactionMode !== "box") return;
    const point = canvasPoint(event.clientX, event.clientY);
    if (!point) return;
    boxStartRef.current = point;
    draggedRef.current = false;
    onPromptBoxChange({
      x_min: point.x,
      y_min: point.y,
      x_max: point.x,
      y_max: point.y,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!boxStartRef.current || interactionMode !== "box") return;
    const point = canvasPoint(event.clientX, event.clientY);
    if (!point) return;
    onPromptBoxChange({
      x_min: Math.min(boxStartRef.current.x, point.x),
      y_min: Math.min(boxStartRef.current.y, point.y),
      x_max: Math.max(boxStartRef.current.x, point.x),
      y_max: Math.max(boxStartRef.current.y, point.y),
    });
  };

  const handlePointerUp = () => {
    if (!boxStartRef.current) return;
    boxStartRef.current = null;
    const box = promptBox;
    if (!box || box.x_max - box.x_min < 4 || box.y_max - box.y_min < 4) {
      onPromptBoxChange(null);
      return;
    }
    draggedRef.current = true;
  };

  const isManual = interactionMode !== "select";
  const cursorClass =
    interactionMode === "box"
      ? "cursor-crosshair"
      : interactionMode === "positive" || interactionMode === "negative"
      ? "cursor-cell"
      : "";

  return (
    <div
      className={`relative w-full max-h-[600px] overflow-hidden rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center shadow-sm select-none ${cursorClass}`}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <img
        ref={imageRef}
        src={imageUrl}
        alt="Original Preview"
        className="max-h-[600px] w-auto h-auto object-contain block mx-auto"
        draggable={false}
      />

      <svg
        viewBox={`0 0 ${originalWidth} ${originalHeight}`}
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {detectedObjects.map((obj) => {
          const isSelected = selectedObjectIds.has(obj.id);
          const isHovered = hoveredId === obj.id;
          const { x_min, y_min, x_max, y_max } = obj.bbox;
          const boxWidth = x_max - x_min;
          const boxHeight = y_max - y_min;
          const isRegion = Boolean(obj.source && obj.source !== "yolo");
          const badgeText = isRegion
            ? `${obj.label}${obj.area_pixels ? ` · ${obj.area_pixels}px` : ""}`
            : `${obj.label} (${Math.round(obj.confidence * 100)}%)`;

          return (
            <g
              key={obj.id}
              style={{ cursor: isManual ? "default" : "pointer", pointerEvents: isManual ? "none" : "auto" }}
              onClick={() => onToggleSelection(obj.id)}
              onMouseEnter={() => onHover(obj.id)}
              onMouseLeave={() => onHover(null)}
            >
              {obj.mask_polygon && obj.mask_polygon.length > 2 && (
                <polygon
                  className="editor-outline"
                  points={obj.mask_polygon.map((point) => `${point[0]},${point[1]}`).join(" ")}
                  fill={isSelected ? "#10B981" : isHovered ? "#3B82F6" : "#6B7280"}
                  fillOpacity={isSelected ? (isHovered ? 0.44 : 0.32) : isHovered ? 0.2 : 0.06}
                  stroke={isSelected ? "#10B981" : isHovered ? "#2563EB" : "#9CA3AF"}
                  strokeWidth={isSelected || isHovered ? "2.5" : "1.5"}
                  strokeDasharray={isSelected ? "none" : "4 2"}
                  vectorEffect="non-scaling-stroke"
                />
              )}

              <rect
                className="editor-outline"
                x={x_min}
                y={y_min}
                width={boxWidth}
                height={boxHeight}
                fill={isSelected ? "#10B981" : isHovered ? "#3B82F6" : "transparent"}
                fillOpacity={isSelected ? 0.08 : isHovered ? 0.05 : 0}
                stroke={isSelected ? "#10B981" : isHovered ? "#2563EB" : "#9CA3AF"}
                strokeWidth={isHovered ? "3.5" : isSelected ? "3" : "1.5"}
                strokeDasharray={isSelected ? "none" : "3 3"}
                vectorEffect="non-scaling-stroke"
              />

              <rect
                x={x_min}
                y={Math.max(0, y_min - 26)}
                width={Math.max(94, badgeText.length * 7 + 32)}
                height="24"
                rx="4"
                fill={isSelected ? "#059669" : isHovered ? "#2563EB" : "#374151"}
                fillOpacity={isHovered ? "1" : "0.92"}
                className="transition-colors duration-150"
              />
              <text
                x={x_min + 8}
                y={Math.max(16, y_min - 9)}
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="600"
                fontFamily="sans-serif"
              >
                {isSelected ? "✓ " : ""}{badgeText}
              </text>
            </g>
          );
        })}

        {promptPoints.map((point, index) => (
          <g key={`${index}-${point.label}`}>
            <circle
              cx={point.x}
              cy={point.y}
              r={Math.max(5, originalWidth * 0.008)}
              fill={point.label === 1 ? "#10B981" : "#EF4444"}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text
              x={point.x}
              y={point.y + 4}
              fill="#FFFFFF"
              fontSize={Math.max(10, originalWidth * 0.014)}
              fontWeight="700"
              textAnchor="middle"
              fontFamily="sans-serif"
            >
              {point.label === 1 ? "+" : "−"}
            </text>
          </g>
        ))}

        {promptBox && (
          <rect
            x={promptBox.x_min}
            y={promptBox.y_min}
            width={promptBox.x_max - promptBox.x_min}
            height={promptBox.y_max - promptBox.y_min}
            fill="#3B82F6"
            fillOpacity="0.08"
            stroke="#2563EB"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
        )}
      </svg>

      {isProcessing && (
        <div aria-hidden="true" className="editor-scan pointer-events-none absolute inset-0 overflow-hidden ring-1 ring-inset ring-emerald-400/70" />
      )}
    </div>
  );
}
