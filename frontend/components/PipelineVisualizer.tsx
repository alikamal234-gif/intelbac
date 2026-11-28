"use client";

import React from "react";
import { CheckCircle2, Loader2, AlertCircle, Circle } from "lucide-react";
import { PipelineStage } from "@/types";

interface PipelineVisualizerProps {
  stages: PipelineStage[];
}

function StatusIcon({ status }: { status: PipelineStage["status"] }) {
  if (status === "SUCCESS") return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
  if (status === "RUNNING" || status === "PENDING") {
    return <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />;
  }
  if (status === "ERROR") return <AlertCircle className="w-4 h-4 text-red-600" />;
  if (status === "WARNING") return <AlertCircle className="w-4 h-4 text-amber-600" />;
  return <Circle className="w-4 h-4 text-gray-300" />;
}

export function PipelineVisualizer({ stages }: PipelineVisualizerProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900">AI Processing Pipeline</h3>
        <span className="text-xs text-gray-500">Live stage status</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4">
        {stages.map((stage) => (
          <div key={stage.key} className="relative flex flex-col items-center text-center space-y-1.5">
            <div className="w-9 h-9 rounded-full bg-gray-50 border border-gray-200 flex items-center justify-center">
              <StatusIcon status={stage.status} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-800">{stage.label}</p>
              <p className="text-[10px] text-gray-500">{stage.model}</p>
            </div>
            <p className="text-[10px] text-gray-400 truncate max-w-full" title={stage.message}>
              {stage.message}
            </p>
            {stage.duration_ms != null && (
              <span className="text-[10px] font-medium text-emerald-700">
                {stage.duration_ms.toFixed(0)}ms
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
