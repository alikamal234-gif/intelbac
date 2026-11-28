"use client";

import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import {
  WorkflowStep,
  ImageUploadResponse,
  DetectedObject,
  BackgroundRemovalResponse,
  ProcessingEvent,
  ModelStatusResponse,
  PipelineStage,
  PromptPoint,
  CanvasInteractionMode,
  ManualBox,
} from "@/types";
import { ApiService } from "@/services/api";

const PIPELINE_STAGES = [
  { key: "image_validation", label: "Image Validation", model: "System" },
  { key: "image_upload", label: "Image Upload", model: "System" },
  { key: "yolo_detection", label: "Object Detection", model: "YOLO26x-Seg" },
  { key: "sam2_auto_mask", label: "SAM 2 Auto Masks", model: "SAM 2 Large" },
  { key: "sam2_prompt", label: "Manual Prompts", model: "SAM 2 Large" },
  { key: "region_merge", label: "Region Merge", model: "SAM 2 Large" },
  { key: "region_preview", label: "Region Preview", model: "System" },
  { key: "sam2_segmentation", label: "Segmentation", model: "SAM 2 Large" },
  { key: "bria_refinement", label: "Alpha Refinement", model: "BRIA RMBG 2.0" },
  { key: "png_generation", label: "PNG Export", model: "Image Processing" },
];

function eventKey(event: ProcessingEvent): string {
  return `${event.timestamp}|${event.stage}|${event.model}|${event.status}|${event.message}`;
}

export function useBackgroundRemover() {
  const [step, setStep] = useState<WorkflowStep>("idle");
  const [imageUpload, setImageUpload] = useState<ImageUploadResponse | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [detectedObjects, setDetectedObjects] = useState<DetectedObject[]>([]);
  const [selectedObjectIds, setSelectedObjectIds] = useState<Set<string>>(new Set());
  const [hoveredObjectId, setHoveredObjectId] = useState<string | null>(null);
  const [useBriaRefinement, setUseBriaRefinement] = useState<boolean>(true);
  const [featherRadius, setFeatherRadius] = useState<number>(0);
  const [removalResult, setRemovalResult] = useState<BackgroundRemovalResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [technicalError, setTechnicalError] = useState<string | null>(null);
  const [processingLogs, setProcessingLogs] = useState<ProcessingEvent[]>([]);
  const [modelStatus, setModelStatus] = useState<ModelStatusResponse | null>(null);
  const [detectionMode, setDetectionMode] = useState<string>("yolo");
  const [fallbackActive, setFallbackActive] = useState<boolean>(false);
  const [manualPromptsRequired, setManualPromptsRequired] = useState<boolean>(false);
  const [interactionMode, setInteractionMode] = useState<CanvasInteractionMode>("select");
  const [promptPoints, setPromptPoints] = useState<PromptPoint[]>([]);
  const [promptBox, setPromptBox] = useState<ManualBox | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [promptLoading, setPromptLoading] = useState<boolean>(false);

  const prevBlobUrlRef = useRef<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const activeSessionIdRef = useRef<string | null>(null);
  const processingIdRef = useRef<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const seenEventsRef = useRef<Set<string>>(new Set());

  const applyLogEvent = useCallback((event: ProcessingEvent) => {
    const key = eventKey(event);
    if (seenEventsRef.current.has(key)) return;
    seenEventsRef.current.add(key);
    setProcessingLogs((prev) => [...prev, event].slice(-500));
    if (event.status === "ERROR") setTechnicalError(event.detail || event.message);
  }, []);

  const stopMonitoring = useCallback(() => {
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
  }, []);

  const startMonitoring = useCallback(
    (processingId: string) => {
      stopMonitoring();
      processingIdRef.current = processingId;
      seenEventsRef.current.clear();
      setProcessingLogs([]);
      setTechnicalError(null);

      ApiService.getProcessingLogs(processingId)
        .then((history) => history.events.forEach(applyLogEvent))
        .catch(() => undefined);

      ApiService.getModelStatus()
        .then(setModelStatus)
        .catch(() => undefined);

      eventSourceRef.current = ApiService.subscribeToProcessingEvents(
        processingId,
        applyLogEvent,
        (message) => setTechnicalError((prev) => prev || message)
      );
    },
    [applyLogEvent, stopMonitoring]
  );

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrl(null);
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      ApiService.getModelStatus()
        .then((status) => {
          if (active) setModelStatus(status);
        })
        .catch(() => undefined);
    };
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopMonitoring();
      if (prevBlobUrlRef.current) URL.revokeObjectURL(prevBlobUrlRef.current);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (activeSessionIdRef.current) ApiService.cleanupSession(activeSessionIdRef.current);
    };
  }, [stopMonitoring]);

  const clearLogs = useCallback(async () => {
    setProcessingLogs([]);
    seenEventsRef.current.clear();
    const id = processingIdRef.current;
    if (!id) return;
    try {
      await ApiService.clearProcessingLogs(id);
    } catch {
      setProcessingLogs((prev) => prev);
    }
  }, []);

  const pipelineStages = useMemo<PipelineStage[]>(() => {
    return PIPELINE_STAGES.map((definition) => {
      const related = processingLogs.filter((event) => event.stage === definition.key);
      const latest = related[related.length - 1];
      const timed = [...related].reverse().find((event) => event.duration_ms != null);
      return {
        key: definition.key,
        label: definition.label,
        model: definition.model,
        status: latest ? latest.status : "idle",
        message: latest ? latest.message : "Waiting",
        duration_ms: timed?.duration_ms ?? null,
      };
    });
  }, [processingLogs]);

  const notification = useMemo(() => {
    if (manualPromptsRequired) {
      return "Automatic selection found no clear regions. Use points or a box to choose the object.";
    }
    if (detectionMode === "sam2_fallback") {
      return "Automatic object detection found no supported objects. Region selection is being used instead.";
    }
    return null;
  }, [detectionMode, manualPromptsRequired]);

  const handleUpload = useCallback(
    async (file: File) => {
      try {
        setErrorMessage(null);
        setTechnicalError(null);
        stopMonitoring();
        revokePreview();

        if (prevBlobUrlRef.current) URL.revokeObjectURL(prevBlobUrlRef.current);
        const clientUrl = URL.createObjectURL(file);
        prevBlobUrlRef.current = clientUrl;
        setLocalPreviewUrl(clientUrl);

        setStep("uploading");
        const uploadRes = await ApiService.uploadImage(file);
        activeSessionIdRef.current = uploadRes.image_id;
        setImageUpload(uploadRes);
        startMonitoring(uploadRes.processing_id || uploadRes.image_id);

        setStep("detecting");
        const detectRes = await ApiService.detectObjects(uploadRes.image_id);
        setDetectedObjects(detectRes.objects);
        setDetectionMode(detectRes.mode || "yolo");
        setFallbackActive(Boolean(detectRes.fallback_used));
        setManualPromptsRequired(Boolean(detectRes.manual_prompts_required));
        setInteractionMode(detectRes.manual_prompts_required ? "positive" : "select");
        setPromptPoints([]);
        setPromptBox(null);

        setSelectedObjectIds(new Set(detectRes.objects.map((object) => object.id)));
        setStep("selecting");
      } catch (err: any) {
        const message = err?.message || "An error occurred during upload and detection.";
        setErrorMessage(message);
        setTechnicalError(message);
        setStep("error");
      }
    },
    [revokePreview, startMonitoring, stopMonitoring]
  );

  const toggleObjectSelection = useCallback((id: string) => {
    setSelectedObjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAllObjects = useCallback(() => {
    setSelectedObjectIds(new Set(detectedObjects.map((object) => object.id)));
  }, [detectedObjects]);

  const deselectAllObjects = useCallback(() => {
    setSelectedObjectIds(new Set());
  }, []);

  const invertSelection = useCallback(() => {
    setSelectedObjectIds((prev) => {
      const next = new Set<string>();
      detectedObjects.forEach((object) => {
        if (!prev.has(object.id)) next.add(object.id);
      });
      return next;
    });
  }, [detectedObjects]);

  const addPromptPoint = useCallback((x: number, y: number, label: 1 | -1) => {
    setPromptPoints((prev) => [...prev, { x, y, label }].slice(-20));
  }, []);

  const clearPromptInputs = useCallback(() => {
    setPromptPoints([]);
    setPromptBox(null);
    setErrorMessage(null);
  }, []);

  const runPromptSegmentation = useCallback(async () => {
    if (!imageUpload) return;
    if (promptPoints.length === 0 && !promptBox) {
      setErrorMessage("Add at least one point or drag a bounding box before running selection.");
      return;
    }
    try {
      setPromptLoading(true);
      setErrorMessage(null);
      setTechnicalError(null);
      const response = await ApiService.segmentWithPrompt(
        imageUpload.image_id,
        promptPoints,
        promptBox
      );
      setDetectedObjects((prev) => [...prev, response.region]);
      setSelectedObjectIds(new Set([response.region.id]));
      setManualPromptsRequired(false);
      setInteractionMode("select");
      setPromptPoints([]);
      setPromptBox(null);
      revokePreview();
    } catch (err: any) {
      const message = err?.message || "Selection failed. Please try again.";
      setErrorMessage(message);
      setTechnicalError(message);
    } finally {
      setPromptLoading(false);
    }
  }, [imageUpload, promptBox, promptPoints, revokePreview]);

  const mergeSelectedRegions = useCallback(async () => {
    if (!imageUpload) return;
    const ids = Array.from(selectedObjectIds);
    if (ids.length < 2) {
      setErrorMessage("Select at least two regions to merge.");
      return;
    }
    try {
      setErrorMessage(null);
      setTechnicalError(null);
      const merged = await ApiService.mergeRegions(imageUpload.image_id, ids);
      setDetectedObjects((prev) => [...prev.filter((object) => !ids.includes(object.id)), merged]);
      setSelectedObjectIds(new Set([merged.id]));
      revokePreview();
    } catch (err: any) {
      const message = err?.message || "Region merge failed.";
      setErrorMessage(message);
      setTechnicalError(message);
    }
  }, [imageUpload, revokePreview, selectedObjectIds]);

  const previewSelectedRegions = useCallback(async () => {
    if (!imageUpload) return;
    const ids = Array.from(selectedObjectIds);
    if (ids.length === 0) {
      setErrorMessage("Select at least one region to preview.");
      return;
    }
    try {
      setPreviewLoading(true);
      setErrorMessage(null);
      const nextUrl = await ApiService.previewRegions(imageUpload.image_id, ids);
      revokePreview();
      previewUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
    } catch (err: any) {
      setErrorMessage(err?.message || "Region preview failed.");
    } finally {
      setPreviewLoading(false);
    }
  }, [imageUpload, revokePreview, selectedObjectIds]);

  const processRemoval = useCallback(async () => {
    if (!imageUpload) return;
    if (selectedObjectIds.size === 0) {
      const message = "Please select at least one object to keep.";
      setErrorMessage(message);
      setTechnicalError(message);
      return;
    }

    try {
      setErrorMessage(null);
      setTechnicalError(null);
      const selectedList = Array.from(selectedObjectIds);

      setStep("segmenting");
      await ApiService.segmentObjects(imageUpload.image_id, selectedList);

      setStep("removing_background");
      const result = await ApiService.removeBackground(
        imageUpload.image_id,
        selectedList,
        useBriaRefinement,
        featherRadius
      );

      setRemovalResult(result);
      setStep("completed");
    } catch (err: any) {
      const message = err?.message || "Failed to process background removal.";
      setErrorMessage(message);
      setTechnicalError(message);
      setStep("error");
    }
  }, [imageUpload, selectedObjectIds, useBriaRefinement, featherRadius]);

  const reset = useCallback(() => {
    if (imageUpload) ApiService.cleanupSession(imageUpload.image_id);
    stopMonitoring();
    processingIdRef.current = null;
    seenEventsRef.current.clear();
    revokePreview();
    if (prevBlobUrlRef.current) {
      URL.revokeObjectURL(prevBlobUrlRef.current);
      prevBlobUrlRef.current = null;
    }
    activeSessionIdRef.current = null;

    setStep("idle");
    setImageUpload(null);
    setLocalPreviewUrl(null);
    setDetectedObjects([]);
    setSelectedObjectIds(new Set());
    setHoveredObjectId(null);
    setRemovalResult(null);
    setErrorMessage(null);
    setTechnicalError(null);
    setProcessingLogs([]);
    setDetectionMode("yolo");
    setFallbackActive(false);
    setManualPromptsRequired(false);
    setInteractionMode("select");
    setPromptPoints([]);
    setPromptBox(null);
  }, [imageUpload, revokePreview, stopMonitoring]);

  return {
    step,
    imageUpload,
    localPreviewUrl,
    detectedObjects,
    selectedObjectIds,
    hoveredObjectId,
    setHoveredObjectId,
    useBriaRefinement,
    setUseBriaRefinement,
    featherRadius,
    setFeatherRadius,
    removalResult,
    errorMessage,
    technicalError,
    processingLogs,
    pipelineStages,
    modelStatus,
    detectionMode,
    fallbackActive,
    manualPromptsRequired,
    notification,
    interactionMode,
    setInteractionMode,
    promptPoints,
    promptBox,
    setPromptBox,
    addPromptPoint,
    clearPromptInputs,
    promptLoading,
    runPromptSegmentation,
    mergeSelectedRegions,
    previewUrl,
    previewLoading,
    previewSelectedRegions,
    clearPreview: revokePreview,
    clearLogs,
    handleUpload,
    toggleObjectSelection,
    selectAllObjects,
    deselectAllObjects,
    invertSelection,
    processRemoval,
    reset,
  };
}
