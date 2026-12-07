import subprocess
import sys

import torch
import ultralytics


def test_required_runtime_dependencies_import():
    assert torch.__version__
    assert ultralytics.__version__

    from ultralytics import YOLO
    import sam2.automatic_mask_generator
    import sam2.build_sam
    import sam2.sam2_image_predictor
    import kornia.filters
    import transformers
    import timm

    assert YOLO
    assert sam2.build_sam
    assert sam2.sam2_image_predictor
    assert sam2.automatic_mask_generator
    assert kornia.filters.laplacian
    assert transformers
    assert timm


def test_sam2_hydra_config_is_composable():
    script = """
from hydra import compose, initialize_config_module
with initialize_config_module('sam2', version_base='1.2'):
    config = compose(config_name='configs/sam2/sam2_hiera_l')
print(config.model._target_)
"""
    result = subprocess.run(
        [sys.executable, "-c", script],
        capture_output=True,
        text=True,
        check=True,
    )
    assert "SAM2Base" in result.stdout
