"""
The cartoon's sound (18 Nov): narrator voice, timeline and the mixed track.

    python3 voice.py <episode.json> <outdir> <voice.onnx>

Speaks each beat with Piper (free, runs offline), lays the beats end to end,
times the caption chunks across each spoken line, and mixes the voice with a
pop on every caption, a thud under every stamp and a quiet music bed made here
(so there is nothing to license). Writes timeline.json and audio.wav.
Without a voice model (VOICE=none) the timings are estimated and the track has
no narration, for quick silent previews.
"""
import json, os, re, sys, wave
import numpy as np

ep_path, out, model = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else "none")
os.makedirs(out, exist_ok=True)
ep = json.load(open(ep_path))
SR = 48000
COACH = ep.get("format") == "coach"
# Coach mode is a quick-fire argument: tighter gaps and no silent lead-in, so the first yell lands at once.
# 27 Nov (owner: "hard understanding when the video is going too fast; Instagram has 2x if people want it
# faster"): normal speaking pace and a real pause between lines.
GAP, LEAD, TAIL = (0.35, 0.04, 0.7) if COACH else (0.22, 0.25, 0.6)
# Narrator style (24 Dec, owner's reference reel): one hyped narrator at about 250 words a minute,
# characters cutting in, almost no gap between lines, one word on screen at a time, music that
# cuts out on punchlines, mixed louder (about -16 LUFS; the reference was -17, ours were -21).
NARR = ep.get("style") in ("narr", "film")
if NARR: GAP, LEAD, TAIL = (float(os.environ.get("NARR_GAP", "0.1")), 0.03, 0.8)
# Film style (29 Dec, owner's knight-and-princess reference): Theo tells his own story, calm and close,
# at a speaking pace (the reference ran about 3.3 words a second), a breath between lines, silent
# stretches of picture and music, a slow cinematic score instead of the beat, mixed to -14 LUFS.
FILM = ep.get("style") == "film"
if FILM: GAP, LEAD, TAIL = (float(os.environ.get("FILM_GAP", "0.28")), 0.25, 0.2)
# One voice per character (25 Nov). Kokoro voice names; variables override.
# Voices (27 Nov, owner: the accented voices were "hard to watch", go back to smooth normal ones):
# plain Kokoro voices, no pitch shifting, no accent rewriting. ACCENTS=1 brings back the 25 Nov
# set (Indian coach on hm_psi raised 1.2 with indianise(), French Dev on ff_siwis lowered 0.8).
ACCENTS = os.environ.get("ACCENTS") == "1"
CAST = {"narr": os.environ.get("FILM_NARR_VOICE", "am_puck") if ep.get("style") == "film" else os.environ.get("NARR_VOICE", "am_michael"), "coach": os.environ.get("COACH_VOICE", "hm_psi" if ACCENTS else "am_michael"), "theo": os.environ.get("THEO_VOICE_LINE", "am_puck"),
        "dev": os.environ.get("DEV_VOICE", "ff_siwis" if ACCENTS else "bm_fable"), "maya": os.environ.get("MAYA_VOICE", "af_bella")}
# Dev (owner, 27 Nov: "Fable is good but a bit deeper"): bm_fable lowered by DEV_PITCH, pace kept.
PITCH = {"dev": float(os.environ.get("DEV_PITCH", "0.8")), "coach": float(os.environ.get("COACH_PITCH", "1.2"))} if ACCENTS else {"dev": float(os.environ.get("DEV_PITCH", "0.85"))}
# Owner, 27 Nov: "make Dev sound cooler than Theo". Dev is the deep, unhurried one (am_onyx, a touch
# slower); Theo stays young and quick (am_puck).
PACE = {"dev": float(os.environ.get("DEV_PACE", "1.0"))}

# The painted look (2 Jan 2027) sets its words in sentence case, like the site.
OIL = __import__("os").environ.get("CARTOON_LOOK", "oil") == "oil"

def spoken(text):
    # Say figures the way a person would, so the voice doesn't read symbols.
    t = text.replace("401(k)", "four oh one k").replace("50/30/20", "fifty thirty twenty")
    t = re.sub(r"([£$])([\d,]+)\.(\d\d)\b", lambda m: f"{m.group(2)} {'pounds' if m.group(1) == '£' else 'dollars'} and {int(m.group(3))} {'pence' if m.group(1) == '£' else 'cents'}", t)
    t = re.sub(r"£([\d,]+)", r"\1 pounds", t)
    t = re.sub(r"\$([\d,]+)", r"\1 dollars", t)
    t = re.sub(r"/MO\b", " a month", t)
    t = t.replace("%", " percent")
    return re.sub(r"\s+", " ", t).strip()

voices = []
def to_sr(data, rate):
    nz = np.where(np.abs(data) > 0.02)[0]
    if len(nz): data = data[max(0, nz[0] - int(0.02 * rate)): nz[-1] + int(0.05 * rate)]
    idx = np.linspace(0, len(data) - 1, int(len(data) * SR / rate))
    return np.interp(idx, np.arange(len(data)), data)

if model.startswith("kokoro:"):
    # kokoro:<dir>:<voice>  e.g. kokoro:/tmp/kokoro:af_heart  (af/am = American, bf/bm = British)
    _, kdir, kvoice = model.split(":", 2)
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(kdir, "kokoro-v1.0.onnx"), os.path.join(kdir, "voices-v1.0.bin"))
    lang = "en-gb" if kvoice.startswith("b") else "en-us"
    # Words spelt alike but said differently. The voice guesses from the word
    # alone, so "lives with two roommates" came out as "nine lives". Each rule
    # matches the word in a context and gives the sound to use; {word|sound}
    # in a script forces a sound by hand.
    FIXES = [
        (r"\b(?P<w>lives)\s+(with|in|at|on|alone|off|by|near|paycheck|together|here|there)\b", "lˈɪvz"),
        (r"\b(?P<w>live)\s+(with|in|at|on|alone|off|by|near|paycheck|together|here|there)\b", "lˈɪv"),
        (r"\b(to|will|can|could|should|would|must|may|might|i|we|you|they)\s+(?P<w>read)\b", "ɹˈiːd"),
        (r"\b(has|have|had|was|were|been|already|just)\s+(?P<w>read)\b", "ɹˈɛd"),
        (r"\b(?P<w>minute)\s+(details?|amounts?|changes?)\b", "maɪnjˈuːt"),
        # The voice said "BOHD-guh" (26 Dec, owner): bodega is boh-DAY-guh.
        (r"\b(?P<w>bodegas)\b", "boʊdˈeɪɡəz"),
        (r"\b(?P<w>bodega)\b", "boʊdˈeɪɡə"),
    ]
    def phon(text):
        marks = []
        def keep(m):
            marks.append(m.group(2)); return f" \u2063{len(marks) - 1}\u2063 "
        t = re.sub(r"\{([^|}]+)\|([^}]+)\}", keep, text)
        for rx, ipa in FIXES:
            def swap(m, ipa=ipa):
                marks.append(ipa)
                a, b = m.span("w"); s0 = m.start()
                g = m.group(0)
                return g[: a - s0] + f" \u2063{len(marks) - 1}\u2063 " + g[b - s0:]
            t = re.sub(rx, swap, t, flags=re.I)
        out = []
        for part in re.split(r"\s*\u2063(\d+)\u2063\s*", t):
            if part.isdigit(): out.append(marks[int(part)])
            elif part.strip(): out.append(k.tokenizer.phonemize(part.strip(), lang))
        return " ".join(out)
    def shift(v, f):
        # Pitch (and pace) times f by resampling, with the anti-aliasing filter that plain
        # interpolation lacks (its aliasing was heard as static on the yelled lines).
        try:
            from scipy.signal import resample_poly
            from fractions import Fraction
            r = Fraction(1 / f).limit_denominator(200)
            return resample_poly(v, r.numerator, r.denominator).astype(np.float32)
        except ImportError:
            return np.interp(np.arange(0, len(v) - 1, f), np.arange(len(v)), v)
    def indianise(p):
        # Indian English on top of British phonemes: retroflex t and d, w and v both as ʋ, tapped r,
        # pure long vowels instead of the glides. "th" and the other vowels are left as they are
        # (25 Nov: rewriting them made words such as "month" come out wrong).
        p = p.replace("əʊ", "oː").replace("oʊ", "oː").replace("eɪ", "eː")
        p = re.sub(r"t(?!ʰ|ʃ)", "ʈ", p)
        p = re.sub(r"d(?!ʒ)", "ɖ", p)
        return p.replace("w", "ʋ").replace("v", "ʋ").replace("ɹ", "ɾ")
    FRENCH = r"(?i)((?:oh )?là là|frérot|voilà|allez|mon ami|n'est-ce pas|bof|c'est la vie|zut)"
    def yell(v):
        # A yelled line: pitched up a little (by resampling, which also quickens it) and made
        # louder with gentle compression. 25 Nov: hard clipping made yells sound like static
        # and hard to understand, so there is no distortion now.
        # (Later the same day: the soft waveshaper that replaced it still fizzed on Dev's voice, so
        # a yell is now only the small pitch lift, done with a filtered resampler, and full level.)
        v = shift(v, 1.05)
        return v / (np.max(np.abs(v)) or 1) * 0.98
    for b in ep["beats"]:
        if b.get("silent") or not b.get("say", "").strip():
            voices.append(np.zeros(int(float(b.get("hold", 3)) * SR))); continue
        vname = CAST.get(b.get("who"), kvoice) if COACH else kvoice
        # English words in every voice; the accent comes from the voice. The coach is British Indian
        # (owner, 25 Nov: "British Hindi, not American"), so his English is always the British form.
        vlang = "en-gb" if vname.startswith("b") or (ACCENTS and COACH and b.get("who") == "coach") else "en-us"
        pf = PITCH.get(b.get("who"), 1.0) if COACH else 1.0
        loud = COACH and b.get("loud")
        base = float(os.environ.get("SPEED", "0.98" if COACH else "1.08"))
        if NARR: base = float(os.environ.get("NARR_SPEED", "1.25")) if b.get("who") == "narr" else float(os.environ.get("CHAR_SPEED", "1.1"))
        if FILM: base = float(os.environ.get("FILM_SPEED", "1.0")) if b.get("who") == "narr" else float(os.environ.get("FILM_CHAR_SPEED", "1.02"))
        sp = min(2.0, base * (PACE.get(b.get("who"), 1.0) if COACH else 1.0) / pf)
        line = spoken(b["say"])
        if ACCENTS and COACH and b.get("who") == "dev":
            # Dev's French words (frérot, voilà...) are said the French way; the rest is English.
            parts = re.split(FRENCH, line)
            ps = " ".join(k.tokenizer.phonemize(x.strip(), "fr-fr") if re.fullmatch(FRENCH, x.strip()) else k.tokenizer.phonemize(x.strip(), vlang) for x in parts if x and x.strip(" ,"))
        elif ACCENTS and COACH and b.get("who") == "coach":
            # 25 Nov (owner: the coach "sounds like an old Filipino man", match the Indian reel's pronunciation):
            # British phonemes rewritten with Indian English sounds, then spoken by the Hindi voice.
            ps = indianise(k.tokenizer.phonemize(line, "en-gb"))
        else:
            ps = phon(line) if vlang == lang else k.tokenizer.phonemize(line, vlang)
        a, rate = k.create(ps, voice=vname, speed=sp, lang=vlang, is_phonemes=True)
        v = to_sr(np.asarray(a, dtype=np.float32), rate)
        if pf != 1.0: v = shift(v, pf)
        if COACH: v = yell(v) if loud else v / (np.max(np.abs(v)) or 1) * 0.8
        voices.append(v)
    model = "kokoro"
elif model != "none" and os.path.exists(model):
    from piper import PiperVoice
    try:
        from piper import SynthesisConfig
        cfg = SynthesisConfig(length_scale=float(os.environ.get("PACE", "0.86")))
    except Exception:
        cfg = None
    v = PiperVoice.load(model)
    for i, b in enumerate(ep["beats"]):
        f = os.path.join(out, f"beat-{i:02d}.wav")
        with wave.open(f, "wb") as w:
            v.synthesize_wav(spoken(b["say"]), w, syn_config=cfg) if cfg else v.synthesize_wav(spoken(b["say"]), w)
        with wave.open(f) as w:
            rate, data = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        # Trim the silence Piper leaves at both ends.
        nz = np.where(np.abs(data) > 0.02)[0]
        if len(nz): data = data[max(0, nz[0] - int(0.02 * rate)): nz[-1] + int(0.05 * rate)]
        idx = np.linspace(0, len(data) - 1, int(len(data) * SR / rate))
        voices.append(np.interp(idx, np.arange(len(data)), data))
else:
    for b in ep["beats"]:
        words = len(b["say"].split())
        voices.append(np.zeros(int(((float(b.get("hold", 3)) if b.get("silent") else 0.35 + words * 0.31)) * SR)))


# Captions follow the words actually spoken (20 Nov: captions written separately
# from the narration read as a different sentence). The line is cut into chunks
# of up to three words, breaking at punctuation; figures and the words starred
# in the beat's `cap` are highlighted.
def speech_chunks(b):
    if NARR: return narr_chunks(b)
    norm = lambda w: re.sub(r"[^A-Z0-9$%.]", "", w.upper()).rstrip(".")
    stars = set()
    for m in re.findall(r"\*([^*]+)\*", b.get("cap", "")):
        stars.update(norm(w) for w in m.split() if norm(w))
    def mark(w):
        n = norm(w)
        bare = re.sub(r"[.,!?:;]+$", "", w).upper()
        letter_ok = len(n) > 1 or re.search(r"[,.]$", w)   # "A," the vote letter, not the article "a"
        if re.search(r"[$£%]|\d", w) or (n and n in stars and letter_ok):
            m = re.match(r"^([^A-Za-z0-9$£]*)(.*?)([^A-Za-z0-9%]*)$", bare)
            if m and m.group(2):
                return f"{m.group(1)}*{m.group(2)}*{m.group(3)}"
        return bare
    # Phrases end at punctuation; each phrase is cut into even chunks of at most
    # three words, so no word is left on its own at the end of a phrase.
    phrases, cur = [], []
    for w in b["say"].split():
        cur.append(w)
        if re.search(r"[.,!?:;]$", w):
            phrases.append(cur); cur = []
    if cur: phrases.append(cur)
    out = []
    for ph in phrases:
        n = len(ph); letters = len(re.sub(r"[^A-Za-z0-9]", "", "".join(ph)))
        k = min(n, max(1, -(-n // 3), -(-letters // 15)))
        sizes = [n // k + (1 if i < n % k else 0) for i in range(k)]
        i = 0
        for sz in sizes:
            out.append(" ".join(mark(w) for w in ph[i:i + sz])); i += sz
    # Glue a lone one-word chunk (other than a vote letter) onto the one before.
    merged = []
    for c in out:
        if merged and len(c.split()) == 1 and not re.fullmatch(r"\*?[AB]\*?", c) and len(re.sub(r"[^A-Za-z0-9]", "", merged[-1] + c)) <= 16:
            merged[-1] += " " + c
        else:
            merged.append(c)
    return merged or [b.get("cap", "")]

def narr_chunks(b):
    # One word at a time, as in the reference; figures highlighted, and a figure's unit kept with it.
    if b.get("silent"): return []
    out = []
    hl = {w.lower() for w in b.get("hl", [])}
    for w in b["say"].split():
        bare = re.sub(r"[.,!?:;]+$", "", w)
        bare = bare if OIL else bare.upper()
        if not re.sub(r"[^A-Z0-9$%£]", "", bare.upper()): continue
        # Swearing is said in full but starred on screen (F*CK), as in the reference reel.
        if re.match(r"(MOTHER)?(FUCK|SHIT|BITCH|DAMN|ASSHOLE|BULLSHIT)", bare.upper()): bare = re.sub(r"[AEIOUaeiou]", "\u2731", bare, count=1) if not bare.upper().startswith("MOTHER") else "MOTHERF\u2731CKER"
        if re.search(r"[$£%]|\d", bare): out.append(f"*{bare}*")
        elif FILM and re.sub(r"[^a-z']", "", bare.lower()) in hl: out.append(f"^{bare}^")
        else: out.append(bare)
    return out or ([] if FILM else [b.get("cap", "") or "..."])

# Timeline: beats end to end; caption chunks spread over the spoken line by length.
beats, t = [], LEAD
for b, vo in zip(ep["beats"], voices):
    dur = len(vo) / SR
    chunks = speech_chunks(b)
    weights = [max(3, len(re.sub(r"[^A-Za-z0-9£%]", "", c))) for c in chunks] or [1]
    acc, ch = 0, []
    for c, wgt in zip(chunks, weights):
        ch.append({"t": round(t + dur * acc / sum(weights) * 0.92, 3), "text": c})
        acc += wgt
    end = t + dur + GAP + (0.9 if b.get("scene") in ("vote",) else 0)
    beats.append({"start": round(t - (LEAD if not beats else 0), 3), "voice": round(t, 3), "vend": round(t + dur, 3), "end": round(end, 3), "chunks": ch,
                  "stamp": bool(b.get("stamp")), "who": b.get("who"), "loud": bool(COACH and b.get("loud")),
                  "drop": bool(NARR and b.get("drop")), "rewind": bool(NARR and b.get("rewind")), "silent": bool(b.get("silent"))})
    t = end
total = t + TAIL
beats[-1]["end"] = round(total, 3)
json.dump({"beats": beats, "seconds": round(total, 3)}, open(os.path.join(out, "timeline.json"), "w"), indent=1)

# Mix.
n = int(total * SR) + SR
mix = np.zeros(n)
for b, vo in zip(beats, voices):
    s = int(b["voice"] * SR); mix[s:s + len(vo)] += vo * 0.95

def tone(f0, f1, dur, amp, decay):
    tt = np.arange(int(dur * SR)) / SR
    f = np.linspace(f0, f1, len(tt))
    return amp * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * decay)

pop = tone(1400, 700, 0.07, 0.16 if not COACH else 0.08, 60)
rng = np.random.default_rng(7)
def whoosh(dur=0.2, amp=0.06):
    # Filtered noise swelling and falling: the cut sound between lines.
    nn = int(dur * SR); x = rng.standard_normal(nn)
    x = np.convolve(x, np.ones(18) / 18, mode="same")
    env = np.sin(np.linspace(0, np.pi, nn)) ** 2
    return amp * x * env
def boom():
    # The hit under a yelled line: a sub drop plus a short noise crack.
    # A short mid thump, over before the words start. The sub drop (110 to 38 Hz) it replaced made
    # phone speakers rattle, which the owner heard as static on every yelled line.
    return tone(220, 120, 0.14, 0.22, 26)
thud = tone(140, 55, 0.35, 0.5, 14)
def rewind_fx(dur=0.55):
    # Tape rewind: a fast warble falling in pitch over hiss.
    nn = int(dur * SR); x = np.arange(nn) / SR
    f = 1800 * np.exp(-x * 2.6) + 300
    w = 0.12 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * x))
    w = np.convolve(w, np.ones(6) / 6, mode="same") + 0.025 * rng.standard_normal(nn)
    return w * np.minimum(1, x / 0.03) * np.minimum(1, (dur - x) / 0.08)
def braam(dur=1.4, amp=0.32):
    # A film-trailer low hit: two detuned low tones with a soft attack and a long tail.
    tt = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, tt / 0.04) * np.exp(-tt * 2.2)
    x = sum(np.sin(2 * np.pi * f * tt + np.sin(2 * np.pi * f * 2.01 * tt) * 0.6) for f in (55, 55.4, 82.5))
    return amp * env * x / 3
prev_who = None
for b in beats:
    if FILM:
        # Few effects in a film: a low hit under a shouted line and on the end card, a soft swish when a character cuts in.
        if b["who"] != "narr" and b["who"] != prev_who and not b["silent"]:
            w = whoosh(0.22, 0.03); s = max(0, int((b["voice"] - 0.16) * SR)); mix[s:s + len(w)] += w[: len(mix) - s]
        if b["loud"] or b is beats[-1]:
            bm = braam(); s = max(0, int((b["voice"] - 0.05) * SR)); mix[s:s + len(bm)] += bm[: len(mix) - s]
        prev_who = b["who"]
        continue
    if NARR:
        # No pop per word (one word at a time would be a pop a word); a swish when a character cuts in,
        # the thump on shouted lines, the rewind sound before "Okay. Rewind."
        if b["who"] != "narr" and b["who"] != prev_who:
            w = whoosh(0.16, 0.05); s = max(0, int((b["voice"] - 0.12) * SR)); mix[s:s + len(w)] += w[: len(mix) - s]
        if b["loud"]:
            bm = boom(); s = max(0, int((b["voice"] - 0.1) * SR)); mix[s:s + len(bm)] += bm[: len(mix) - s]
        if b["rewind"]:
            rw = rewind_fx(); s = max(0, int((b["vend"] + 0.02) * SR)); mix[s:s + len(rw)] += rw[: len(mix) - s]
        if b["stamp"]:
            s = int((b["voice"] + 0.25) * SR); mix[s:s + len(thud)] += thud[: len(mix) - s]
        prev_who = b["who"]
        continue
    for c in b["chunks"]:
        s = int(c["t"] * SR); mix[s:s + len(pop)] += pop
    if b["stamp"]:
        s = int((b["voice"] + 0.25) * SR); mix[s:s + len(thud)] += thud
    if COACH:
        w = whoosh(); s = max(0, int((b["voice"] - 0.2) * SR)); mix[s:s + len(w)] += w[: len(mix) - s]
        if b["loud"]:
            bm = boom(); s = max(0, int((b["voice"] - 0.16) * SR)); mix[s:s + len(bm)] += bm[: len(mix) - s]

# Music bed: Am - F - C - G, soft pad plus a light plucked arpeggio at 112 bpm.
bpm, chords = (132 if NARR else 126 if COACH else 112), [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
beat_s = 60 / bpm
bed = np.zeros(n)
tt = np.arange(n) / SR
bar = beat_s * 4
for k in range(int(total / bar) + 2):
    ch = chords[k % 4]
    s, e = int(k * bar * SR), min(n, int((k + 1) * bar * SR))
    seg = tt[s:e] - k * bar
    env = np.minimum(1, seg / 0.4) * np.minimum(1, (bar - seg) / 0.3)
    for m in ch:
        bed[s:e] += 0.018 * env * (np.sin(2 * np.pi * hz(m - 12) * seg) + 0.4 * np.sin(2 * np.pi * hz(m) * seg))
    for j in range(8):
        m = ch[j % 3] + (12 if j % 4 == 3 else 0)
        ps = int((k * bar + j * beat_s / 2) * SR)
        ln = int(0.32 * SR)
        if ps + ln > n: continue
        st = np.arange(ln) / SR
        bed[ps:ps + ln] += 0.03 * np.sin(2 * np.pi * hz(m + 12) * st) * np.exp(-st * 9)
    for j in range(4):
        ps = int((k * bar + j * beat_s) * SR); ln = int(0.18 * SR)
        if ps + ln > n: continue
        st = np.arange(ln) / SR
        bed[ps:ps + ln] += 0.05 * np.sin(2 * np.pi * (60 + 40 * np.exp(-st * 30)) * st) * np.exp(-st * 22)
if NARR:
    # A beat under the narrator: snare on 2 and 4, closed hats on the eighths.
    for k in range(int(total / beat_s) + 2):
        ps = int(k * beat_s * SR)
        if k % 2 == 1:
            ln = int(0.16 * SR)
            if ps + ln <= n:
                st = np.arange(ln) / SR
                bed[ps:ps + ln] += 0.045 * rng.standard_normal(ln) * np.exp(-st * 28) + 0.03 * np.sin(2 * np.pi * 190 * st) * np.exp(-st * 30)
        for half in (0, 1):
            hs = int((k + half / 2) * beat_s * SR); ln = int(0.04 * SR)
            if hs + ln <= n:
                st = np.arange(ln) / SR
                hh = rng.standard_normal(ln); hh = hh - np.convolve(hh, np.ones(4) / 4, mode="same")
                bed[hs:hs + ln] += 0.02 * hh * np.exp(-st * 90)
if FILM:
    # The score: slow minor chords on soft strings (detuned saws, low-passed), a low piano note on every
    # bar, a heartbeat that comes in as the story builds, and a swell under the silent stretch.
    bed = np.zeros(n)
    fb, prog = 70, [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    bar = 60 / fb * 4
    def lp(x, k):
        return np.convolve(x, np.ones(k) / k, mode="same")
    for k in range(int(total / bar) + 2):
        ch = prog[k % 4]
        s0, e0 = int(k * bar * SR), min(n, int((k + 1) * bar * SR) + int(0.6 * SR))
        if s0 >= n: break
        seg = tt[s0:e0] - k * bar
        env = np.minimum(1, seg / 0.9) * np.minimum(1, np.maximum(0, bar + 0.6 - seg) / 0.8)
        pad = np.zeros(len(seg))
        for m in ch:
            for det in (-0.12, 0.0, 0.13):
                ph = 2 * np.pi * hz(m - 12 + det) * seg
                pad += (2 * ((ph / (2 * np.pi)) % 1) - 1) * 0.5 + np.sin(ph) * 0.5
        bed[s0:e0] += 0.010 * env * lp(pad, 24)
        ln = min(e0 - s0, int(2.6 * SR)); st = np.arange(ln) / SR
        bed[s0:s0 + ln] += 0.05 * np.exp(-st * 1.6) * (np.sin(2 * np.pi * hz(ch[0] - 24) * st) + 0.3 * np.sin(2 * np.pi * hz(ch[0] - 12) * st))
        # a high piano line on the off-beats, sparse
        for j, m in enumerate([ch[2] + 12, ch[1] + 12, ch[0] + 12]):
            ps = int((k * bar + (j + 1) * bar / 4) * SR); ln2 = int(1.2 * SR)
            if ps + ln2 > n: continue
            st = np.arange(ln2) / SR
            bed[ps:ps + ln2] += 0.012 * np.sin(2 * np.pi * hz(m) * st) * np.exp(-st * 3.2)
    # Intensity: quiet under the hook, building to the peak (the silent beat), held, then down for the cliffhanger.
    sil = [b for b in beats if b["silent"]]
    peak = sil[0]["voice"] if sil and sil[0] is not beats[-1] else total * 0.7
    inten = np.clip(0.45 + 0.55 * (tt / max(1, peak)), 0.45, 1.0)
    for b in sil:
        a0, a1 = int(b["voice"] * SR), int(b["vend"] * SR); inten[a0:a1] = 1.6
    beat_s = 60 / fb
    for k in range(int(total / beat_s) + 2):
        tk = k * beat_s
        if tk < peak * 0.45 or tk > total - 1: continue
        for off, a in ((0, 0.10), (0.28, 0.06)):
            ps = int((tk + off) * SR); ln = int(0.22 * SR)
            if ps + ln > n: continue
            st = np.arange(ln) / SR
            bed[ps:ps + ln] += a * np.sin(2 * np.pi * (48 + 30 * np.exp(-st * 25)) * st) * np.exp(-st * 18)
    bed = bed * inten
fade = np.minimum(1, tt / (0.15 if COACH else 1.0)) * np.minimum(1, np.maximum(0, (total - tt)) / 1.2)
if COACH:
    duck = np.ones(n)
    for b in beats:
        if b["loud"]:
            s0, e0 = int(b["voice"] * SR), int(b["vend"] * SR); duck[s0:e0] = 0.35
    if NARR:
        for b in beats:
            # The punchline lands in silence: the music cuts out under it and comes back on the next line.
            if b["drop"] or b["rewind"]:
                s0, e0 = int(max(0, b["voice"] - 0.05) * SR), int((b["end"] if b["drop"] else b["vend"] + 0.6) * SR); duck[s0:e0] = 0.0
    fade = fade * np.convolve(duck, np.ones(2400 if not NARR else 480) / (2400 if not NARR else 480), mode="same")
mix += bed * fade * float(os.environ.get("FILM_MUSIC", "1.5") if FILM else os.environ.get("MUSIC", "1.9" if NARR else "1"))
if NARR and not FILM:
    # Louder, denser mix: lift to a target level, then a soft limiter instead of plain peak scaling.
    voiced = mix[np.abs(mix) > 0.01]
    rms = np.sqrt(np.mean(voiced ** 2)) if len(voiced) else 0.1
    mix = mix * (10 ** (float(os.environ.get("NARR_RMS_DB", "-15")) / 20) / rms)
    mix = np.tanh(mix * 1.1) / np.tanh(1.1) * 0.97
mix = mix[: int(total * SR)]
peak = np.max(np.abs(mix)) or 1
mix = mix / max(1, peak / 0.95)
with wave.open(os.path.join(out, "audio.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print(f"{len(beats)} beats, {total:.1f}s, voice={'yes' if model != 'none' else 'no'}")
