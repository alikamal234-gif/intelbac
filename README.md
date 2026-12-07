# Smart Background Remover AI

A production-ready, privacy-first AI-powered background removal application built with a **Monorepo Architecture** (Frontend: Next.js / Backend: FastAPI).

The application allows users to upload an image, automatically detect all supported objects, select which objects to keep, and generate a crystal-clear transparent PNG containing only the selected subjects.

---

## 1. Strict Privacy & Zero-Retention Storage Policy

The application strictly complies with **Section 16: Image Privacy and Storage Policy**:

- **Zero Permanent Storage:** User images are **never** permanently saved to disk, object stores, or databases.
- **In-Memory & Ephemeral Sessions:** Images and generated masks are processed in memory and scoped strictly to temporary session buffers.
- **Immediate Cleanup:**
  - When the final transparent PNG is downloaded, temporary session memory and ephemeral files are immediately purged via background tasks.
  - When the user clicks **"Start Over & Clear Memory"**, the browser releases client-side Blob URLs and explicitly signals the backend to purge the session (`DELETE /api/v1/images/sessions/{session_id}`).
  - An automatic TTL cleaner purges inactive sessions after 10 minutes.
- **No Training / No Analytics:** User images are never logged, analyzed for analytics, or used for model training/fine-tuning.

---

## 2. AI Models Architecture

The project strictly integrates the following three specialized models without substitutes:

| Model | Role | Weights / Checkpoint |
| :--- | :--- | :--- |
| **YOLO26x-Seg** | Object Detection & Instance Segmentation | Pretrained weights (`yolov8x-seg.pt` / `yolo26x-seg.pt`) |
| **SAM 2 Large** | Precise Object Segmentation | Official checkpoint (`sam2_hiera_large.pt`) |
| **BRIA RMBG 2.0** | Alpha Matte & Hair/Edge Refinement | Official checkpoint (`briaai/RMBG-2.0`) |

### Pipeline Logic:
1. **Detection:** YOLO26x-Seg detects all objects and generates bounding boxes and candidate polygon masks in memory.
2. **Universal Fallback:** If YOLO26x-Seg finds no supported objects, the official SAM 2 Large Automatic Mask Generator produces candidate regions. Each valid region is labeled `Region N`, marked with a SAM source, and offered for user selection. If no useful region is found, the interface exposes manual point/negative-point/box prompts.
3. **Interactive Selection:** User selects or deselects objects/regions directly on the interactive image canvas or via the sidebar. SAM regions can be merged or previewed before processing.
4. **Refined Segmentation:** SAM 2 Large generates pixel-accurate binary masks for selected objects/regions using cached masks or prompts.
5. **Alpha Matting & Constraint:** BRIA RMBG 2.0 refines fine edges (e.g. hair and fur). The resulting alpha is strictly constrained to the user-selected object masks:
   $$\text{Final Alpha} = \text{BRIA Alpha} \times \text{Selected Object Mask}$$
   This guarantees that unselected objects and background pixels are never reintroduced.
6. **Compositing & Export:** Produces high-resolution transparent RGBA PNGs while preserving original dimensions.

---

## 3. Monorepo Structure

```text
smart-background-remover/
│
├── frontend/                     # Next.js (App Router), TypeScript, Tailwind CSS
│   ├── app/                      # Pages, Layout, and Styling
│   ├── components/               # ImageUploader, Canvas, ObjectSelector, Slider, etc.
│   ├── hooks/                    # useBackgroundRemover custom hook (blob URL management)
│   ├── services/                 # Type-safe API client (ephemeral session API)
│   ├── types/                    # Shared TypeScript interfaces
│   └── package.json
│
├── backend/                      # FastAPI, PyTorch, OpenCV, Pillow, NumPy
│   ├── app/
│   │   ├── api/routes/           # upload, detection, segmentation, background, images
│   │   ├── core/                 # config, model_loader & ephemeral session_manager
│   │   ├── models/               # yolo_detector, sam_segmenter, bria_remover
│   │   ├── schemas/              # Pydantic request/response validation schemas
│   │   ├── services/             # detection, segmentation, background, image_processing
│   │   └── main.py               # FastAPI entrypoint with model lifespan manager
│   ├── weights/                  # Pretrained model checkpoints directory
│   ├── tests/                    # Backend test suite
│   └── requirements.txt
│
├── .env.example                  # Environment configuration template
├── .env                          # Local environment configuration
├── .gitignore                    # Ensures zero disk storage leaks
└── README.md
```

---

## 4. Local Development Setup (Sans Docker)

### Prerequisites
- Python 3.12+
- Node.js 20+ & npm
- (Optional) NVIDIA GPU with CUDA for accelerated inference

### Step 1: Environment Configuration
The `.env` file is already generated and configured for ephemeral in-memory sessions:
```bash
cp .env.example .env
```

### Step 2: Backend Setup (FastAPI)
```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate

# On Linux/macOS:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start the backend server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- **Health Check:** [http://localhost:8000/health](http://localhost:8000/health)
- **Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

> `0.0.0.0` is a server bind address, not a browser address. Opening `http://0.0.0.0:8000/` gives `ERR_ADDRESS_INVALID`; always use `http://localhost:8000/` or `http://127.0.0.1:8000/` instead.

### Step 3: Frontend Setup (Next.js)
In a separate terminal window:
```bash
cd frontend

# Install Node dependencies
npm install

# Run Next.js in development mode
npm run dev
```
Open [http://localhost:3001](http://localhost:3001) in your browser. The frontend calls the backend at `http://localhost:8000/api/v1` (override with `NEXT_PUBLIC_API_URL` before building).

### Accessing from another device (phone on the same LAN)
- Open the frontend at `http://<PC-LAN-IP>:3001` (e.g. `http://172.16.9.205:3001`). The API URL automatically reuses that LAN IP with port `8000`, because `localhost` on the phone points to the phone itself.
- Keep the backend bound to `--host 0.0.0.0` and allow inbound TCP `8000` (and `3001`) in Windows Firewall:
  ```powershell
  New-NetFirewallRule -DisplayName "RemoveBG LAN" -Direction Inbound -Protocol TCP -LocalPort 8000,3001 -Action Allow
  ```

> Do not run `npm run build` while `npm run dev` is running: both use the same `.next` directory and mixing dev/production webpack chunks causes `__webpack_modules__[moduleId] is not a function`. Use `npx tsc --noEmit` for checks during development; if the error appears, stop the dev server, delete `frontend/.next`, then run `npm run dev` again.

### Step 4: Model Checkpoints Setup
Download or place the weights in `backend/weights/`:
- **YOLO26x-Seg:** `yolov8x-seg.pt` (automatically downloaded by Ultralytics on first run if placed here)
- **SAM 2 Large:** `sam2_hiera_large.pt`
- **BRIA RMBG 2.0:** Automatically cached via Hugging Face Hub (`briaai/RMBG-2.0`). This repository is gated: accept its terms and set `HF_TOKEN` in `.env` to enable alpha refinement. Without a token the app still produces correct transparent PNGs from SAM 2 masks.
- **SAM 2 config:** `SAM2_MODEL_CONFIG=configs/sam2/sam2_hiera_l.yaml` matches the official `sam2` package's Hydra config path.
- **CPU performance:** SAM 2 Large takes roughly 10–20s per image on CPU; the interface shows a "Segmenting with SAM 2 Large..." spinner during this step.

---

## 5. Docker Deployment

Model checkpoints are never baked into images. Place them in `backend/weights/` on the host first, then:

```bash
docker compose up --build
```

For NVIDIA GPUs (requires NVIDIA Container Toolkit):

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up --build
```

- Frontend: http://localhost:3001
- Backend health: http://localhost:8000/health

---

## 6. Development Phases

- [x] **Phase 1: Project Initialization & Zero-Retention Ephemeral Architecture**
- [x] **Phase 2: Model Integration & Weight Verification**
- [x] **Phase 3: Object Detection Service**
- [x] **Phase 4: Interactive Object Selection**
- [x] **Phase 5: SAM 2 Precise Segmentation**
- [x] **Phase 6: BRIA Alpha Refinement & Transparency Compositing**
- [x] **Phase 7: Frontend Integration, Live Observability & End-to-End Testing**
- [x] **Phase 8: Universal Object Segmentation Fallback Using SAM 2**
- [ ] **Phase 9: Benchmarking & Optimization**

### Universal segmentation fallback

- Automatic fallback uses `SAM2AutomaticMaskGenerator.generate()` from the official `sam2` package; no substitute model or mocked inference is used.
- Candidate filtering removes tiny, oversized, low-quality, and duplicate masks, then caps the result set for responsive selection.
- Fallback responses expose `mode: "sam2_fallback"`, `fallback_used`, and `manual_prompts_required`; detection labels use `Region N` with sources `sam2_region`, `sam2_prompt`, or `sam2_merged`.
- Manual prompt, merge, and preview endpoints:
  - `POST /api/v1/segmentation/{image_id}/prompt`
  - `POST /api/v1/segmentation/{image_id}/merge`
  - `POST /api/v1/segmentation/{image_id}/preview`
- `backend/tests/test_sam2_fallback_workflow.py` verifies the real fallback, prompt, merge, preview, and transparent PNG workflow with real model weights.

### Live AI observability

- `GET /api/v1/processing/{processing_id}/logs` — structured log history for one image session.
- `GET /api/v1/processing/{processing_id}/events` — SSE stream of `PENDING`, `RUNNING`, `SUCCESS`, `WARNING`, and `ERROR` events.
- `DELETE /api/v1/processing/{processing_id}/logs` — clear the in-memory log history.
- `GET /api/v1/models/status` — actual runtime state, inference counts, and sanitized errors for YOLO26x-Seg, SAM 2 Large, and BRIA RMBG 2.0.

The frontend renders a live pipeline visualizer, model status panel, auto-scrolling technical log console with copy/clear controls, and a collapsible sanitized error section. Logs contain technical metadata only: no image contents, filenames, secrets, or internal paths.
