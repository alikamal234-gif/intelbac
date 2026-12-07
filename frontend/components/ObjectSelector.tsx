"use client";

import React from "react";
import { DetectedObject } from "@/types";
import { ApiService } from "@/services/api";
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
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center space-x-2">
          <Layers className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-semibold text-gray-900">
            {showRegionTools ? "Selected Regions" : "Objects"} ({selectedIds.size}/{objects.length})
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
            {previewLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Preview selected</span>
          </button>
        </div>
      )}

      <div className="mt-3 space-y-2 overflow-y-auto max-h-[380px] pr-1">
        {objects.map((object) => {
          const isSelected = selectedIds.has(object.id);
          const isHovered = hoveredId === object.id;
          const thumbnailSrc = object.thumbnail_url
            ? ApiService.getThumbnailUrl(object.thumbnail_url)
            : null;
          const isRegion = Boolean(object.source && object.source !== "yolo");

          return (
            <div
              key={object.id}
              onClick={() => onToggle(object.id)}
              onMouseEnter={() => onHover(object.id)}
              onMouseLeave={() => onHover(null)}
              className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-all duration-150 ${
                isSelected
                  ? isHovered
                    ? "border-emerald-600 bg-emerald-100/60 shadow-sm"
                    : "border-emerald-500 bg-emerald-50/50"
                  : isHovered
                  ? "border-gray-400 bg-gray-50/90 shadow-sm"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-5 h-5 rounded flex items-center justify-center border transition-colors flex-shrink-0 ${
                    isSelected
                      ? "bg-emerald-500 border-emerald-500 text-white"
                      : isHovered
                      ? "border-gray-400 bg-gray-50"
                      : "border-gray-300 bg-white"
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>

                <div className="w-11 h-11 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0 flex items-center justify-center">
                  {thumbnailSrc ? (
                    <img src={thumbnailSrc} alt={object.label} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-gray-400" />
                  )}
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-900 leading-tight">{object.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {isRegion
                      ? `Region · ${object.area_pixels ?? 0} px`
                      : `Confidence: ${(object.confidence * 100).toFixed(1)}%`}
                  </p>
                </div>
              </div>

              <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-mono font-medium">
                {object.id}
              </span>
            </div>
          );
        })}

        {objects.length === 0 && (
          <div className="py-8 text-center text-gray-400">
            <p className="text-xs">No items available. Use the controls below to choose an object.</p>
          </div>
        )}
      </div>
    </div>
  );
}
