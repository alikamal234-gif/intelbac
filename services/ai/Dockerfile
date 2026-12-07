FROM python:3.12.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000 \
    DEVICE=cpu \
    HALF_PRECISION=false \
    SAM2_BUILD_CUDA=0 \
    SAM2_BUILD_ALLOW_ERRORS=0

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY services/ai/requirements.txt services/ai/constraints.txt services/ai/install_cpu_deps.sh /app/
RUN bash /app/install_cpu_deps.sh

COPY services/ai/app /app/app

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
