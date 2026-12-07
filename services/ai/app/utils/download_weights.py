import argparse
import hashlib
import logging
import os
import sys
import urllib.request
from pathlib import Path
from typing import Optional

logging.basicConfig(level=logging.INFO, format="%(asctime)s - [%(levelname)s] - %(message)s")
logger = logging.getLogger("weight_provisioner")

CHECKPOINTS = {
    "yolov8x-seg.pt": "https://github.com/ultralytics/assets/releases/download/v8.3.0/yolov8x-seg.pt",
    "sam2_hiera_large.pt": "https://dl.fbaipublicfiles.com/segment_anything_2/072824/sam2_hiera_large.pt",
}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_existing(path: Path, expected: Optional[str], require_sha256: bool) -> bool:
    if not path.is_file():
        logger.error("Missing checkpoint: %s", path)
        return False
    size = path.stat().st_size
    if size == 0:
        logger.error("Empty checkpoint: %s", path)
        return False
    actual = sha256_file(path)
    logger.info("Verified %s (%d bytes, sha256=%s)", path, size, actual)
    if expected and actual.lower() != expected.lower():
        logger.error("SHA-256 mismatch for %s: expected %s, got %s", path, expected, actual)
        return False
    if require_sha256 and not expected:
        logger.error("Refusing unverified checkpoint %s; set the SHA-256 environment variable", path)
        return False
    return True


def download(url: str, destination: Path, token: Optional[str]) -> None:
    headers = {"User-Agent": "intellbac-weight-provisioner"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = urllib.request.Request(url, headers=headers)
    temp = destination.with_suffix(destination.suffix + ".part")
    logger.info("Downloading checkpoint to %s", temp)
    with urllib.request.urlopen(request, timeout=60) as response, temp.open("wb") as output:
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            output.write(chunk)
    temp.replace(destination)
    logger.info("Downloaded %s", destination)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--weights-dir", default=os.environ.get("WEIGHTS_DIR", "weights"))
    parser.add_argument("--download-yolo", action="store_true")
    parser.add_argument("--download-sam2", action="store_true")
    parser.add_argument("--verify-only", action="store_true")
    parser.add_argument("--require-sha256", action="store_true")
    args = parser.parse_args()

    weights_dir = Path(args.weights_dir)
    weights_dir.mkdir(parents=True, exist_ok=True)

    specs = [
        (
            "yolov8x-seg.pt",
            os.environ.get("YOLO_WEIGHTS_URL", CHECKPOINTS["yolov8x-seg.pt"]),
            os.environ.get("YOLO_WEIGHTS_SHA256"),
            os.environ.get("YOLO_WEIGHTS_TOKEN"),
            args.download_yolo,
        ),
        (
            "sam2_hiera_large.pt",
            os.environ.get("SAM2_CHECKPOINT_URL", CHECKPOINTS["sam2_hiera_large.pt"]),
            os.environ.get("SAM2_CHECKPOINT_SHA256"),
            os.environ.get("SAM2_CHECKPOINT_TOKEN"),
            args.download_sam2,
        ),
    ]

    ok = True
    for name, url, expected, token, should_download in specs:
        destination = weights_dir / name
        if destination.exists():
            ok = verify_existing(destination, expected, args.require_sha256) and ok
            continue
        if args.verify_only:
            logger.error("Missing checkpoint: %s", destination)
            ok = False
            continue
        if not should_download:
            logger.error(
                "Checkpoint %s is absent. Re-run with --download-%s to fetch it from %s.",
                destination,
                "yolo" if name.startswith("yolo") else "sam2",
                url.split("?", 1)[0],
            )
            ok = False
            continue
        download(url, destination, token)
        ok = verify_existing(destination, expected, args.require_sha256) and ok
        if not ok:
            destination.unlink(missing_ok=True)

    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
