"""
Voice, music and sound effects for a story film (scripts/stories/film.mjs).
  python voice.py <in.json> <outdir> <kokoro dir | none>
Reads {"lines": [{say, show, hl, hold, sfx, cutMusic}]}; writes audio.wav (48 kHz) and timeline.json. Theo's voice is
Kokoro am_puck, the one the owner chose (29 Dec, "Voice a"), a little quicker here. Every effect is synthesised below.
"""
import html, json, os, re, sys
import numpy as np, soundfile as sf
src, out, kdir = sys.argv[1:4]
SR = 48000
data = json.load(open(src)); lines = data["lines"]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(5)
def spoken(t): return t.replace("NML", "N M L").replace("Poyais", "Poy-ice")

voices = []
if kdir != "none":
    from kokoro_onnx import Kokoro
    from scipy.signal import resample_poly
    k = Kokoro(os.path.join(kdir, "kokoro-v1.0.onnx"), os.path.join(kdir, "voices-v1.0.bin"))
    for l in lines:
        a, r = k.create(spoken(l["say"]), voice="am_puck", speed=1.12, lang="en-us")
        a = np.asarray(a, dtype=np.float64); loud = np.where(np.abs(a) > 0.01)[0]
        a = a[max(0, loud[0] - 400): loud[-1] + 1800] if len(loud) else a       # no dead air round a line
        voices.append(resample_poly(a, SR // 1000, r // 1000))
else:
    voices = [np.zeros(int(SR * (0.3 + len(l["say"].split()) * 0.31))) for l in lines]

LEAD, GAP, END = 0.12, 0.2, 2.9
t, tl = LEAD, []
for i, (l, v) in enumerate(zip(lines, voices)):
    d = len(v) / SR; words = (l.get("show") or l["say"]).split(); hl = {x.lower() for x in l.get("hl", [])}
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.,?!]$", w) or len(cur) == 3 or len(" ".join(cur)) > 13: chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    # Times follow the spoken words: a figure written "$2.28 billion" takes as long as it takes to say.
    say = lambda w: 13 if re.search(r"\d", w) and len(w) > 2 else len(re.sub(r"[^A-Za-z0-9]", "", w)) + (5 if w[-1] in ".?!" else 2 if w[-1] == "," else 1)
    wt = [sum(say(w) for w in c) for c in chunks]; s = sum(wt); at = t; cs = []
    for c, w in zip(chunks, wt):
        e = at + d * w / s
        cs.append({"t": round(at, 3), "e": round(e, 3), "html": " ".join(f"<i>{html.escape(x)}</i>" if re.search(r"\d", x) or re.sub(r"[^a-z']", "", x.lower()) in hl else html.escape(x) for x in c)}); at = e
    cs[-1]["e"] = round(cs[-1]["e"] + min(0.35, l.get("hold", 0) + GAP), 3)
    tl.append({"start": round(0 if i == 0 else t - 0.08, 3), "voice": round(t, 3), "end": round(t + d, 3), "chunks": cs}); t += d + GAP + l.get("hold", 0)
end_at = t + 0.05; total = end_at + END
json.dump({"seconds": round(total, 3), "endAt": round(end_at, 3), "titleEnd": round(tl[1]["end"] if len(tl) > 1 else 4, 3), "beats": tl}, open(os.path.join(out, "timeline.json"), "w"))

n = int(total * SR); mixb = np.zeros(n + SR * 6); fxb = np.zeros(n + SR * 6)
for b, v in zip(tl, voices): s = int(b["voice"] * SR); mixb[s:s + len(v)] += v
mixb *= 0.8 / (np.max(np.abs(mixb)) or 1)

# ---- effects ----
T = lambda d: np.arange(int(d * SR)) / SR
def lp(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def noise(d): return rng.standard_normal(int(d * SR))
def band(d, lo, hi): x = noise(d); return lp(x, max(2, int(SR / hi / 2))) - lp(x, max(3, int(SR / lo / 2)))
def sweep(f0, f1, d): x = T(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (x / d)) / SR)
def norm(x, a): return x * a / (np.max(np.abs(x)) or 1)
def fx(name):
    if name == "boom": x = T(1.6); return norm(sweep(95, 34, 1.6) * np.exp(-x * 3) + 0.4 * lp(noise(1.6), 60) * np.exp(-x * 5), 0.8)
    if name == "braam": x = T(1.7); return norm(np.tanh(2.2 * sum(np.sin(2 * np.pi * f * x + np.sin(2 * np.pi * f * 2 * x)) for f in (55, 55.5, 82.4, 110.3))) * np.minimum(1, x / 0.03) * np.exp(-x * 2.1), 0.42)
    if name == "whoosh": x = T(0.42); return norm(band(0.42, 300, 3000) * np.sin(np.pi * x / 0.42) ** 2, 0.3)
    if name == "slam": x = T(0.6); return norm(sweep(170, 55, 0.6) * np.exp(-x * 13) + 0.5 * band(0.6, 200, 4000) * np.exp(-x * 45), 0.75)
    if name == "gavel":
        o = np.zeros(int(0.7 * SR)); x = T(0.7); o += (np.sin(2 * np.pi * 410 * x) + 0.6 * np.sin(2 * np.pi * 980 * x)) * np.exp(-x * 38) + sweep(150, 70, 0.7) * np.exp(-x * 14); return norm(o, 0.75)
    if name == "rack":   # a rifle bolt: two metal clicks
        o = np.zeros(int(0.45 * SR))
        for s, a in ((0, 1), (0.13, 0.8), (0.17, 0.6)): x = T(0.09); c = (band(0.09, 1200, 9000) * 1.4 + 0.5 * np.sin(2 * np.pi * 2300 * x)) * np.exp(-x * 70); i = int(s * SR); o[i:i + len(c)] += a * c
        return norm(o, 0.55)
    if name == "thunder": x = T(3); return norm(lp(noise(3), 110) * np.exp(-x * 1.4) * (0.6 + 0.4 * np.sin(x * 9 + 1)) * np.minimum(1, x / 0.02), 0.55)
    if name in ("crowd", "cheer"):
        d = 3.2; x = T(d); o = np.zeros(len(x))
        for i in range(34): f = rng.uniform(170, 420) * (1.3 if name == "cheer" else 1); v = f * (1 + 0.06 * np.sin(2 * np.pi * rng.uniform(3, 6) * x + i)); ph = 2 * np.pi * np.cumsum(v) / SR; o += (np.sin(ph) + 0.5 * np.sin(3 * ph) + 0.3 * np.sin(5 * ph)) * np.clip(np.sin(2 * np.pi * rng.uniform(0.5, 1.6) * x + i * 2), 0, 1)
        return norm((o + 4 * band(d, 400, 2400)) * np.minimum(1, x / 0.15) * np.minimum(1, (d - x) / 0.6), 0.2)
    if name == "heli": d = 3.4; x = T(d); return norm(lp(noise(d), 24) * (np.sin(2 * np.pi * 11.5 * x) > 0.2) * np.minimum(1, x / 0.3) * np.minimum(1, (d - x) / 1), 0.38)
    if name == "jet": d = 2.8; x = T(d); return norm(band(d, 150, 1800) * np.exp(-((x - 1.0) / 0.75) ** 2) + 0.08 * sweep(900, 420, d) * np.exp(-((x - 1.0) / 0.6) ** 2), 0.34)
    if name == "sea": d = 3.4; x = T(d); return norm(band(d, 200, 2200) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.45 * x)) * np.minimum(1, x / 0.4) * np.minimum(1, (d - x) / 0.8), 0.13)
    if name == "horn": d = 1.9; x = T(d); return norm(sum(np.sin(2 * np.pi * f * x) / i for i, f in enumerate((131, 262, 196, 393), 1)) * np.minimum(1, x / 0.12) * np.minimum(1, (d - x) / 0.5), 0.2)
    if name == "heart":
        o = np.zeros(int(1.8 * SR))
        for s, a in ((0, 1), (0.24, 0.7), (0.86, 1), (1.1, 0.7)): x = T(0.3); c = a * sweep(78, 40, 0.3) * np.exp(-x * 16); i = int(s * SR); o[i:i + len(c)] += c
        return norm(o, 0.6)
    if name == "coin":
        o = np.zeros(int(1.3 * SR))
        for i in range(9): x = T(0.5); f = rng.uniform(2600, 5200); c = (np.sin(2 * np.pi * f * x) + 0.6 * np.sin(2 * np.pi * f * 1.51 * x)) * np.exp(-x * 13); s = int(rng.uniform(0, 0.7) * SR); o[s:s + len(c)] += c
        return norm(o, 0.2)
    if name == "pour":
        o = np.zeros(int(4.6 * SR))
        for i in range(120): x = T(0.22); f = rng.uniform(2200, 6000); c = np.sin(2 * np.pi * f * x) * np.exp(-x * 26); s = int(rng.uniform(0, 4.3) * SR); o[s:s + len(c)] += c * rng.uniform(0.3, 1)
        return norm(o, 0.16)
    if name == "riser": d = 1.9; x = T(d); return norm((sweep(180, 1100, d) * 0.4 + band(d, 500, 5000)) * (x / d) ** 2.4, 0.22)
    if name == "rewind": d = 0.6; x = T(d); return norm(np.sign(np.sin(2 * np.pi * np.cumsum(1900 * np.exp(-x * 2.4) + 300) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 36 * x)) * np.sin(np.pi * x / d), 0.16)
    if name == "glass":
        o = np.zeros(int(0.9 * SR))
        for i in range(26): x = T(0.25); c = np.sin(2 * np.pi * rng.uniform(3000, 9000) * x) * np.exp(-x * 30); s = int(rng.exponential(0.12) * SR); s = min(s, len(o) - len(c)); o[s:s + len(c)] += c
        return norm(o, 0.24)
    if name == "steps":
        o = np.zeros(int(1.9 * SR))
        for i in range(12): x = T(0.09); c = lp(noise(0.09), 26) * np.exp(-x * 55); s = int(i * 0.155 * SR); o[s:s + len(c)] += c
        return norm(o, 0.34)
    if name == "creak": d = 1.3; x = T(d); return norm(np.sign(np.sin(2 * np.pi * np.cumsum(70 + 45 * np.sin(x * 5) + 60 * x) / SR)) * band(d, 500, 2600) * np.sin(np.pi * x / d), 0.26)
    if name == "snap": x = T(0.8); return norm(band(0.8, 700, 9000) * np.exp(-x * 30) + 0.7 * np.sin(2 * np.pi * 1750 * x) * np.exp(-x * 9) + sweep(200, 60, 0.8) * np.exp(-x * 14), 0.6)
    if name == "fire":   # a firework: whistle, then the bang and crackle
        o = np.zeros(int(2 * SR)); x = T(1.6); b = sweep(110, 40, 1.6) * np.exp(-x * 5) + 0.6 * lp(noise(1.6), 30) * np.exp(-x * 5) + 0.25 * band(1.6, 2000, 9000) * (rng.random(len(x)) > 0.93) * np.exp(-x * 2); o[: len(b)] += b; return norm(o, 0.42)
    if name == "wings": 
        o = np.zeros(int(1.8 * SR))
        for i in range(6): x = T(0.24); c = lp(noise(0.24), 40) * np.sin(np.pi * x / 0.24) ** 2; s = int(i * 0.27 * SR); o[s:s + len(c)] += c
        return norm(o, 0.34)
    if name == "paper": d = 1.7; x = T(d); return norm(band(d, 1500, 8000) * np.clip(np.sin(2 * np.pi * 7 * x) + 0.3 * np.sin(2 * np.pi * 17 * x), 0, 1) * np.sin(np.pi * x / d), 0.14)
    if name == "cannon": x = T(2.2); return norm(sweep(120, 30, 2.2) * np.exp(-x * 4) + 0.9 * lp(noise(2.2), 26) * np.exp(-x * 6), 0.9)
    if name == "wind": d = 3.4; x = T(d); return norm(band(d, 250, 1300) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.6 * x)) * np.minimum(1, x / 0.5) * np.minimum(1, (d - x) / 0.8), 0.17)
    if name == "engine": d = 2.6; x = T(d); return norm(np.sign(np.sin(2 * np.pi * 34 * x)) * lp(noise(d), 12) * np.minimum(1, x / 0.2) * np.minimum(1, (d - x) / 0.5), 0.26)
    raise ValueError("no effect called " + name)
cache = {}
for l, b in zip(lines, tl):
    for name, at, amp in l.get("sfx", []):
        c = fx(name) * amp; s = max(0, int((b["voice"] + at) * SR)); fxb[s:s + len(c)] += c[: len(fxb) - s]
# A soft click under every cut to a new line, so the cuts land on the beat of the voice.
for b in tl[1:]: c = fx("whoosh") * 0.35; s = max(0, int((b["start"] - 0.2) * SR)); fxb[s:s + len(c)] += c

# ---- score: driving minor-key strings and drums at 104 bpm, building to the end ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = np.arange(len(mixb)) / SR; bed = np.zeros(len(mixb)); beat = 60 / 104; prog = [[38, 50, 53, 57], [34, 46, 50, 53], [41, 53, 57, 60], [36, 48, 52, 55]]
for i in range(int(total / (beat / 2)) + 1):
    ch = prog[(i // 16) % 4]; s = int(i * beat / 2 * SR); x = T(0.3); g = min(1, 0.55 + 0.6 * i * beat / 2 / total); up = i % 8 in (3, 6)
    f = hz(ch[1 + (i % 3)] + (12 if up else 0)); saw = sum(((x * f * dt) % 1 - 0.5) for dt in (0.996, 1.004)); bed[s:s + len(x)] += 0.10 * g * lp(saw, 14) * np.exp(-x * 9)          # ostinato
    if i % 2 == 0: x = T(0.5); bed[s:s + len(x)] += 0.17 * g * np.sin(2 * np.pi * hz(ch[0]) * x) * np.exp(-x * 5)
    if i % 8 in (0, 3): x = T(0.32); bed[s:s + len(x)] += 0.34 * g * sweep(130, 44, 0.32) * np.exp(-x * 13)          # low drum
    if i % 8 == 4: x = T(0.25); bed[s:s + len(x)] += 0.12 * g * band(0.25, 300, 5000) * np.exp(-x * 20)
    if i > 24: x = T(0.05); bed[s:s + len(x)] += 0.02 * g * band(0.05, 5000, 12000) * np.exp(-x * 80)
for i in range(int(total / (beat * 8)) + 1):
    ch = prog[i % 4]; s = int(i * beat * 8 * SR); d = beat * 8 + 0.6; x = T(d); e = np.minimum(1, x / 0.8) * np.minimum(1, (d - x) / 0.8); p = sum(((x * hz(m + 12) * dt) % 1 - 0.5) for m in ch[1:] for dt in (0.997, 1.003)); q = lp(lp(p, 40), 40) * e * 0.075; q = q[: len(bed) - s]; bed[s:s + len(q)] += q
duck = np.ones(len(bed))
for l, b in zip(lines, tl):
    duck[int(b["voice"] * SR):int(b["end"] * SR)] = 0.5
    if l.get("cutMusic"): duck[int((b["end"] - 0.1) * SR):int((b["end"] + l.get("hold", 0)) * SR)] = 0.05          # the standoff: only heartbeats and rain
h = np.hanning(int(0.16 * SR)); duck = np.convolve(duck, h / h.sum(), mode="same")
mix = mixb + bed * duck * 0.62 * np.clip((total - tt) / 1.4, 0, 1) + fxb * (0.55 + 0.35 * (duck > 0.8))
mix = np.tanh(mix[:n] * 1.15) * 0.92
sf.write(os.path.join(out, "audio.wav"), mix, SR)
print(f"voice and sound: {total:.1f}s, {len(lines)} lines")
