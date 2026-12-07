import {
  ImageUploadResponse,
  DetectionResponse,
  SegmentationResponse,
  BackgroundRemovalResponse,
  ProcessingEvent,
  ProcessingLogResponse,
  ModelStatusResponse,
  PromptPoint,
  PromptSegmentationResponse,
  DetectedObject,
  ManualBox,
} from "@/types";

// The browser must always call the same-origin proxy exposed by the frontend:
// - development: the `rewrites` block in next.config.ts forwards to FastAPI
// - production: the `rewrites` block in vercel.json forwards to FastAPI
// This keeps every request same-origin, so the backend never has to send CORS
// headers and no direct backend URL is ever used from the browser.
const DEFAULT_API_BASE_URL = "/api/v1";
const SERVER_API_BASE_URL = "http://localhost:8000/api/v1";

function normalizeBaseUrl(value: string): string {
  const base = value.replace(/\/+$/, "");
  return base.endsWith("/api/v1") ? base : `${base}/api/v1`;
}

function resolveApiBaseUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_API_URL || "").trim();

  if (typeof window === "undefined") {
    return normalizeBaseUrl(configured || SERVER_API_BASE_URL);
  }

  // Allow an explicit relative override (e.g. "/backend/api/v1"); ignore any
  // absolute URL so the browser can never bypass the proxy and hit CORS.
  if (configured.startsWith("/")) return normalizeBaseUrl(configured);

  return DEFAULT_API_BASE_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
const REQUEST_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_REQUEST_TIMEOUT_MS) || 120_000;

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  // Backend resource URLs (thumbnails, previews, downloads) already include
  // the /api/v1 prefix, so only prepend the origin to keep them same-origin.
  if (normalizedPath === "/api/v1" || normalizedPath.startsWith("/api/v1/")) {
    return `${API_ORIGIN}${normalizedPath}`;
  }
  return `${API_BASE_URL}${normalizedPath}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(resolveApiUrl(path), {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: "Request failed" }));
      throw new Error(
        typeof err.detail === "string" ? err.detail : `Request failed (${response.status})`
      );
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The AI service timed out. Check backend logs and try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Cannot reach the AI backend. Is the FastAPI service running?");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function requestBlob(path: string, init: RequestInit = {}): Promise<Blob> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(resolveApiUrl(path), {
      ...init,
      signal: controller.signal,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: "Request failed" }));
      throw new Error(typeof err.detail === "string" ? err.detail : "Request failed");
    }
    return response.blob();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The AI service timed out while generating the preview.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export class ApiService {
  static async uploadImage(file: File): Promise<ImageUploadResponse> {
    const formData = new FormData();
    formData.append("file", file);
    return request<ImageUploadResponse>("/images/upload", {
      method: "POST",
      body: formData,
    });
  }

  static async detectObjects(imageId: string): Promise<DetectionResponse> {
    return request<DetectionResponse>(`/detection/${imageId}`, { method: "POST" });
  }

  static async segmentObjects(
    imageId: string,
    selectedIds: string[]
  ): Promise<SegmentationResponse> {
    return request<SegmentationResponse>(`/segmentation/${imageId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selected_object_ids: selectedIds }),
    });
  }

  static async segmentWithPrompt(
    imageId: string,
    points: PromptPoint[],
    box: ManualBox | null
  ): Promise<PromptSegmentationResponse> {
    return request<PromptSegmentationResponse>(`/segmentation/${imageId}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points, box }),
    });
  }

  static async mergeRegions(imageId: string, regionIds: string[]): Promise<DetectedObject> {
    return request<DetectedObject>(`/segmentation/${imageId}/merge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ region_ids: regionIds }),
    });
  }

  static async previewRegions(imageId: string, regionIds: string[]): Promise<string> {
    const blob = await requestBlob(`/segmentation/${imageId}/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ region_ids: regionIds }),
    });
    return URL.createObjectURL(blob);
  }

  static async removeBackground(
    imageId: string,
    selectedIds: string[],
    useBria: boolean = true,
    featherRadius: number = 0
  ): Promise<BackgroundRemovalResponse> {
    return request<BackgroundRemovalResponse>(`/background/remove/${imageId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        selected_object_ids: selectedIds,
        use_bria_refinement: useBria,
        feather_radius: featherRadius,
      }),
    });
  }

  static async getProcessingLogs(processingId: string): Promise<ProcessingLogResponse> {
    return request<ProcessingLogResponse>(`/processing/${processingId}/logs`);
  }

  static async clearProcessingLogs(processingId: string): Promise<void> {
    await request(`/processing/${processingId}/logs`, { method: "DELETE" });
  }

  static subscribeToProcessingEvents(
    processingId: string,
    onEvent: (event: ProcessingEvent) => void,
    onError?: (message: string) => void
  ): EventSource {
    const source = new EventSource(resolveApiUrl(`/processing/${processingId}/events`));

    source.addEventListener("log", (message: MessageEvent) => {
      try {
        onEvent(JSON.parse(message.data) as ProcessingEvent);
      } catch {
        onError?.("Received a malformed AI log event.");
      }
    });

    source.onerror = () => {
      onError?.("Real-time AI log connection interrupted. Reconnecting automatically.");
    };

    return source;
  }

  static async getModelStatus(): Promise<ModelStatusResponse> {
    return request<ModelStatusResponse>("/models/status");
  }

  static async cleanupSession(sessionId: string): Promise<void> {
    try {
      await request(`/images/sessions/${sessionId}`, { method: "DELETE" });
    } catch {
      // Fire and forget: session cleanup is best-effort on navigation.
    }
  }

  static getOriginalImageUrl(imageId: string): string {
    return resolveApiUrl(`/images/${imageId}/preview`);
  }

  static getResultImageUrl(imageId: string): string {
    return resolveApiUrl(`/images/${imageId}/result`);
  }

  static getDownloadUrl(imageId: string): string {
    return resolveApiUrl(`/images/${imageId}/download`);
  }
}
