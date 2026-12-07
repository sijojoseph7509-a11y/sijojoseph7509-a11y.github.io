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

publish() {   # $1 = url ("" to go back to scripted)
  printf '{"url": "%s"}\n' "$1" > teammate/bridge.json
  git add teammate/bridge.json && git commit -q -m "Chatmate bridge: ${1:-offline}" -- teammate/bridge.json && git push -q origin main
}
stop() { echo "\nGoing offline…"; kill $TUN $BRIDGE $VOICE 2>/dev/null; publish ""; echo "Done. The chatmate is back on scripted replies."; exit 0; }
trap stop INT TERM

URL=""; for i in {1..60}; do URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG" | head -1); [[ -n "$URL" ]] && break; sleep 1; done
if [[ -z "$URL" ]]; then echo "The tunnel didn't start. Log: $LOG"; kill $TUN $BRIDGE $VOICE 2>/dev/null; exit 1; fi
for i in {1..30}; do curl -sf "$URL/health" >/dev/null && break; sleep 2; done
publish "$URL"
echo "Live: $URL"
echo "sijo.work picks it up in about a minute. Keep this window open; press Ctrl-C to go offline."
wait $BRIDGE
