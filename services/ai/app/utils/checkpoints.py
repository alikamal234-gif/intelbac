import hashlib
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Optional


@dataclass(frozen=True)
class CheckpointValidation:
    path: Path
    exists: bool
    readable: bool
    size_bytes: int
    sha256: Optional[str]
    sha256_verified: bool
    reason: Optional[str]

    @property
    def ok(self) -> bool:
        return self.reason is None


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def validate_checkpoint(
    path: Path,
    expected_sha256: Optional[str] = None,
    require_sha256: bool = False,
) -> CheckpointValidation:
    candidate = Path(path)
    if not candidate.is_file():
        return CheckpointValidation(
            path=candidate,
            exists=False,
            readable=False,
            size_bytes=0,
            sha256=None,
            sha256_verified=False,
            reason=f"Checkpoint file is missing at {candidate}",
        )

    readable = os.access(candidate, os.R_OK)
    size_bytes = candidate.stat().st_size
    if not readable:
        return CheckpointValidation(
            path=candidate,
            exists=True,
            readable=False,
            size_bytes=size_bytes,
            sha256=None,
            sha256_verified=False,
            reason=f"Checkpoint file is not readable at {candidate}",
        )
    if size_bytes == 0:
        return CheckpointValidation(
            path=candidate,
            exists=True,
            readable=True,
            size_bytes=0,
            sha256=None,
            sha256_verified=False,
            reason=f"Checkpoint file is empty at {candidate}",
        )

    actual_sha256 = sha256_file(candidate) if expected_sha256 or require_sha256 else None
    sha256_verified = actual_sha256 is not None
    if expected_sha256:
        sha256_verified = bool(actual_sha256 and actual_sha256.lower() == expected_sha256.lower())
        if not sha256_verified:
            return CheckpointValidation(
                path=candidate,
                exists=True,
                readable=True,
                size_bytes=size_bytes,
                sha256=actual_sha256,
                sha256_verified=False,
                reason=(
                    f"Checkpoint SHA-256 mismatch at {candidate}: "
                    f"expected {expected_sha256}, got {actual_sha256}"
                ),
            )
    elif require_sha256:
        return CheckpointValidation(
            path=candidate,
            exists=True,
            readable=True,
            size_bytes=size_bytes,
            sha256=actual_sha256,
            sha256_verified=False,
            reason=(
                f"Checkpoint integrity is unverified at {candidate}: "
                "set the matching SHA-256 environment variable"
            ),
        )

    return CheckpointValidation(
        path=candidate,
        exists=True,
        readable=True,
        size_bytes=size_bytes,
        sha256=actual_sha256,
        sha256_verified=sha256_verified,
        reason=None,
    )


def describe_checkpoint(validation: CheckpointValidation) -> str:
    if validation.reason:
        return validation.reason
    digest = validation.sha256 or "not configured"
    return (
        f"Checkpoint validated at {validation.path} "
        f"({validation.size_bytes} bytes, sha256={digest})"
    )
