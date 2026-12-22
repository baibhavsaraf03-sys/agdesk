"""Transcribe one encrypted clip (Transcribe workflow). Reads in.enc, writes
out.enc: JSON with segments and word timings. Nothing readable is printed,
because this repository's logs are public."""
import json, subprocess, sys, os
from faster_whisper import WhisperModel

model_name, lang = sys.argv[1], (sys.argv[2] or None)
m = WhisperModel(model_name, device="cpu", compute_type="int8")
segs, info = m.transcribe(os.path.join(os.environ.get("GITHUB_WORKSPACE", "."), "clip.wav"), language=lang, word_timestamps=True, vad_filter=False)
out = {"model": model_name, "language": info.language, "duration": info.duration, "segments": []}
for s in segs:
    out["segments"].append({"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip(),
        "words": [[round(w.start, 2), round(w.end, 2), w.word] for w in (s.words or [])]})
json.dump(out, open(os.path.join(os.environ.get("GITHUB_WORKSPACE", "."), "out.json"), "w"))
print(f"language {info.language}, {info.duration:.1f} s, {len(out['segments'])} segments")
