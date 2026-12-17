#!/usr/bin/env bash
# Publishes the game to the home server (macmini-server) behind its
# Cloudflare Tunnel: https://spiderverse.kutluhangil.dev
# Run on the Mac, from anywhere: scripts/deploy-server.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f deploy/tunnel.env ] || { echo "deploy/tunnel.env is missing (cloudflared tunnel token spiderverse)." >&2; exit 1; }

npm run test:activity
npx vite build

ssh kutluhan@macmini-server 'mkdir -p /srv/data/apps/spiderverse /srv/data/backups/spiderverse && chmod 700 /srv/data/apps/spiderverse /srv/data/backups/spiderverse'
docker --context macmini compose -f deploy/compose.yaml up -d --build --remove-orphans
# The image it replaced, and its build layers, are not kept.
docker --context macmini image prune -f >/dev/null

for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null https://spiderverse.kutluhangil.dev/; then echo "Live: https://spiderverse.kutluhangil.dev"; exit 0; fi
  sleep 4
done
echo "The address did not answer; see: docker --context macmini logs spiderverse-cloudflared-1" >&2
exit 1
