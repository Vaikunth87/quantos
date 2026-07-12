#!/bin/bash
# Bring up QuantOS in production on the GCE VM.
# Assumes: Docker installed, .env.prod exists, cert already obtained.
set -e
cd "$(dirname "$0")/.."

COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"

echo "=== Building images ==="
DOCKER_BUILDKIT=1 $COMPOSE build frontend backend

echo "=== Starting database and Redis first ==="
$COMPOSE up -d db redis
sleep 5

echo "=== Running migrations ==="
$COMPOSE run --rm backend alembic upgrade head

echo "=== Starting all services ==="
$COMPOSE up -d db redis backend frontend nginx

echo ""
echo "✓ QuantOS is live at https://quantos.ariaos.app"
echo "  API docs: https://quantos.ariaos.app/api/docs"
