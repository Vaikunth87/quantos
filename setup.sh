#!/bin/bash
# QuantOS — first-time setup on a new machine
# Run this once after plugging in G BLUE: bash setup.sh

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
IMAGES_DIR="$SCRIPT_DIR/docker-images"

echo "=== QuantOS Setup ==="

# 1. Check Colima
if ! command -v colima &>/dev/null; then
  echo "Installing Colima..."
  brew install colima docker docker-compose
fi

# 2. Start Colima if not running
if ! colima status 2>/dev/null | grep -q "running"; then
  echo "Starting Colima..."
  colima start --cpu 4 --memory 8 --disk 60
fi

export DOCKER_HOST=unix://$HOME/.colima/default/docker.sock

# 3. Load images
echo "Loading Docker images (this takes a few minutes)..."
for f in "$IMAGES_DIR"/*.tar.gz; do
  echo "  Loading $(basename $f)..."
  docker load < "$f"
done

# 4. Start services
echo "Starting QuantOS services..."
cd "$SCRIPT_DIR"
DOCKER_BUILDKIT=0 docker compose up -d db redis backend frontend

echo ""
echo "✓ QuantOS is running"
echo "  Frontend: http://localhost:3001"
echo "  Backend:  http://localhost:8000/api/docs"
