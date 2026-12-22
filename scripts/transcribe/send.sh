#!/bin/bash
# Claude's side: scripts/transcribe/send.sh <video or audio> [model] [language]
# Prints the transcript with timings and saves it to /tmp/transcript.json.
set -e
REPO=/home/claude/agdesk; R=baibhavsaraf03-sys/agdesk; M=${2:-small}; L=${3:-}; ME=/root/.transcribe_me.key
SRC=$(readlink -f "$1")
[ -f $ME ] || (umask 077; openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out $ME 2>/dev/null)
TO=$(openssl pkey -in $ME -pubout | base64 -w0)
TAG="clip-$(date +%s)"; T=$(mktemp -d); B=/tmp/transcribe-box
[ -d $B/.git ] || git clone -q -b transcribe "$(git -C $REPO remote get-url origin)" $B
git -C $B config user.name "Claude"; git -C $B config user.email "noreply@anthropic.com"
ffmpeg -v error -y -i "$SRC" -vn -ac 1 -ar 16000 -c:a libopus -b:a 32k "$T/a.ogg"
gh api -X POST repos/$R/actions/workflows/transcribe.yml/dispatches -f ref=main -f "inputs[tag]=$TAG" -f "inputs[to]=$TO" -f "inputs[model]=$M" -f "inputs[language]=$L"
for i in $(seq 1 40); do sleep 6; git -C $B pull -q --rebase 2>/dev/null || true; [ -f "$B/inbox/$TAG.pub" ] && break; done
[ -f "$B/inbox/$TAG.pub" ] || { echo "the job never started"; exit 1; }
openssl rand -hex 32 > "$T/k"
openssl pkeyutl -encrypt -pubin -inkey "$B/inbox/$TAG.pub" -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 -in "$T/k" -out "$T/key.enc"
openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -salt -pass file:"$T/k" -in "$T/a.ogg" -out "$T/data.enc"
tar cf "$B/inbox/$TAG.clip" -C "$T" key.enc data.enc
git -C $B add inbox && git -C $B commit -qm "clip $TAG"
for i in 1 2 3 4 5; do git -C $B pull -q --rebase && git -C $B push -q 2>/dev/null && break; sleep 3; done
for i in $(seq 1 200); do
  sleep 10
  git -C $B pull -q --rebase 2>/dev/null || true
  if [ -f "$B/inbox/$TAG.out" ]; then
    tar xf "$B/inbox/$TAG.out" -C "$T"
    openssl pkeyutl -decrypt -inkey $ME -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 -in "$T/key.enc" -out "$T/k2"
    openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -pass file:"$T/k2" -in "$T/data.enc" -out /tmp/transcript.json
    git -C $B rm -q "inbox/$TAG.out" && git -C $B commit -qm "read $TAG" && git -C $B push -q 2>/dev/null || true
    python3 -c "import json;j=json.load(open('/tmp/transcript.json'));print('language',j['language'],round(j['duration'],1),'s');[print(f\"{s['start']:6.1f}-{s['end']:6.1f}  {s['text']}\") for s in j['segments']]"
    exit 0
  fi
  C=$(gh api "repos/$R/actions/workflows/transcribe.yml/runs?per_page=1" --jq '.workflow_runs[0].conclusion')
  [ "$C" = "failure" ] && { echo "the job failed"; exit 1; }
done
echo "timed out"; exit 1
