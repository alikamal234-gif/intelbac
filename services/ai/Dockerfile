FROM python:3.12-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    DEVICE=cpu \
    HALF_PRECISION=false \
    SAM2_BUILD_CUDA=0 \
    SAM2_BUILD_ALLOW_ERRORS=0

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY services/ai/requirements.txt /app/requirements.txt
RUN pip install --upgrade pip setuptools wheel \
    && pip install torch==2.15.0 torchvision==0.29.2 --index-url https://download.pytorch.org/whl/cpu \
    && pip install --no-deps ultralytics==8.4.192 sam2==1.1.0 \
    && pip install -r /app/requirements.txt

COPY services/ai/app /app/app
COPY backend/weights /app/weights

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
