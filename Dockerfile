# ============== Stage 1: Frontend Builder ==============
FROM node:20-alpine AS frontend-builder

WORKDIR /build

# Copy package files
COPY package.json tsconfig.json tsconfig.node.json vite.config.ts ./

# Install dependencies (generates package-lock.json)
RUN npm install

# Copy source files
COPY index.html ./
COPY src/ ./src/
COPY public/ ./public/

# Build frontend
RUN npm run build

# ============== Stage 2: Python Runtime ==============
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl && \
    rm -rf /var/lib/apt/lists/*

# Copy Python requirements and install
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy Python application (backend package)
COPY backend/ ./backend/

# Copy built frontend from previous stage
COPY --from=frontend-builder /build/dist ./dist

# Create config directory
RUN mkdir -p /app/config

# Expose port
EXPOSE 8000

# Set environment variables
ENV CONFIG_PATH=/app/config/config.json
ENV PORT=8000
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app

# Health check
HEALTHCHECK --interval=10m --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/api/status || exit 1

# Start application with uvicorn
CMD python -m uvicorn backend.app:asgi_app --host 0.0.0.0 --port ${PORT}
