#!/bin/zsh
# Put the Handovo chatmate on Sijo's Claude Code (and his cloned voice, if set up) for visitors of sijo.work.
#   zsh tools/teammate-bridge/go-live.sh      (keep the window open; Ctrl-C to go back to scripted mode)
# Starts the bridge, opens a free Cloudflare quick tunnel, writes its address to teammate/bridge.json and pushes only that file.
# On exit it clears the address and pushes again, so the site falls back to scripted replies straight away.
set -u
cd "${0:A:h}/../.."
LOG=$(mktemp -t hvtunnel)
VOICE=""; if [[ -f ~/.handovo-voice/ref.wav ]]; then ~/.handovo-voice/bin/python -u tools/teammate-bridge/voice.py & VOICE=$!; echo "Starting Sijo's voice…"; fi
node tools/teammate-bridge/bridge.mjs & BRIDGE=$!
cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8787 >"$LOG" 2>&1 & TUN=$!
# the full Handovo app (manager dashboard), as a fresh in-memory demo store
APP=~/floor-pilot; ALOG=$(mktemp -t hvapp); export HV_DEMO_EMAIL="manager@citycentre.test" HV_DEMO_PASSWORD="handovo-demo-2026"
echo "Starting the Handovo app…"
(cd $APP && [[ -d .next ]] || npx next build >/dev/null 2>&1)
(cd $APP && PGLITE_DIR=memory:// FLOOR_AI_PROVIDER=scripted-only npx next start -p 3001 >/dev/null 2>&1) & APPPID=$!
cloudflared tunnel --no-autoupdate --url http://127.0.0.1:3001 >"$ALOG" 2>&1 & ATUN=$!

publish() {   # $1 = chatmate url, $2 = app url ("" to go back to scripted)
  printf '{"url": "%s", "app": "%s"}\n' "$1" "${2:-}" > teammate/bridge.json
  git add teammate/bridge.json && git commit -q -m "Chatmate bridge: ${1:-offline}" -- teammate/bridge.json && git push -q origin main
}
stop() { echo "\nGoing offline…"; kill $TUN $BRIDGE $VOICE $APPPID $ATUN 2>/dev/null; pkill -f "next start -p 3001"; publish "" ""; echo "Done. The chatmate is back on scripted replies."; exit 0; }
trap stop INT TERM

URL=""; for i in {1..60}; do URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG" | head -1); [[ -n "$URL" ]] && break; sleep 1; done
if [[ -z "$URL" ]]; then echo "The tunnel didn't start. Log: $LOG"; kill $TUN $BRIDGE $VOICE 2>/dev/null; exit 1; fi
for i in {1..30}; do curl -sf "$URL/health" >/dev/null && break; sleep 2; done
for i in {1..60}; do curl -sf -o /dev/null http://127.0.0.1:3001/login && break; sleep 2; done
echo "Setting up the demo store…"; (cd $APP/design/capture-scripts && SHOTS_DIR=$(mktemp -d)/ node allshots32.mjs >/dev/null 2>&1)
AURL=""; for i in {1..60}; do AURL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$ALOG" | head -1); [[ -n "$AURL" ]] && break; sleep 1; done
publish "$URL" "$AURL"
echo "Dashboard: $AURL"
echo "Live: $URL"
echo "sijo.work picks it up in about a minute. Keep this window open; press Ctrl-C to go offline."
wait $BRIDGE
