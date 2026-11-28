"use client";

import React from "react";
import { Cpu, Layers, ShieldCheck, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { ModelRuntimeStatus, ModelStatusResponse } from "@/types";

interface ModelStatusPanelProps {
  status: ModelStatusResponse | null;
}

const MODELS = [
  { key: "yolo", name: "YOLO26x-Seg", icon: Cpu, note: "Object detection" },
  { key: "sam2", name: "SAM 2 Large", icon: Layers, note: "Pixel segmentation" },
  { key: "bria", name: "BRIA RMBG 2.0", icon: ShieldCheck, note: "Alpha refinement" },
] as const;

function pillClass(state: string): string {
  if (state === "ready") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (state === "running") return "bg-blue-50 text-blue-700 border-blue-200";
  if (state === "initializing") return "bg-amber-50 text-amber-700 border-amber-200";
  if (state === "error") return "bg-red-50 text-red-700 border-red-200";
  return "bg-gray-50 text-gray-600 border-gray-200";
}

function StatusIcon({ state }: { state: string }) {
  if (state === "ready") return <CheckCircle2 className="w-3.5 h-3.5" />;
  if (state === "running" || state === "initializing") {
    return <Loader2 className="w-3.5 h-3.5 animate-spin" />;
  }
  if (state === "error") return <AlertCircle className="w-3.5 h-3.5" />;
  return null;
}

function ModelCard({ model, runtime }: { model: (typeof MODELS)[number]; runtime: ModelRuntimeStatus }) {
  const Icon = model.icon;
  return (
    <div className="flex items-start space-x-3 p-3 rounded-lg border border-gray-200 bg-gray-50/60">
      <div className="w-8 h-8 rounded-md bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-emerald-600" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-gray-900 truncate">{model.name}</p>
          <span
            className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${pillClass(
              runtime.status
            )}`}
          >
            <StatusIcon state={runtime.status} />
            <span>{runtime.status.replace("_", " ")}</span>
          </span>
        </div>
        <p className="text-[10px] text-gray-500">{model.note}</p>
        <p className="text-[10px] text-gray-400 mt-1">
          Init: {runtime.initialized ? "yes" : "no"} · Runs: {runtime.inference_count}
        </p>
        {runtime.last_error && (
          <p className="text-[10px] text-red-600 mt-1 truncate" title={runtime.last_error}>
            {runtime.last_error}
          </p>
        )}
      </div>
    </div>
  );
}

export function ModelStatusPanel({ status }: ModelStatusPanelProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900">Model Status</h3>
        <span className="text-xs text-gray-500">
          {status ? `Device: ${status.device}` : "Checking..."}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
        {MODELS.map((model) => (
          <ModelCard
            key={model.key}
            model={model}
            runtime={
              status?.models[model.key] || {
                status: "not_initialized",
                initialized: false,
                inference_count: 0,
                last_error: null,
              }
            }
          />
        ))}
      </div>
    </div>
  );
}
