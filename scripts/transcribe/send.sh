#!/bin/bash
# Claude's side: ./send.sh <video or audio> [model] [language]. Prints the transcript with timings.
set -e
R=baibhavsaraf03-sys/agdesk; KEY=$(cat /root/.transcribe_key); M=${2:-small}; L=${3:-}
N="clip-$(date +%s).enc"; T=$(mktemp -d)
ffmpeg -v error -y -i "$1" -vn -ac 1 -ar 16000 -c:a libopus -b:a 32k "$T/a.ogg"
KEY=$KEY openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:KEY -in "$T/a.ogg" -out "$T/$N"
gh release view transcribe-inbox -R $R >/dev/null 2>&1 || gh release create transcribe-inbox -R $R --prerelease --title "Transcribe inbox" --notes "Encrypted clips for the Transcribe workflow. Nothing here is readable." >/dev/null
gh release upload transcribe-inbox "$T/$N" -R $R --clobber
gh api -X POST repos/$R/actions/workflows/transcribe.yml/dispatches -f ref=main -f "inputs[asset]=$N" -f "inputs[model]=$M" -f "inputs[language]=$L"
OUT="${N%.enc}.txt.enc"
for i in $(seq 1 160); do
  sleep 15
  if gh release download transcribe-inbox -R $R -p "$OUT" -D "$T" 2>/dev/null; then
    KEY=$KEY openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:KEY -in "$T/$OUT" -out "$T/out.json"
    gh release delete-asset transcribe-inbox "$OUT" -R $R -y >/dev/null
    cp "$T/out.json" /tmp/transcript.json
    python3 -c "import json;j=json.load(open('/tmp/transcript.json'));print('language',j['language'],round(j['duration'],1),'s');[print(f\"{s['start']:6.1f}-{s['end']:6.1f}  {s['text']}\") for s in j['segments']]"
    exit 0
  fi
  R2=$(gh api "repos/$R/actions/workflows/transcribe.yml/runs?per_page=1" --jq '.workflow_runs[0].conclusion')
  [ "$R2" = "failure" ] && { echo "workflow failed"; exit 1; }
done
echo "timed out"; exit 1
