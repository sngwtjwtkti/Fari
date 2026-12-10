#!/usr/bin/env bash
# Fari engine worker: one-command install on a fresh Ubuntu 22.04/24.04 server (x86).
# Asks for the three keys once, stores them in /etc/fari/worker.env (readable by root only),
# builds the worker image and runs it in the background, restarting on crash or reboot.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run this as root (put sudo in front)."; exit 1; }
REPO_DIR="${REPO_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
[ -f "$REPO_DIR/Dockerfile.worker" ] || { echo "Run this from inside the Fari repo folder."; exit 1; }

echo "== Installing Docker"
if ! command -v docker >/dev/null; then
  apt-get update -y && apt-get install -y ca-certificates curl
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

echo "== Keys (typing is hidden; nothing is printed)"
mkdir -p /etc/fari && chmod 700 /etc/fari
ENV=/etc/fari/worker.env
if [ ! -s "$ENV" ]; then
  read -rp  "Supabase URL [https://grmnqmtczjjpskbdyciu.supabase.co]: " SBURL < /dev/tty
  SBURL="${SBURL:-https://grmnqmtczjjpskbdyciu.supabase.co}"
  read -rsp "Supabase service role key: " SBKEY < /dev/tty; echo
  read -rsp "Kimi (Moonshot) API key: " MKEY < /dev/tty; echo
  read -rsp "OpenAI API key, optional - press Enter to skip: " AKEY < /dev/tty; echo
  [ -n "$SBKEY" ] && [ -n "$MKEY" ] || { echo "Both keys are needed. Run this again."; exit 1; }
  umask 077
  printf 'SUPABASE_URL=%s\nSUPABASE_SERVICE_ROLE_KEY=%s\nMOONSHOT_API_KEY=%s\n' "$SBURL" "$SBKEY" "$MKEY" > "$ENV"
  [ -n "$AKEY" ] && printf 'OPENAI_API_KEY=%s\n' "$AKEY" >> "$ENV"
else
  echo "Keys already saved in $ENV (delete that file to enter new ones)."
fi

echo "== Building the worker (first time takes 10-20 minutes)"
docker build -f "$REPO_DIR/Dockerfile.worker" -t fari-worker "$REPO_DIR"

echo "== Starting it"
docker rm -f fari-worker >/dev/null 2>&1 || true
docker run -d --name fari-worker --restart unless-stopped --env-file "$ENV" \
  -v fari-work:/work fari-worker
sleep 5
docker ps --filter name=fari-worker --format '{{.Names}}: {{.Status}}'
echo "Done. Fari's engine is running. See what it's doing with: docker logs -f fari-worker"
