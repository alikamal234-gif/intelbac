# Deployment

The application has three independently deployable parts:

- `frontend`: Next.js, deploy on Vercel.
- `services/gateway`: lightweight FastAPI gateway, safe on Render Free (512 MB).
- `services/ai`: FastAPI AI worker with YOLO, SAM 2, optional BRIA, ephemeral sessions, and processing logs.

Frontend calls only the gateway. The gateway calls the AI service with `Authorization: Bearer $AI_SERVICE_TOKEN`. The AI service never exposes `HF_TOKEN` to the gateway or frontend.

Do not claim a deployment is verified until the runtime checks at the end pass on the target machines.

## Local

1. Copy `.env.example` to `.env` and replace `AI_SERVICE_TOKEN` with a long random value.
2. Provide checkpoints in `backend/weights/` or set `WEIGHTS_DIR` to a directory containing them.
3. Start the stack:

```powershell
docker compose up --build
```

4. Verify:

```powershell
curl http://localhost:8000/health
curl -H "Authorization: Bearer $env:AI_SERVICE_TOKEN" http://localhost:8000/api/v1/models/status
```

`/health` responds immediately. `/ready` returns `503` while required models are `not_loaded`, `loading`, or `failed`.

## Render Free (gateway only)

1. Create a new Render Web Service from this repository.
2. Runtime: Docker.
3. Dockerfile path: `services/gateway/Dockerfile`.
4. Plan: Free.
5. Health check path: `/health`.
6. Set environment variables in Render:

```text
ENVIRONMENT=production
LOG_LEVEL=INFO
ALLOWED_ORIGINS=https://your-frontend-domain
AI_SERVICE_URL=https://your-ai-service-host
AI_SERVICE_TOKEN=<same value used by the AI service>
AI_REQUEST_TIMEOUT_SECONDS=300
AI_HEALTH_TIMEOUT_SECONDS=3
MAX_IMAGE_SIZE_MB=25
ALLOWED_EXTENSIONS=jpg,jpeg,png,webp
```

7. Do not mount `backend/weights`, do not install ML dependencies on Render gateway, and do not add `HF_TOKEN` to the gateway.
8. Confirm the gateway container stays well under 512 MB during upload streaming and SSE streaming.

## Vercel (frontend)

1. Import the repository as a Next.js project.
2. Set `NEXT_PUBLIC_API_URL=https://your-gateway-domain` or `NEXT_PUBLIC_API_URL=https://your-gateway-domain/api/v1`. Both forms work; the frontend normalizes bare gateway URLs to `/api/v1`.
3. Set `NEXT_PUBLIC_REQUEST_TIMEOUT_MS=300000` for slow CPU inference.
4. Verify browser network requests target `/api/v1/images/upload` and `/api/v1/models/status`.

## Render AI service

Render can start the AI HTTP server after these changes, but Render is **not recommended** for the full CPU workload.

Estimated requirements:

- Disk: 3–5 GB for checkpoints, Hugging Face cache, Python packages, and build layers.
- RAM: 6–10 GB peak when YOLO, SAM 2, and BRIA are resident.
- Build: 10–20 minutes for CPU PyTorch plus AI dependencies.
- Startup: HTTP bind in seconds; model loading typically 60–600 seconds depending on disk speed.
- Inference: CPU-only detection/segmentation/refinement can take tens of seconds per stage.
- Free tier: 512 MB is insufficient. Use a paid Render plan with at least 12 GB RAM and a persistent disk, or move the AI worker to a dedicated VM.

Use one of these two configurations. Do not mix them.

### Render Docker AI service (recommended if AI must stay on Render)

- Root Directory: repository root (`.`)
- Runtime: Docker
- Dockerfile path: `services/ai/Dockerfile`
- Build command: leave empty
- Start command: leave empty, or set explicitly:

```bash
uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
```

- Health check path: `/health`
- Readiness path for manual checks: `/ready`
- Attach a persistent disk at `/opt/render/weights` and set `WEIGHTS_DIR=/opt/render/weights`.

The Dockerfile pins Python `3.12.11`, installs CPU-only PyTorch from the official PyTorch CPU index, and does not bake model weights into the image.

### Render native Python AI service

- Root Directory: `services/ai`
- Runtime: Python, version `3.12.11` from `services/ai/.python-version`
- Build command:

```bash
bash install_cpu_deps.sh
```

- Start command:

```bash
uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
```

- Health check path: `/health`
- Set `PYTHON_VERSION=3.12.11` in the service environment as an additional guard.

`install_cpu_deps.sh` installs `torch==2.15.0` and `torchvision==0.29.2` from `https://download.pytorch.org/whl/cpu` before installing the remaining requirements. This prevents default Linux CUDA wheels and `nvidia-*`/`triton` packages.

### Required AI environment variables

```text
PORT=10000
ENVIRONMENT=production
LOG_LEVEL=INFO
DEVICE=cpu
HALF_PRECISION=false
AI_SERVICE_TOKEN=<same value used by the gateway>
WEIGHTS_DIR=/opt/render/weights
MODEL_INIT_BACKGROUND=true
MODEL_INIT_TIMEOUT_SECONDS=900
REQUIRED_MODELS=yolo,sam2
RUN_MODEL_SMOKE_TESTS=false
YOLO_MODEL_NAME=yolov8x-seg.pt
YOLO_WEIGHTS_SHA256=<sha256 of yolov8x-seg.pt>
SAM2_MODEL_CONFIG=configs/sam2/sam2_hiera_l.yaml
SAM2_CHECKPOINT_PATH=weights/sam2_hiera_large.pt
SAM2_CHECKPOINT_SHA256=<sha256 of sam2_hiera_large.pt>
REQUIRE_WEIGHT_SHA256=true
BRIA_MODEL_ID=briaai/RMBG-2.0
BRIA_MODEL_REVISION=6a88d6a65119856a743be87ec1e6bee6f08e1f93
BRIA_CHECKPOINT_PATH=weights/rmbg-2.0
BRIA_LICENSE_ACCEPTED=false
HF_TOKEN=<AI service only>
```

Set `BRIA_LICENSE_ACCEPTED=true` only when deployment complies with BRIA RMBG 2.0 non-commercial terms or a separate commercial agreement exists.

## Model weights

Expected files:

| Model | Expected path | Source |
| --- | --- | --- |
| YOLOv8x-Seg | `${WEIGHTS_DIR}/yolov8x-seg.pt` | Official Ultralytics asset or private object storage |
| SAM 2 Large | `${WEIGHTS_DIR}/sam2_hiera_large.pt` | Official Meta checkpoint or private object storage |
| BRIA RMBG 2.0 | `${WEIGHTS_DIR}/rmbg-2.0` or HF cache | `briaai/RMBG-2.0` through `HF_TOKEN` |

Do not commit large checkpoints to Git. Do not download weights during application startup. Provision them in a separate deployment/init step.

Verify existing weights:

```bash
python services/ai/app/utils/download_weights.py --weights-dir /opt/render/weights --verify-only --require-sha256
```

Provision weights explicitly:

```bash
python services/ai/app/utils/download_weights.py \
  --weights-dir /opt/render/weights \
  --download-yolo \
  --download-sam2 \
  --require-sha256
```

The script uses the official URLs already present in the repository and never logs tokens. For private object storage, set `YOLO_WEIGHTS_URL`, `SAM2_CHECKPOINT_URL`, and their optional bearer tokens `YOLO_WEIGHTS_TOKEN` / `SAM2_CHECKPOINT_TOKEN`. Calculate SHA-256 values once and pin them in `YOLO_WEIGHTS_SHA256` and `SAM2_CHECKPOINT_SHA256`.

Weight strategy comparison:

- Private Hugging Face repository or object storage: preferred for cloud deployments, versioned, access-controlled, requires credentials and checksum verification.
- Persistent disk: acceptable on paid Render plans; mount at `/opt/render/weights` and reuse across restarts.
- Docker image inclusion: avoid for these checkpoints because it increases image size, build time, and registry cost.
- Startup download: not used; it creates slow and unreliable startup behavior.

## Oracle Cloud Always Free (recommended AI host)

1. Create `VM.Standard.A1.Flex` with `2` OCPUs and `12 GB` memory, Ubuntu 24.04 ARM64.
2. Open inbound TLS and SSH only from trusted IPs.
3. Install Docker and place weights under `/opt/intellbac/weights`.
4. Copy `services/ai/.env.example` to `/opt/intellbac/ai.env`, set `AI_SERVICE_TOKEN`, `WEIGHTS_DIR=/opt/intellbac/weights`, SHA-256 values, and `HF_TOKEN` if BRIA is required. Keep the file readable only by root.
5. Build and run:

```bash
sudo docker build -f services/ai/Dockerfile -t intellbac-ai .
sudo docker run -d --name intellbac-ai --restart unless-stopped \
  --env-file /opt/intellbac/ai.env \
  -v /opt/intellbac/weights:/app/weights:ro \
  -p 127.0.0.1:8000:8000 \
  intellbac-ai
```

6. Put TLS in front of the AI service and restrict traffic to the gateway where possible.

## Security notes

- The AI service rejects missing or incorrect bearer tokens with `401`.
- `/ready` also requires the internal token.
- The gateway strips incoming `Authorization` and `Cookie` headers before calling the AI service.
- Use HTTPS between browser/gateway and gateway/AI.
- Do not expose the AI service directly to the browser.
- Keep `HF_TOKEN` and `AI_SERVICE_TOKEN` out of logs, images, source control, gateway, and frontend.
- BRIA RMBG 2.0 has non-commercial license restrictions; comply or obtain a commercial agreement.

## Required verification before calling it deployable

- `python -c "import sys, torch; print(sys.version); print(torch.__version__, torch.cuda.is_available())"` reports Python 3.12 and a `+cpu` torch build with `cuda=False`.
- Gateway process starts without `torch`, `ultralytics`, `transformers`, `sam2`, or `kornia` installed.
- AI `/health` responds while models are still loading.
- AI `/ready` returns `503` while loading and `200` only when required models are ready.
- Gateway `/health` never reports `healthy` while AI `/ready` is non-200.
- Checkpoint files exist, are readable, and SHA-256 values match when configured.
- Full flow through the gateway works: upload, detection/fallback, segmentation, prompt, merge, preview, background removal, result, download, logs, SSE, cleanup.
- Missing or wrong internal token is rejected by the AI service.
- Measure end-to-end latency on the target CPU plan and set `NEXT_PUBLIC_REQUEST_TIMEOUT_MS` accordingly.
