import logging
import threading
import time
from typing import Any, Optional

from app.core.config import settings
from app.core.processing_logger import (
    ProcessingLogger,
    ProcessingStatus,
    sanitize_detail,
)
from app.utils.checkpoints import describe_checkpoint, validate_checkpoint

logger = logging.getLogger(__name__)

MODEL_LABELS = {
    "yolo": "YOLO26x-Seg",
    "sam2": "SAM 2 Large",
    "bria": "BRIA RMBG 2.0",
}

MODEL_STATES = ("not_loaded", "loading", "ready", "failed", "running")

sam2_lock = threading.Lock()

_STATUS_TO_LOG = {
    "not_loaded": ProcessingStatus.PENDING,
    "loading": ProcessingStatus.RUNNING,
    "ready": ProcessingStatus.SUCCESS,
    "failed": ProcessingStatus.ERROR,
    "running": ProcessingStatus.RUNNING,
}


class ModelRegistry:
    def __init__(self):
        self.yolo_model: Optional[Any] = None
        self.sam2_predictor: Optional[Any] = None
        self.bria_model: Optional[Any] = None
        self.device: str = settings.DEVICE
        self.is_initialized: bool = False
        self.model_status: dict[str, dict[str, Any]] = {
            key: {
                "status": "not_loaded",
                "message": "Model has not been loaded.",
                "inference_count": 0,
                "last_updated": time.time(),
            }
            for key in MODEL_LABELS
        }
        self._startup_logger = ProcessingLogger("startup")
        self._init_lock = threading.Lock()
        self._init_started = False
        self._init_thread: Optional[threading.Thread] = None
        self._timeout_flags: set[str] = set()

    def start_background_initialization(self) -> bool:
        with self._init_lock:
            if self._init_started:
                return False
            self._init_started = True
        thread = threading.Thread(
            target=self.initialize_models,
            name="intellbac-model-loader",
            daemon=True,
        )
        self._init_thread = thread
        thread.start()
        return True

    def initialize_models(self) -> None:
        logger.info("Starting model initialization on device '%s'.", self.device)
        self._timeout_flags.clear()
        for key in MODEL_LABELS:
            self._set_status(key, "loading", f"{MODEL_LABELS[key]} is loading.")

        timers: list[threading.Timer] = []
        timeout = max(0, int(settings.MODEL_INIT_TIMEOUT_SECONDS))
        if timeout:
            for key in MODEL_LABELS:
                timer = threading.Timer(timeout, self._mark_timeout, args=(key,))
                timer.daemon = True
                timer.start()
                timers.append(timer)

        try:
            for key, loader in (
                ("yolo", self._load_yolo),
                ("sam2", self._load_sam2),
                ("bria", self._load_bria),
            ):
                try:
                    loader()
                except Exception as e:
                    logger.exception("%s initialization raised unexpectedly: %s", MODEL_LABELS[key], e)
                    self._set_status(
                        key,
                        "failed",
                        f"{MODEL_LABELS[key]} initialization failed.",
                        e,
                    )
        finally:
            for timer in timers:
                timer.cancel()
            self.is_initialized = True
            logger.info("Model initialization pass complete. Check /ready for readiness.")

    def _mark_timeout(self, key: str) -> None:
        with self._init_lock:
            self._timeout_flags.add(key)
        if self.model_status.get(key, {}).get("status") == "loading":
            self._set_status(
                key,
                "failed",
                f"{MODEL_LABELS[key]} initialization timed out after "
                f"{settings.MODEL_INIT_TIMEOUT_SECONDS}s.",
            )

    def _set_status(
        self,
        key: str,
        status: str,
        message: str,
        error: Optional[Exception] = None,
    ) -> None:
        if status == "ready" and key in self._timeout_flags:
            logger.warning(
                "Ignoring late ready state for %s after initialization timeout.",
                MODEL_LABELS[key],
            )
            return
        self.model_status[key] = {
            "status": status,
            "message": message,
            "inference_count": self.model_status[key].get("inference_count", 0),
            "last_updated": time.time(),
            "detail": sanitize_detail(error) if error is not None else None,
        }
        self._startup_logger.log(
            stage="model_initialization",
            model=MODEL_LABELS[key],
            status=_STATUS_TO_LOG[status],
            message=message,
            detail=error,
        )

    def set_running(self, key: str) -> None:
        entry = self.model_status.setdefault(key, {"inference_count": 0})
        entry["status"] = "running"
        entry["message"] = f"{MODEL_LABELS[key]} is running inference."
        entry["last_updated"] = time.time()

    def set_ready_after_inference(self, key: str) -> None:
        entry = self.model_status.setdefault(key, {"inference_count": 0})
        entry["inference_count"] = int(entry.get("inference_count", 0)) + 1
        entry["status"] = "ready"
        entry["message"] = f"{MODEL_LABELS[key]} inference completed."
        entry["last_updated"] = time.time()

    def set_error(self, key: str, exc: Exception) -> None:
        self._set_status(key, "failed", f"{MODEL_LABELS[key]} inference failed.", exc)

    def health_check(self, key: str) -> bool:
        wrapper = {
            "yolo": self.yolo_model,
            "sam2": self.sam2_predictor,
            "bria": self.bria_model,
        }.get(key)
        if wrapper is None or not wrapper.is_ready():
            return False
        check = getattr(wrapper, "health_check", None)
        return bool(check()) if callable(check) else True

    def required_models(self) -> list[str]:
        return [key for key in settings.required_model_keys if key in MODEL_LABELS]

    def get_model_status(self) -> dict[str, Any]:
        return {
            key: {
                "status": entry["status"],
                "message": entry["message"],
                "initialized": self.health_check(key),
                "inference_count": entry.get("inference_count", 0),
                "last_error": sanitize_detail(entry.get("detail")),
                "detail": sanitize_detail(entry.get("detail")),
            }
            for key, entry in self.model_status.items()
        }

    def get_status(self) -> dict[str, Any]:
        required = self.required_models()
        statuses = {key: self.model_status.get(key, {}).get("status") for key in required}
        ready = all(self.health_check(key) for key in required)
        if ready:
            overall = "ready"
        elif any(status == "failed" for status in statuses.values()):
            overall = "failed"
        elif any(status == "loading" for status in statuses.values()):
            overall = "loading"
        elif all(status == "not_loaded" for status in statuses.values()):
            overall = "not_loaded"
        else:
            overall = "failed"
        return {
            "status": overall,
            "device": self.device,
            "required_models": required,
            "ready": ready,
            "yolo_loaded": self.health_check("yolo"),
            "sam2_loaded": self.health_check("sam2"),
            "bria_loaded": self.health_check("bria"),
            "is_initialized": self.is_initialized,
            "models": self.get_model_status(),
        }

    def wait_until_ready(self, timeout: float = 60.0) -> bool:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            if all(self.health_check(key) for key in self.required_models()):
                return True
            time.sleep(0.1)
        return False

    def _load_yolo(self) -> None:
        key = "yolo"
        try:
            self._set_status(key, "loading", "Initializing YOLO26x-Seg.")
            validation = validate_checkpoint(
                settings.yolo_checkpoint_file,
                settings.YOLO_WEIGHTS_SHA256,
                settings.REQUIRE_WEIGHT_SHA256,
            )
            if not validation.ok:
                raise FileNotFoundError(describe_checkpoint(validation))
            logger.info("YOLO checkpoint: %s", describe_checkpoint(validation))
            from app.models.yolo_detector import YOLO26Detector

            self.yolo_model = YOLO26Detector(
                weights_path=str(validation.path),
                device=self.device,
                confidence_threshold=settings.YOLO_CONFIDENCE_THRESHOLD,
                iou_threshold=settings.YOLO_IOU_THRESHOLD,
            )
            if self.health_check(key):
                if settings.RUN_MODEL_SMOKE_TESTS:
                    self._smoke_test_yolo()
                self._set_status(key, "ready", "YOLO26x-Seg is ready.")
            else:
                raise RuntimeError("YOLO26x-Seg health check failed.")
        except Exception as e:
            logger.exception("YOLO26x-Seg initialization failed: %s", e)
            self.yolo_model = None
            self._set_status(key, "failed", "YOLO26x-Seg initialization failed.", e)

    def _load_sam2(self) -> None:
        key = "sam2"
        try:
            self._set_status(key, "loading", "Initializing SAM 2 Large.")
            validation = validate_checkpoint(
                settings.sam2_checkpoint_file,
                settings.SAM2_CHECKPOINT_SHA256,
                settings.REQUIRE_WEIGHT_SHA256,
            )
            if not validation.ok:
                raise FileNotFoundError(describe_checkpoint(validation))
            logger.info("SAM 2 checkpoint: %s", describe_checkpoint(validation))
            from app.models.sam_segmenter import SAM2Segmenter, validate_sam2_config

            config_path = validate_sam2_config(settings.SAM2_MODEL_CONFIG)
            logger.info("SAM 2 config: %s", config_path)
            self.sam2_predictor = SAM2Segmenter(
                config_file=settings.SAM2_MODEL_CONFIG,
                checkpoint_path=str(validation.path),
                device=self.device,
            )
            if self.health_check(key):
                if settings.RUN_MODEL_SMOKE_TESTS:
                    self._smoke_test_sam2()
                self._set_status(key, "ready", "SAM 2 Large is ready.")
            else:
                raise RuntimeError("SAM 2 Large health check failed.")
        except Exception as e:
            logger.exception("SAM 2 Large initialization failed: %s", e)
            self.sam2_predictor = None
            self._set_status(key, "failed", "SAM 2 Large initialization failed.", e)

    def _load_bria(self) -> None:
        key = "bria"
        try:
            if not settings.BRIA_LICENSE_ACCEPTED:
                raise RuntimeError(
                    "BRIA RMBG 2.0 was skipped: set BRIA_LICENSE_ACCEPTED=true only if "
                    "the deployment complies with the non-commercial license or a "
                    "commercial agreement exists."
                )
            self._set_status(key, "loading", "Initializing BRIA RMBG 2.0.")
            from app.models.bria_remover import BRIARemover

            self.bria_model = BRIARemover(
                model_id=settings.BRIA_MODEL_ID,
                checkpoint_path=str(settings.bria_checkpoint_file),
                device=self.device,
            )
            if not self.health_check(key):
                raise RuntimeError("BRIA RMBG 2.0 health check failed.")
            if settings.RUN_MODEL_SMOKE_TESTS:
                self._smoke_test_bria()
            self._set_status(key, "ready", "BRIA RMBG 2.0 is ready.")
        except Exception as e:
            logger.exception("BRIA RMBG 2.0 initialization failed: %s", e)
            self.bria_model = None
            self._set_status(
                key,
                "failed",
                "BRIA RMBG 2.0 unavailable; alpha refinement will be skipped.",
                e,
            )

    def _smoke_test_yolo(self) -> None:
        import numpy as np

        image = np.full((64, 64, 3), 128, dtype=np.uint8)
        if not isinstance(self.yolo_model.detect(image), list):
            raise RuntimeError("YOLO26x-Seg smoke inference returned an invalid result.")

    def _smoke_test_sam2(self) -> None:
        import numpy as np

        image = np.full((64, 64, 3), 128, dtype=np.uint8)
        self.sam2_predictor.set_image(image)
        mask, _ = self.sam2_predictor.predict_box([10, 10, 50, 50])
        if mask.ndim != 2:
            raise RuntimeError("SAM 2 Large smoke inference returned an invalid mask.")

    def _smoke_test_bria(self) -> None:
        from PIL import Image

        image = Image.new("RGB", (16, 16), (128, 128, 128))
        alpha = self.bria_model.generate_alpha_matte(image)
        if alpha.shape[:2] != (16, 16):
            raise RuntimeError("BRIA RMBG 2.0 smoke inference returned an invalid alpha matte.")


model_registry = ModelRegistry()
