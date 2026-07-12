#!/bin/bash
# Obtain a Let's Encrypt TLS cert for quantos.ariaos.app.
# Run this once after pointing DNS to this VM's IP.
# Requires: Docker installed, port 80 open, DNS already propagated.
set -e
cd "$(dirname "$0")/.."

DOMAIN="quantos.ariaos.app"
EMAIL="prash.vij@gmail.com"

echo "=== Obtaining TLS certificate for $DOMAIN ==="

# Create the certbot volume names used by docker-compose.prod.yml
docker volume create quantos_certbot_certs  2>/dev/null || true
docker volume create quantos_certbot_webroot 2>/dev/null || true

# Use certbot standalone (temporarily takes port 80)
docker run --rm \
  -p 80:80 \
  -v quantos_certbot_certs:/etc/letsencrypt \
  certbot/certbot certonly \
    --standalone \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL" \
    -d "$DOMAIN"

echo ""
echo "✓ Certificate saved. Now run: bash deploy/start.sh"
