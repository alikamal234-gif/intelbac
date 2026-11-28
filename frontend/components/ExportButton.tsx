"use client";

import React from "react";
import { Download } from "lucide-react";

interface ExportButtonProps {
  downloadUrl: string;
  filename?: string;
}

export function ExportButton({ downloadUrl, filename = "background_removed.png" }: ExportButtonProps) {
  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <button
      onClick={handleDownload}
      className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-medium text-sm px-5 py-2.5 rounded-lg shadow-sm transition"
    >
      <Download className="w-4 h-4" />
      <span>Download Transparent PNG</span>
    </button>
  );
}
