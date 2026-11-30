import logging
from typing import Optional, Any
from pathlib import Path
import numpy as np
from PIL import Image
import torch

logger = logging.getLogger(__name__)


class BRIARemover:
    """
    BRIA RMBG 2.0 Alpha Matting and Background Refinement Wrapper.
    
    Responsibilities:
    - Generates high-fidelity foreground alpha mattes (fine edges, hair, fur).
    - Operates strictly under the user's object selection constraints.
    - Never reintroduces unselected objects into the final output.
    """

    def __init__(
        self,
        model_id: str = "briaai/RMBG-2.0",
        checkpoint_path: Optional[str] = None,
        device: str = "cpu",
    ):
        self.model_id = model_id
        self.checkpoint_path = checkpoint_path
        self.device = device
        self.model: Optional[Any] = None
        self._load()

    def _load(self) -> None:
        token = None
        try:
            import os
            from huggingface_hub import HfApi
            from transformers import AutoModelForImageSegmentation
            from app.core.config import settings

            token = os.environ.get("HF_TOKEN") or getattr(settings, "HF_TOKEN", None)
            if not token or not str(token).strip():
                token = None
            else:
                token = str(token).strip()
            revision = os.environ.get("BRIA_MODEL_REVISION") or getattr(settings, "BRIA_MODEL_REVISION", "main")
            local_checkpoint = Path(self.checkpoint_path) if self.checkpoint_path else None
            use_local = bool(
                local_checkpoint
                and (local_checkpoint.is_file() or local_checkpoint.is_dir())
            )

            if use_local:
                logger.info(
                    "Loading BRIA RMBG 2.0 from local checkpoint '%s' on device '%s'...",
                    local_checkpoint,
                    self.device,
                )
                self.model = AutoModelForImageSegmentation.from_pretrained(
                    str(local_checkpoint),
                    trust_remote_code=True,
                    local_files_only=True,
                )
            else:
                if not token:
                    raise RuntimeError(
                        "HF_TOKEN is required to load the gated BRIA RMBG 2.0 model. "
                        "Set it only in the AI service environment."
                    )
                model_info = HfApi(token=token).model_info(self.model_id, revision=revision)
                logger.info(
                    "Hugging Face token accepted for '%s' revision '%s' (gated=%s).",
                    self.model_id,
                    revision,
                    getattr(model_info, "gated", "unknown"),
                )
                logger.info(
                    "Loading BRIA RMBG 2.0 model from '%s' revision '%s' on device '%s'...",
                    self.model_id,
                    revision,
                    self.device,
                )
                self.model = AutoModelForImageSegmentation.from_pretrained(
                    self.model_id,
                    revision=revision,
                    trust_remote_code=True,
                    token=token,
                )
            self.model.to(self.device)
            self.model.eval()
            logger.info("BRIA RMBG 2.0 model loaded and ready.")
        except Exception as e:
            detail = str(e)
            if token:
                detail = detail.replace(token, "[REDACTED]")
            lowered = detail.lower()
            if "gated" in lowered or "401" in detail or "403" in detail:
                logger.warning(
                    "BRIA RMBG 2.0 access was rejected. Accept the model terms at "
                    "https://huggingface.co/briaai/RMBG-2.0 and provide a valid HF_TOKEN "
                    "in the AI service environment only. Detail: %s",
                    detail,
                )
            else:
                logger.error("Error initializing BRIA RMBG 2.0 (%s): %s", type(e).__name__, detail)
            self.model = None

    def is_ready(self) -> bool:
        """Checks if the BRIA RMBG 2.0 model is loaded."""
        return self.model is not None

    def health_check(self) -> bool:
        """Basic readiness check: loaded model is callable in eval mode."""
        return self.is_ready() and callable(self.model)

    def generate_alpha_matte(self, image: Image.Image) -> np.ndarray:
        """
        Generates a continuous foreground alpha matte in [0.0, 1.0].
        
        Args:
            image: PIL Image in RGB mode.
            
        Returns:
            2D float32 numpy array with values between 0.0 and 1.0, matching the original image dimensions.
        """
        if not self.is_ready():
            raise RuntimeError("BRIA RMBG 2.0 model is not loaded.")

        from torchvision import transforms
        orig_w, orig_h = image.size

        # Preprocessing standard for RMBG 2.0 (1024x1024 with ImageNet normalization)
        transform_pipeline = transforms.Compose([
            transforms.Resize((1024, 1024)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])

        input_tensor = transform_pipeline(image.convert("RGB")).unsqueeze(0).to(self.device)

        with torch.no_grad():
            preds = self.model(input_tensor)[-1].sigmoid().cpu()

        pred = preds[0].squeeze()
        pred_pil = transforms.ToPILImage()(pred)
        # Resize alpha back to original image dimensions preserving fine details
        pred_resized = pred_pil.resize((orig_w, orig_h), Image.Resampling.BILINEAR)
        alpha_np = np.array(pred_resized, dtype=np.float32) / 255.0
        return alpha_np
