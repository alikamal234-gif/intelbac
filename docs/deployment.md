# Deployment

The application is split into three independently deployable parts:

- `services/gateway`: public FastAPI gateway, safe on Render Free (512 MB).
- `services/ai`: AI worker with YOLO, SAM 2, optional BRIA, ephemeral sessions, and processing logs.

Frontend should only call the gateway. The gateway calls the AI service with `Authorization: Bearer $AI_SERVICE_TOKEN`.

These instructions describe the deployment procedure. Do not claim either deployment is verified until the runtime checks at the end pass on the target machines.

## Local

1. Copy `.env.example` to `.env` and replace `AI_SERVICE_TOKEN` with a long random value.
2. Start the stack:

```powershell
docker compose up --build
```

3. Open `http://localhost:3000`. The frontend uses `http://localhost:8000/api/v1` by default.
4. Verify:

```powershell
curl http://localhost:8000/health
curl http://localhost:8000/api/v1/models/status
```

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

7. Do not mount `backend/weights`, do not install ML dependencies on Render, and do not add `HF_TOKEN` to Render.
8. Confirm the gateway container stays well under 512 MB during upload streaming and SSE streaming.

## Vercel (frontend)

1. Import the repository as a Next.js project.
2. Set `NEXT_PUBLIC_API_URL=https://your-gateway-domain` or `NEXT_PUBLIC_API_URL=https://your-gateway-domain/api/v1`. Both forms work; the frontend normalizes bare gateway URLs to `/api/v1`.
3. Set `NEXT_PUBLIC_REQUEST_TIMEOUT_MS=300000` for slow CPU inference.
4. Verify browser network requests target `/api/v1/images/upload` and `/api/v1/models/status`. The gateway also accepts root aliases for compatibility with older deployments.

## Oracle Cloud Always Free (AI service)

1. Create `VM.Standard.A1.Flex` with `2` OCPUs and `12 GB` memory, Ubuntu 24.04 ARM64, in the home region.
2. Open inbound TCP `443` and SSH only from trusted IPs.
3. Install Docker:

```bash
sudo apt-get update
sudo apt-get install -y docker.io
sudo systemctl enable --now docker
```

4. Clone the repository and prepare weights:

```bash
sudo mkdir -p /opt/intellbac/weights
sudo cp backend/weights/yolov8x-seg.pt /opt/intellbac/weights/
sudo cp backend/weights/sam2_hiera_large.pt /opt/intellbac/weights/
```

5. Copy `services/ai/.env.example` to `/opt/intellbac/ai.env`, set `AI_SERVICE_TOKEN` to the same value used by Render, and keep the file readable only by root (`chmod 600 /opt/intellbac/ai.env`). Set `HF_TOKEN` there for gated BRIA access and keep `BRIA_MODEL_REVISION=6a88d6a65119856a743be87ec1e6bee6f08e1f93`. Do not put `HF_TOKEN` in the Dockerfile, image layers, Render, or the gateway.
6. Build and run:

```bash
sudo docker build -f services/ai/Dockerfile -t intellbac-ai .
sudo docker run -d --name intellbac-ai --restart unless-stopped \
  --env-file /opt/intellbac/ai.env \
  -v /opt/intellbac/weights:/app/weights:ro \
  -p 127.0.0.1:8000:8000 \
  intellbac-ai
```

7. Put TLS in front of the AI service with Caddy or an Oracle Always Free load balancer, and restrict the AI service to gateway traffic where possible. Example Caddy block:

```text
https://your-ai-service-host {
  reverse_proxy 127.0.0.1:8000
}
```

8. Verify CPU-only PyTorch and model status:

```bash
sudo docker exec intellbac-ai python -c "import torch; print(torch.__version__, torch.cuda.is_available())"
curl -H "Authorization: Bearer $AI_SERVICE_TOKEN" https://your-ai-service-host/health
curl -H "Authorization: Bearer $AI_SERVICE_TOKEN" https://your-ai-service-host/api/v1/models/status
```

Expected: `torch.cuda.is_available()` is `False`, YOLO and SAM 2 report ready, and BRIA reports ready at the pinned revision when `HF_TOKEN` is valid. If BRIA fails, `/api/v1/models/status` must report an explicit `error` state and detail.

## Security notes

- The AI service rejects missing or incorrect bearer tokens with `401`.
- The gateway strips incoming `Authorization` and `Cookie` headers before calling the AI service.
- Use HTTPS between the browser and the gateway, and between the gateway and the AI service.
- Do not expose the AI service directly to the browser.
- Keep `HF_TOKEN` and `AI_SERVICE_TOKEN` out of logs and source control.
- `HF_TOKEN` and `BRIA_MODEL_REVISION` belong only in the AI service environment on Oracle.

## Required verification before calling it deployable

- Gateway process starts without `torch`, `ultralytics`, `transformers`, or `sam2` installed.
- Gateway stays healthy in a 512 MB memory-limited container.
- AI container builds on ARM64 with `SAM2_BUILD_CUDA=0`.
- Dependency imports succeed inside the AI container: `ultralytics`, `sam2.build_sam`, `sam2.sam2_image_predictor`, `sam2.automatic_mask_generator`, `kornia.filters`, `transformers`, `timm`, and Hydra config `configs/sam2/sam2_hiera_l.yaml`.
- Full flow through the gateway works: upload, detection/fallback, segmentation, prompt, merge, preview, background removal, result, download, logs, SSE, cleanup.
- Full-pipeline RSS on the 2 OCPU / 12 GB VM stays below available memory.
- Missing or wrong internal token is rejected by the AI service.
- Measure end-to-end latency on 2 OCPUs; if it exceeds `120000` ms, set `NEXT_PUBLIC_REQUEST_TIMEOUT_MS` higher on the frontend.
