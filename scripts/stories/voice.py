"""
Voice and sound for a story film (scripts/stories/film.mjs).
  python voice.py <in.json> <outdir> <kokoro dir | none>
Reads {"lines": [text, ...]}; writes audio.wav (48 kHz) and timeline.json (start and end of every line and its
caption chunks). Theo's voice is Kokoro am_puck, the one the owner chose (29 Dec, "Voice a"). "none" times the
lines by length, for looking at frames without the voice model.
"""
import json, os, re, sys
import numpy as np, soundfile as sf
src, out, kdir = sys.argv[1:4]
SR = 48000
lines = json.load(open(src))["lines"]
os.makedirs(out, exist_ok=True)

def spoken(t):
    t = re.sub(r"£([\d,.]*\d)", lambda m: m.group(1).replace(",", "") + " pounds", t)
    t = re.sub(r"\$([\d.]+) (million|billion)", r"\1 \2 dollars", t)
    return t.replace("NML", "N M L").replace("Poyais", "Poy-ice").replace("v.", "versus")

voices = []
if kdir != "none":
    from kokoro_onnx import Kokoro
    from scipy.signal import resample_poly
    k = Kokoro(os.path.join(kdir, "kokoro-v1.0.onnx"), os.path.join(kdir, "voices-v1.0.bin"))
    for l in lines:
        a, r = k.create(spoken(l), voice="am_puck", speed=1.0, lang="en-us")
        voices.append(resample_poly(np.asarray(a, dtype=np.float64), SR // 1000, r // 1000))
else:
    voices = [np.zeros(int(SR * (0.4 + len(l.split()) * 0.36))) for l in lines]

LEAD, GAP, TAIL = 0.35, 0.7, 3.2
t, tl = LEAD, []
for l, v in zip(lines, voices):
    d = len(v) / SR
    # Captions: phrases of up to four words, broken at punctuation, timed by letters.
    chunks, cur = [], []
    for w in l.split():
        cur.append(w)
        if len(cur) == 4 or re.search(r"[.,?!]$", w): chunks.append(" ".join(cur)); cur = []
    if cur: chunks.append(" ".join(cur))
    wt = [len(c) + (5 if c[-1] in ".?!" else 2) for c in chunks]; s = sum(wt); at = t; cs = []
    for c, w in zip(chunks, wt): cs.append({"t": round(at, 3), "text": c}); at += d * w / s
    tl.append({"voice": round(t, 3), "end": round(t + d, 3), "chunks": cs}); t += d + GAP
total = t - GAP + TAIL
n = int(total * SR); mix = np.zeros(n); tt = np.arange(n) / SR
for b, v in zip(tl, voices):
    s = int(b["voice"] * SR); mix[s:s + len(v)] += v[: n - s]
peak = np.max(np.abs(mix)) or 1; mix *= 0.8 / peak
# A quiet bed: plucked notes over a slow walking bass, ducked under the voice.
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
bed = np.zeros(n); beat = 60 / 92; prog = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]]
for i in range(int(total / beat) + 1):
    ch = prog[(i // 4) % 4]
    for m, off, amp, dec in ((ch[0] if i % 2 == 0 else ch[0] + 7, 0, 0.16, 3.0), (ch[1 + i % 3] + 12, 0, 0.06, 5), (ch[1 + (i + 1) % 3] + 12, 0.5, 0.045, 6)):
        s = int((i + off) * beat * SR); ln = int(0.9 * SR)
        if s + ln > n: continue
        x = np.arange(ln) / SR; f = hz(m)
        bed[s:s + ln] += amp * np.exp(-x * dec) * (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x)) * np.minimum(1, x / 0.006)
duck = np.ones(n)
for b in tl: duck[int(b["voice"] * SR):int(b["end"] * SR)] = 0.42
k_ = np.hanning(int(0.3 * SR)); duck = np.convolve(duck, k_ / k_.sum(), mode="same")
mix += bed * duck * np.minimum(1, (total - tt) / 1.5)
sf.write(os.path.join(out, "audio.wav"), np.clip(mix, -1, 1), SR)
json.dump({"seconds": round(total, 3), "beats": tl}, open(os.path.join(out, "timeline.json"), "w"))
