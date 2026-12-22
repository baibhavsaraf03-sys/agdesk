#!/bin/bash
# Claude's side: scripts/transcribe/send.sh <video or audio> [model] [language]
# Prints the transcript with timings and saves it to /tmp/transcript.json.
set -e
R=baibhavsaraf03-sys/agdesk; M=${2:-small}; L=${3:-}; ME=/root/.transcribe_me.key
[ -f $ME ] || (umask 077; openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out $ME 2>/dev/null)
TO=$(openssl pkey -in $ME -pubout | base64 -w0)
TAG="clip-$(date +%s)"; T=$(mktemp -d); cd "$T"
ffmpeg -v error -y -i "$1" -vn -ac 1 -ar 16000 -c:a libopus -b:a 32k a.ogg
gh release view transcribe-inbox -R $R >/dev/null 2>&1 || gh release create transcribe-inbox -R $R --prerelease --title "Transcribe inbox" --notes "Encrypted working files for the Transcribe workflow. Nothing here is readable." >/dev/null
gh api -X POST repos/$R/actions/workflows/transcribe.yml/dispatches -f ref=main -f "inputs[tag]=$TAG" -f "inputs[to]=$TO" -f "inputs[model]=$M" -f "inputs[language]=$L"
for i in $(seq 1 40); do sleep 6; gh release download transcribe-inbox -R $R -p "$TAG.pub" 2>/dev/null && break; done
[ -f "$TAG.pub" ] || { echo "the job never started"; exit 1; }
openssl rand -hex 32 > k
openssl pkeyutl -encrypt -pubin -inkey "$TAG.pub" -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 -in k -out key.enc
openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -pass file:k -in a.ogg -out data.enc
tar cf "$TAG.clip" key.enc data.enc
gh release upload transcribe-inbox "$TAG.clip" -R $R --clobber
rm -f key.enc data.enc
for i in $(seq 1 200); do
  sleep 10
  if gh release download transcribe-inbox -R $R -p "$TAG.out" 2>/dev/null; then
    gh release delete-asset transcribe-inbox "$TAG.out" -R $R -y >/dev/null
    tar xf "$TAG.out"
    openssl pkeyutl -decrypt -inkey $ME -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 -in key.enc -out k2
    openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -pass file:k2 -in data.enc -out /tmp/transcript.json
    python3 -c "import json;j=json.load(open('/tmp/transcript.json'));print('language',j['language'],round(j['duration'],1),'s');[print(f\"{s['start']:6.1f}-{s['end']:6.1f}  {s['text']}\") for s in j['segments']]"
    exit 0
  fi
  C=$(gh api "repos/$R/actions/workflows/transcribe.yml/runs?per_page=1" --jq '.workflow_runs[0].conclusion')
  [ "$C" = "failure" ] && { echo "the job failed"; exit 1; }
done
echo "timed out"; exit 1
