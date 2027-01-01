mkdir -p /tmp/o/m; cd /tmp/o
cat > /tmp/c.py <<'P'
import re,subprocess,urllib.parse,html,os
S="https://pdmo.gov.np"
def get(u): return subprocess.run(["curl","-sL","-m","90","-A","Mozilla/5.0 (compatible; ledgedesk.com research)",u],capture_output=True).stdout
log=open("/tmp/o/log2.txt","w"); i=0; seen=set()
for p in ["monthlyrepo","debtmonthlyrepo","debtqtyrepo","debtannualrepo","debtrepo","bulletin","debtsteategy"]:
    t=get(f"{S}/pages/{p}/").decode("utf8","ignore"); open(f"/tmp/o/{p}.html","w").write(t)
    for m in re.finditer(r"""https?://[a-z.]*gov\.np/media[^"'<>]*?\.pdf""",t):
        u=m[0]
        if u in seen: continue
        seen.add(u); near=re.sub(r"<[^>]+>|\s+"," ",t[max(0,m.start()-500):m.start()])[-110:]
        b=get(urllib.parse.quote(urllib.parse.unquote(html.unescape(u)),safe=":/?&=%()"))
        if b[:4]!=b"%PDF": log.write(f"BAD {p} {u}\n"); continue
        open("/tmp/x.pdf","wb").write(b); x=subprocess.run(["pdftotext","-layout","/tmp/x.pdf","-"],capture_output=True).stdout.decode("utf8","ignore")
        i+=1; log.write(f"PDF {i} {p} {len(x)} {u} | {' '.join(x.split())[:120]}\n"); open(f"/tmp/o/m/{i:03}_{p}.txt","w").write(u+"\n"+x)
P
python3 /tmp/c.py
