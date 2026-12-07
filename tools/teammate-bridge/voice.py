# Sijo's cloned voice for the Handovo chatmate. Runs only on his Mac, free: F5-TTS (open source) on Apple's MLX.
#   ~/.handovo-voice/bin/python tools/teammate-bridge/voice.py      (listens on 127.0.0.1:8788; the bridge calls it)
# Needs his recording: ~/.handovo-voice/ref.wav (mono, 24 kHz, 6-12 s) and ~/.handovo-voice/ref.txt (exactly what he says in it).
# Make them with:  ~/.handovo-voice/bin/python tools/teammate-bridge/voice.py --record
import io, os, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOME = os.environ.get("HV_VOICE_DIR") or os.path.expanduser("~/.handovo-voice")
REF_WAV, REF_TXT = f"{HOME}/ref.wav", f"{HOME}/ref.txt"
PROMPT = ("Hi, I'm Sijo. Before the floor opens, I like to know who's in, what's moving and what needs a hand. "
          "Tell me what's going on, and I'll sort it out.")

if "--record" in sys.argv:
    import subprocess
    print("Read this aloud, naturally, like you're talking to a teammate:\n\n  " + PROMPT + "\n")
    input("Press Enter, then start talking. Recording stops after 12 seconds… ")
    subprocess.run(["/opt/homebrew/bin/ffmpeg", "-loglevel", "error", "-y", "-f", "avfoundation", "-i", ":0", "-t", "12",
                    "-ac", "1", "-ar", "24000", REF_WAV], check=True)
    open(REF_TXT, "w").write(PROMPT)
    print("Saved. Play it back with:  afplay " + REF_WAV)
    sys.exit()

import mlx.core as mx, numpy as np, soundfile as sf
from f5_tts_mlx.generate import F5TTS, split_sentences, convert_char_to_pinyin, SAMPLE_RATE, TARGET_RMS

model = F5TTS.from_pretrained("lucasnewman/f5-tts-mlx")
ref, sr = sf.read(REF_WAV); assert sr == SAMPLE_RATE, "ref.wav must be 24 kHz"
ref = mx.array(ref); rms = mx.sqrt(mx.mean(mx.square(ref)))
if rms < TARGET_RMS: ref = ref * TARGET_RMS / rms
ref_text = open(REF_TXT).read().strip()
lock = threading.Lock()

def speak(text):
    out = []
    for s in split_sentences(text)[:6]:
        wave, _ = model.sample(mx.expand_dims(ref, axis=0), text=convert_char_to_pinyin([ref_text + " " + s]),
                               steps=8, method="euler", speed=1.0, cfg_strength=2.0, sway_sampling_coef=-1.0)
        wave = wave[ref.shape[0]:]; mx.eval(wave); out.append(np.array(wave))
        out.append(np.zeros(int(SAMPLE_RATE * 0.12)))   # a small human pause between sentences
    buf = io.BytesIO(); sf.write(buf, np.concatenate(out), SAMPLE_RATE, format="WAV"); return buf.getvalue()

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        self.send_response(200 if self.path == "/health" else 404); self.end_headers()
    def do_POST(self):
        if self.path != "/speak": self.send_response(404); self.end_headers(); return
        text = self.rfile.read(min(int(self.headers.get("content-length", 0)), 2000)).decode("utf-8", "ignore")[:400]
        try:
            with lock: wav = speak(text)
            self.send_response(200); self.send_header("content-type", "audio/wav"); self.end_headers(); self.wfile.write(wav)
        except Exception as e:
            print("speak failed:", e); self.send_response(500); self.end_headers()

print("Voice ready on http://127.0.0.1:8788", flush=True)
ThreadingHTTPServer(("127.0.0.1", 8788), H).serve_forever()
