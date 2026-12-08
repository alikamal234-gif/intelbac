"use client";

import React from "react";
import { Sparkles, Loader2, Sliders } from "lucide-react";
import { WorkflowStep } from "@/types";

interface ProcessingPanelProps {
  step: WorkflowStep;
  useBria: boolean;
  onToggleBria: (val: boolean) => void;
  featherRadius: number;
  onChangeFeather: (val: number) => void;
  selectedCount: number;
  onProcess: () => void;
}

export function ProcessingPanel({
  step,
  useBria,
  onToggleBria,
  featherRadius,
  onChangeFeather,
  selectedCount,
  onProcess,
}: ProcessingPanelProps) {
  const isProcessing = step === "segmenting" || step === "removing_background";

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
      <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
        <Sliders className="w-5 h-5 text-emerald-600" />
        <h3 className="text-sm font-semibold text-gray-900">
          Processing
        </h3>
      </div>

      <div className="space-y-1">
        <label className="flex items-start space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={useBria}
            onChange={(e) => onToggleBria(e.target.checked)}
            disabled={isProcessing}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
          />
          <div>
            <span className="text-sm font-medium text-gray-800">
              Refine edges
            </span>
            <p className="text-xs text-gray-500">
              Smooth edges around the objects you selected.
            </p>
          </div>
        </label>
      </div>

      {/* Feathering Slider */}
      <div className="space-y-1 pt-1">
        <div className="flex justify-between text-xs font-medium text-gray-700">
          <span>Edge Feather Radius</span>
          <span>{featherRadius}px</span>
        </div>
        <input
          type="range"
          min="0"
          max="10"
          step="1"
          value={featherRadius}
          onChange={(e) => onChangeFeather(Number(e.target.value))}
          disabled={isProcessing}
          className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
        />
      </div>

      {/* Execution Button */}
      <button
        onClick={onProcess}
        disabled={selectedCount === 0 || isProcessing}
        className={`w-full py-2.5 px-4 rounded-lg font-medium text-sm flex items-center justify-center space-x-2 text-white shadow-sm transition-all ${
          selectedCount === 0 || isProcessing
            ? "bg-gray-300 cursor-not-allowed"
            : "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800"
        }`}
      >
        {isProcessing ? (
          <>
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
            <span>Processing image...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>Remove Background ({selectedCount} Selected)</span>
          </>
        )}
      </button>
    </div>
  );
}
