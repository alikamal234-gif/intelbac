"use client";

import React from "react";
import { DetectedObject } from "@/types";
import { resolveApiUrl } from "@/services/api";
import { Check, Layers, Image as ImageIcon, Combine, Eye, Loader2 } from "lucide-react";

interface ObjectSelectorProps {
  objects: DetectedObject[];
  selectedIds: Set<string>;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onInvert: () => void;
  onMerge: () => void;
  onPreview: () => void;
  canMerge: boolean;
  previewLoading: boolean;
  showRegionTools: boolean;
}

export function ObjectSelector({
  objects,
  selectedIds,
  hoveredId,
  onHover,
  onToggle,
  onSelectAll,
  onDeselectAll,
  onInvert,
  onMerge,
  onPreview,
  canMerge,
  previewLoading,
  showRegionTools,
}: ObjectSelectorProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <div className="flex items-center space-x-2">
          <Layers className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-semibold text-gray-900">
            {showRegionTools ? "Regions" : "Objects"}
          </h3>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <button
            onClick={onSelectAll}
            className="text-emerald-600 hover:text-emerald-700 font-semibold px-1.5 py-1 rounded hover:bg-emerald-50 transition"
          >
            All
          </button>
          <span className="text-gray-300">|</span>
          <button
            onClick={onInvert}
            className="text-gray-600 hover:text-gray-800 font-medium px-1.5 py-1 rounded hover:bg-gray-100 transition"
          >
            Invert
          </button>
          <span className="text-gray-300">|</span>
          <button
            onClick={onDeselectAll}
            className="text-gray-500 hover:text-gray-700 px-1.5 py-1 rounded hover:bg-gray-100 transition"
          >
            Clear
          </button>
        </div>
      </div>

      {showRegionTools && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={onMerge}
            disabled={!canMerge}
            className="inline-flex items-center justify-center space-x-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Combine className="w-3.5 h-3.5" />
            <span>Merge selected</span>
          </button>
          <button
            onClick={onPreview}
            disabled={selectedIds.size === 0 || previewLoading}
            className="inline-flex items-center justify-center space-x-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {previewLoading ? <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Preview selected</span>
          </button>
        </div>
      )}

      {objects.length > 0 && (
        <p role="status" className="mt-3 text-xs font-medium text-slate-600">
          <span className="font-semibold tabular-nums text-emerald-800">{selectedIds.size}</span> of {objects.length} selected
        </p>
      )}

      <div className={`mt-2 max-h-[380px] space-y-2 overflow-y-auto p-1 ${objects.length > 0 ? "editor-enter" : ""}`}>
        {objects.map((object) => {
          const isSelected = selectedIds.has(object.id);
          const isHovered = hoveredId === object.id;
          const thumbnailSrc = object.thumbnail_url ? resolveApiUrl(object.thumbnail_url) : null;
          const isRegion = Boolean(object.source && object.source !== "yolo");

          return (
            <button
              key={object.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(object.id)}
              onMouseEnter={() => onHover(object.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(object.id)}
              onBlur={() => onHover(null)}
              className={`group flex w-full items-center gap-3 rounded-xl border p-2 text-left shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 motion-safe:transition motion-safe:duration-200 motion-safe:active:scale-[0.98] ${
                isSelected
                  ? isHovered
                    ? "border-emerald-500 bg-emerald-100/70"
                    : "border-emerald-200 bg-emerald-50/70"
                  : isHovered
                    ? "border-slate-400 bg-slate-50"
                    : "border-slate-200 bg-white"
              }`}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                {thumbnailSrc ? (
                  <img
                    src={thumbnailSrc}
                    alt=""
                    className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110"
                    loading="lazy"
                  />
                ) : (
                  <ImageIcon aria-hidden="true" className="h-5 w-5 text-slate-400" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-semibold leading-tight text-slate-900">{object.label}</span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  {isRegion
                    ? `Region · ${object.area_pixels ?? 0} px`
                    : `${Math.round(object.confidence * 100)}% confidence`}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border motion-safe:transition-colors ${
                  isSelected ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-300 bg-white text-emerald-700"
                }`}
              >
                <Check
                  className={`h-4 w-4 motion-safe:transition ${
                    isSelected ? "scale-100 opacity-100" : "scale-50 opacity-0"
                  }`}
                  strokeWidth={2.75}
                />
              </span>
            </button>
          );
        })}

        {objects.length === 0 && (
          <div className="py-8 text-center text-gray-400">
            <p className="text-xs">No objects detected yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
