import os
import sys
from pathlib import Path

os.environ.setdefault("AI_SERVICE_TOKEN", "test-token")
os.environ.setdefault("MODEL_INIT_BACKGROUND", "false")
os.environ.setdefault("BRIA_LICENSE_ACCEPTED", "false")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
