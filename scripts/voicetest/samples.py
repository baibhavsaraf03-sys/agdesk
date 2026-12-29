"""
Voice samples for Fix Theo (29 Dec, owner: the narrator "isn't fluid, it doesn't sound like a human speaking").
The same passage four ways, so the owner can choose by ear:
  A  Kokoro am_puck, one line at a time (what the episodes use now)
  B  Kokoro am_puck, the whole passage in one go, resampled properly
  C  Chatterbox (MIT licence, runs on the GitHub runner's CPU), voice taken from the Kokoro Theo clip, calm
  D  Chatterbox, same voice, more emotion
Writes /tmp/vt/{A,B,C,D}.mp3.
"""
import os, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly

LINES = [
    "I watched a golden card disappear twice that morning.",
    "Once because of a number. And once because of a name.",
    "I woke up early. The heavy gold wedding invitation was still on the nightstand.",
    "The kiosk kept seven percent. Fifty-six dollars, gone, before we'd even left Nova York.",
    "Maya didn't say anything. She just looked at me.",
    "And for the first time, I didn't have a joke ready.",
]
OUT = "/tmp/vt"; os.makedirs(OUT, exist_ok=True)
if os.environ.get("VT_PART") == "chatterbox":
    from chatterbox.tts import ChatterboxTTS
    m = ChatterboxTTS.from_pretrained(device="cpu")
    def mp3(name, wav, sr):
        p = f"{OUT}/{name}.wav"; sf.write(p, wav, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-af", "loudnorm=I=-16", "-b:a", "160k", f"{OUT}/{name}.mp3"], check=True)
    for name, ex, cfg in (("C", 0.45, 0.5), ("D", 0.75, 0.35)):
        out = []
        for l in LINES:
            w = m.generate(l, audio_prompt_path=f"{OUT}/ref.wav", exaggeration=ex, cfg_weight=cfg)
            out += [w.squeeze(0).numpy(), np.zeros(int(0.3 * m.sr), dtype=np.float32)]
        mp3(name, np.concatenate(out), m.sr)
    print("chatterbox done"); raise SystemExit
from kokoro_onnx import Kokoro
k = Kokoro("/tmp/kokoro/kokoro-v1.0.onnx", "/tmp/kokoro/voices-v1.0.bin")
V = os.environ.get("VT_VOICE", "am_puck")

def mp3(name, wav, sr):
    p = f"{OUT}/{name}.wav"; sf.write(p, wav, sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-af", "loudnorm=I=-16", "-b:a", "160k", f"{OUT}/{name}.mp3"], check=True)

# A: line by line, as now (linear resample to 48k, 0.28 s gaps)
parts = []
for l in LINES:
    a, r = k.create(l, voice=V, speed=1.0, lang="en-us")
    a = np.asarray(a, dtype=np.float32)
    idx = np.linspace(0, len(a) - 1, int(len(a) * 48000 / r)); parts += [np.interp(idx, np.arange(len(a)), a), np.zeros(int(0.28 * 48000))]
mp3("A", np.concatenate(parts), 48000)

# B: whole passage in one call, polyphase resample
a, r = k.create(" ".join(LINES), voice=V, speed=0.96, lang="en-us")
mp3("B", resample_poly(np.asarray(a, dtype=np.float32), 2, 1), r * 2)

# Reference for Chatterbox: Theo's Kokoro voice, about 12 s.
ref, rr = k.create("Hey. I'm Theo. I sell phones in Nova York, and I have always been sure I was broke. Turns out I was just bad at counting.", voice=V, speed=1.0, lang="en-us")
sf.write(f"{OUT}/ref.wav", np.asarray(ref, dtype=np.float32), rr)

print("kokoro done")
