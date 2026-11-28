# SKILL.md — Smart Background Remover AI

## 1. Project Identity

**Project Name:** Smart Background Remover AI

**Description:**

An AI-powered image editing application that allows users to upload an image, detect objects, select the objects they want to keep, and automatically remove everything else, including the original background.

The final output must be a high-quality PNG image with a transparent background.

The project must use a Monorepo architecture.

---

## 2. Core Technologies

### Frontend
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React

### Backend
- Python 3.12+
- FastAPI
- Pydantic
- PyTorch
- OpenCV
- Pillow
- NumPy

### Infrastructure
- Docker
- Docker Compose
- Git

---

## 3. AI Models — STRICT REQUIREMENT

The project must use ONLY the following three AI models.

Do not introduce additional AI models.

### Model 1: YOLO26x-Seg

**Purpose:** Object Detection and Instance Segmentation.

Responsibilities:
- Detect objects in uploaded images.
- Identify object classes.
- Generate bounding boxes.
- Generate individual instance segmentation masks.
- Return confidence scores.
- Assign unique IDs to detected objects.

Requirements:
- Use official pretrained weights.
- Use the largest appropriate YOLO26 segmentation variant.
- Never train from scratch.
- Load the model once during backend startup.
- Support GPU inference when available.

### Model 2: SAM 2 Large

**Purpose:** Precise Object Segmentation.

Responsibilities:
- Receive bounding boxes from YOLO26x-Seg.
- Generate precise pixel-level segmentation masks.
- Refine object boundaries.
- Handle complex shapes and overlapping objects.
- Support individual object segmentation.

Requirements:
- Use the official SAM 2 Large pretrained checkpoint.
- Do not train from scratch.
- Use YOLO detection results as segmentation prompts.
- Load model weights once during application startup.

### Model 3: BRIA RMBG 2.0

**Purpose:** Background Removal and Alpha Refinement.

Responsibilities:
- Generate foreground alpha mattes.
- Improve fine object boundaries.
- Preserve details such as hair, fur, and complex edges.
- Help improve foreground/background separation.

Requirements:
- Use official pretrained weights.
- Do not train from scratch.
- Integrate as an optional refinement stage.
- Respect the selected objects mask.
- Never reintroduce unselected objects into the final result.
- Respect the model license and commercial usage restrictions.

**Important:** BRIA is not responsible for deciding which objects the user wants to keep. User selection is authoritative.

---

## 4. AI Processing Pipeline

The application must follow this workflow:

1. User uploads an image.
2. YOLO26x-Seg detects objects and generates instance masks.
3. Backend returns detected objects to the frontend.
4. User selects objects to preserve.
5. Selected object IDs are sent to the backend.
6. SAM 2 Large generates or refines masks for selected objects.
7. Selected masks are combined into a single foreground mask.
8. BRIA RMBG 2.0 optionally refines alpha boundaries.
9. The refined alpha matte is constrained by the selected-object mask.
10. Backend generates a transparent PNG.
11. Frontend displays the result.
12. User downloads the final image.

### Important Processing Rules

- Preserve original image dimensions.
- Keep consistent coordinates between frontend and backend.
- Never include unselected objects.
- Never restore the original background.
- Preserve image quality.
- Generate valid RGBA PNG files.
- Ensure all pixels outside the selected foreground are transparent.

---

## 5. Monorepo Architecture

Use the following structure:

```text
smart-background-remover/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── types/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── models/
│   │   ├── services/
│   │   ├── schemas/
│   │   └── utils/
│   ├── weights/
│   ├── tests/
│   └── requirements.txt
│
├── storage/
│   ├── uploads/
│   ├── masks/
│   └── processed/
│
├── docker/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
└── SKILL.md
```

Keep the frontend and backend independent.

Do not mix Python backend logic with Next.js frontend logic.

---

## 6. Backend Architecture

Follow a clean and modular architecture.

### API Routes

Implement:

- `POST /api/v1/images/upload`
- `POST /api/v1/detection/{image_id}`
- `POST /api/v1/segmentation/{image_id}`
- `POST /api/v1/background/remove/{image_id}`
- `GET /api/v1/images/{image_id}/result`
- `GET /api/v1/images/{image_id}/download`

### Model Layer

Keep each model in its own module:

- `yolo_detector.py`
- `sam_segmenter.py`
- `bria_remover.py`

### Service Layer

Implement separate services:

- `detection_service.py`
- `segmentation_service.py`
- `background_service.py`
- `image_processing.py`

### Backend Rules

- Load models only once.
- Use dependency injection where appropriate.
- Separate inference logic from business logic.
- Validate all inputs.
- Implement proper exception handling.
- Add structured logging.
- Support GPU and CPU fallback where supported.
- Never reload model checkpoints for every request.
- Avoid blocking the event loop with heavy synchronous inference.
- Use background processing or thread/process execution when appropriate.

---

## 7. Frontend Architecture

Use Next.js App Router with TypeScript.

### Main Components

- `ImageUploader`
- `ImageCanvas`
- `DetectionOverlay`
- `ObjectSelector`
- `ObjectCard`
- `ProcessingPanel`
- `BeforeAfterSlider`
- `ImagePreview`
- `DownloadButton`

### Main User Experience

The user must be able to:

1. Upload an image.
2. Preview the original image.
3. View detected objects.
4. Select multiple objects.
5. Select objects directly from the image.
6. Deselect objects.
7. Preview the selected objects.
8. Start background removal.
9. Compare original and processed images.
10. Download the final transparent PNG.

### UI State

Use clear states:

- idle
- uploading
- detecting
- selecting
- segmenting
- removing_background
- completed
- error

Keep frontend API calls inside a dedicated service layer.

Use TypeScript interfaces for all API responses.

---

## 8. UI / UX Design System

The design must be clean, classic, professional, and minimal.

### Colors

- Main background: `#FFFFFF`
- Primary green: `#10B981`
- Secondary green: `#059669`
- Text: `#111827`
- Secondary text: `#6B7280`
- Border: `#E5E7EB`
- Surface: `#FFFFFF`

### Design Rules

- White background throughout the application.
- Green as the main accent color.
- Classic professional interface.
- Clean typography.
- Subtle borders and shadows.
- Moderate rounded corners.
- Minimal animations.
- No excessive gradients.
- No dark interface.
- Avoid unnecessary decorative elements.

### Main Layout

Header:
- Application logo.
- Application name.
- Simple navigation.

Main Workspace:
- Image upload section.
- Original image preview.
- Detection overlay.
- Object selection sidebar.
- Processing controls.
- Before/after comparison.
- Transparent PNG preview.
- Download button.

The interface should look like a professional image editing tool.

---

## 9. Image Processing Rules

Image processing must be handled carefully.

- Support RGB and RGBA images.
- Handle EXIF orientation.
- Preserve original dimensions.
- Handle different image formats.
- Keep masks aligned with the original image.
- Use proper alpha compositing.
- Avoid unnecessary image compression.
- Generate transparent PNG output.
- Handle empty or invalid masks.
- Handle overlapping objects.
- Handle objects touching image boundaries.

### Mask Logic

Only selected object masks must contribute to the final foreground.

Conceptually:

```python
final_mask = union(selected_object_masks)
```

When using BRIA alpha refinement:

```python
final_alpha = bria_alpha * selected_object_mask
```

This is a conceptual operation; ensure both masks are correctly normalized and spatially aligned.

The final RGBA image must preserve the original image RGB values wherever appropriate and use the final alpha channel for transparency.

---

## 10. Performance and Resource Management

- Initialize models once at application startup.
- Use inference mode.
- Use GPU acceleration where available.
- Avoid unnecessary model loading.
- Avoid duplicate image processing.
- Release GPU memory appropriately.
- Implement image size validation.
- Handle concurrent requests safely.
- Keep processing modular.

Do not assume all three models can fit simultaneously on every GPU.

Document the hardware requirements and provide a controlled model initialization strategy.

---

## 11. Docker Configuration

Provide:

- Frontend Dockerfile.
- Backend Dockerfile.
- Docker Compose configuration.

Requirements:

- Separate frontend and backend containers.
- Persistent storage volumes.
- Environment-based configuration.
- GPU support when the host supports NVIDIA Container Toolkit.
- Do not package large model checkpoints inside Docker images.
- Provide a setup process for obtaining model weights.

---

## 12. Security and Reliability

- Validate image MIME types and actual file contents.
- Limit upload sizes and image dimensions.
- Generate unique image IDs.
- Never trust user-provided file paths.
- Prevent path traversal.
- Use safe temporary file handling.
- Configure CORS explicitly.
- Avoid exposing internal storage paths.
- Clean up temporary files.
- Never expose model checkpoints through public endpoints.

---

## 13. Development Workflow

Development must be incremental.

Implement one phase at a time.

### Phase 1 — Project Initialization
- Create monorepo.
- Initialize Next.js.
- Initialize FastAPI.
- Configure environment variables.
- Configure Docker.
- Create initial folder structure.

### Phase 2 — Model Integration
- Integrate YOLO26x-Seg.
- Integrate SAM 2 Large.
- Integrate BRIA RMBG 2.0.
- Verify model loading and inference independently.

### Phase 3 — Detection
- Implement image upload.
- Implement YOLO detection.
- Return bounding boxes and instance masks.
- Display detection results.

### Phase 4 — Object Selection
- Implement interactive selection.
- Implement object selection state.
- Send selected object IDs to backend.

### Phase 5 — Precise Segmentation
- Integrate SAM 2.
- Generate refined masks.
- Verify mask alignment.

### Phase 6 — Background Removal
- Integrate BRIA.
- Implement alpha refinement.
- Combine selected masks.
- Generate transparent PNG.

### Phase 7 — Frontend Integration
- Implement the complete editing interface.
- Connect all API endpoints.
- Add preview and export functionality.

### Phase 8 — Testing and Optimization
- Test different image types.
- Test multiple objects.
- Test overlapping objects.
- Test complex boundaries.
- Test GPU and CPU execution.
- Optimize inference performance.

---

## 14. AI Agent Development Rules

The coding agent must follow these rules:

1. Always inspect the existing project structure before modifying files.
2. Never overwrite working code without understanding it.
3. Never generate the entire project in one response.
4. Implement one phase at a time.
5. Explain every important file and function.
6. Explain the purpose of important code blocks.
7. Provide exact commands to run and test each phase.
8. Verify dependencies and official model APIs before implementing integrations.
9. Never invent checkpoint filenames or model-loading APIs.
10. Use official model documentation and repositories.
11. Never replace the specified AI models with alternative models.
12. Never use mock AI inference in the actual implementation.
13. Use real pretrained checkpoints.
14. Keep the architecture modular and maintainable.
15. Update README.md when project configuration changes.
16. Do not proceed to the next phase without confirmation.

---

## 15. Final Product Requirements

The final application must provide:

- Automatic object detection.
- Individual object selection.
- Precise instance segmentation.
- Background removal.
- Transparent PNG export.
- High-quality object boundaries.
- Responsive interface.
- Stable backend inference.
- Maintainable monorepo architecture.

**Final objective:** Build a professional AI-powered tool that allows users to preserve any detected objects they select and remove everything else from the image, producing a clean transparent PNG.

Start with Phase 1 only. Explain the architecture and create the initial project structure. Wait for confirmation before proceeding.