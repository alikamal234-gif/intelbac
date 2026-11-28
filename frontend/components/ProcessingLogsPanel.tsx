"use client";

import React, { useEffect, useRef, useState } from "react";
import { Terminal, Copy, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { ProcessingEvent, ProcessingStatus } from "@/types";

interface ProcessingLogsPanelProps {
  events: ProcessingEvent[];
  technicalError: string | null;
  onClear: () => void;
}

function statusClass(status: ProcessingStatus): string {
  if (status === "SUCCESS") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "RUNNING" || status === "PENDING") {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  if (status === "WARNING") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-red-50 text-red-700 border-red-200";
}

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleTimeString();
}

export function ProcessingLogsPanel({
  events,
  technicalError,
  onClear,
}: ProcessingLogsPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [events]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        events
          .map(
            (event) =>
              `[${event.timestamp}] ${event.stage}/${event.model} ${event.status}: ${event.message}${
                event.detail ? ` (${event.detail})` : ""
              }`
          )
          .join("\n")
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center space-x-2">
          <Terminal className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm font-semibold text-gray-900">AI Processing Logs</h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
            {events.length} events
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            disabled={events.length === 0}
            className="inline-flex items-center space-x-1 text-xs font-medium text-gray-600 hover:text-gray-900 px-2 py-1 rounded-md border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          <button
            onClick={onClear}
            disabled={events.length === 0}
            className="inline-flex items-center space-x-1 text-xs font-medium text-gray-600 hover:text-gray-900 px-2 py-1 rounded-md border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {technicalError && (
        <details className="mt-3 group rounded-lg border border-red-200 bg-red-50/60 px-3 py-2">
          <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-medium text-red-700">
            <span className="inline-flex items-center space-x-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Technical details (sanitized)</span>
            </span>
            <span className="text-[10px] text-red-500 group-open:hidden">Show</span>
            <span className="text-[10px] text-red-500 hidden group-open:inline">Hide</span>
          </summary>
          <pre className="mt-2 whitespace-pre-wrap break-words text-[11px] font-mono text-red-700">
            {technicalError}
          </pre>
        </details>
      )}

      <div
        ref={scrollRef}
        className="mt-3 h-64 overflow-y-auto rounded-lg border border-gray-200 bg-gray-950 p-3 font-mono text-[11px] leading-relaxed"
      >
        {events.length === 0 ? (
          <p className="text-gray-500">Waiting for AI pipeline events...</p>
        ) : (
          events.map((event, index) => (
            <div key={`${event.timestamp}-${index}`} className="mb-1.5 last:mb-0">
              <span className="text-gray-500">{formatTime(event.timestamp)} </span>
              <span
                className={`inline-block px-1.5 rounded border ${statusClass(event.status)}`}
              >
                {event.status}
              </span>
              <span className="text-sky-300"> {event.stage}</span>
              <span className="text-gray-400">/{event.model}</span>
              <span className="text-gray-200"> {event.message}</span>
              {event.duration_ms != null && (
                <span className="text-emerald-300"> ({event.duration_ms.toFixed(0)}ms)</span>
              )}
              {event.detail && (
                <div className="pl-2 text-amber-300 break-words" title={event.detail}>
                  {event.detail}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="mt-3 flex items-center space-x-1.5 text-[11px] text-gray-500">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        <span>Live SSE stream · secrets and image data are never included in logs</span>
      </div>
    </div>
  );
}
