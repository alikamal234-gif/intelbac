export type WorkflowStep =
  | "idle"
  | "uploading"
  | "detecting"
  | "selecting"
  | "segmenting"
  | "removing_background"
  | "completed"
  | "error";

export interface BoundingBox {
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

export interface DetectedObject {
  id: string;
  label: string;
  confidence: number;
  bbox: BoundingBox;
  mask_polygon?: number[][];
  thumbnail_url?: string;
  source?: string;
  area_pixels?: number | null;
}

export interface ImageMetadata {
  width: number;
  height: number;
  format: string;
  size_bytes: number;
  filename: string;
}

export interface ImageUploadResponse {
  image_id: string;
  processing_id: string;
  filename: string;
  preview_url: string;
  metadata: ImageMetadata;
  message: string;
}

export interface DetectionResponse {
  image_id: string;
  object_count: number;
  objects: DetectedObject[];
  execution_time_ms: number;
  status: string;
  mode: string;
  fallback_used: boolean;
  manual_prompts_required: boolean;
}

export interface PromptPoint {
  x: number;
  y: number;
  label: 1 | -1;
}

export interface PromptSegmentationResponse {
  image_id: string;
  region: DetectedObject;
  execution_time_ms: number;
  status: string;
}

export type CanvasInteractionMode = "select" | "positive" | "negative" | "box";

export interface ManualBox {
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

export interface SegmentedObject {
  id: string;
  label: string;
  mask_path: string;
  mask_preview_url?: string;
  area_pixels: number;
}

export interface SegmentationResponse {
  image_id: string;
  selected_count: number;
  segmented_objects: SegmentedObject[];
  combined_mask_url: string;
  execution_time_ms: number;
  status: string;
}

export interface BackgroundRemovalResponse {
  image_id: string;
  result_url: string;
  download_url: string;
  width: number;
  height: number;
  refined_with_bria: boolean;
  execution_time_ms: number;
  status: string;
}

export type ProcessingStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCESS"
  | "WARNING"
  | "ERROR";

export interface ProcessingEvent {
  processing_id: string;
  timestamp: string;
  stage: string;
  model: string;
  status: ProcessingStatus;
  message: string;
  duration_ms?: number | null;
  detail?: string | null;
}

export interface ProcessingLogResponse {
  processing_id: string;
  events: ProcessingEvent[];
}

export type ModelState =
  | "not_initialized"
  | "initializing"
  | "ready"
  | "running"
  | "error";

export interface ModelRuntimeStatus {
  status: ModelState;
  initialized: boolean;
  inference_count: number;
  last_error: string | null;
}

export interface ModelStatusResponse {
  device: string;
  is_initialized: boolean;
  models: {
    yolo: ModelRuntimeStatus;
    sam2: ModelRuntimeStatus;
    bria: ModelRuntimeStatus;
  };
}

export interface PipelineStage {
  key: string;
  label: string;
  model: string;
  status: "idle" | ProcessingStatus;
  message: string;
  duration_ms?: number | null;
}
