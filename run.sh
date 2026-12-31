#!/usr/bin/env bash
# Start Mycelium and print an address your phone can open.
set -e
cd "$(dirname "$0")"
PORT="${PORT:-8001}"

if ! command -v npm >/dev/null; then
  echo "Mycelium needs Node 20 or newer: https://nodejs.org" >&2
  exit 1
fi

if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  echo "Installing dependencies..."
  npm install --no-fund --no-audit
fi

IP=$(hostname -I 2>/dev/null | awk '{print $1}') || true
[ -n "$IP" ] || IP=$(ifconfig 2>/dev/null | awk '/inet / && $2 != "127.0.0.1" {print $2; exit}') || true

echo
echo "  Mycelium"
echo "  this device  http://localhost:$PORT/"
[ -z "$IP" ] || echo "  your phone   http://$IP:$PORT/"
echo "  ctrl+c to stop"
echo

exec npx vite dev --port "$PORT" --host --strictPort
