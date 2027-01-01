mkdir -p /tmp/o/m; cd /tmp/o
UA="Mozilla/5.0 (compatible; ledgedesk.com research)"
for p in 1 2 3 4 5 6; do curl -sL -m 60 -A "$UA" "https://pdmo.gov.np/category/monthlyreport/?page=$p" -o list$p.html; done
curl -sL -m 60 -A "$UA" "https://pdmo.gov.np/category/monthly-report/" -o list0.html
cat > c.py <<'P'
import re,glob,subprocess,urllib.parse,html
S="https://pdmo.gov.np"; A=["curl","-sL","-m","90","-A","Mozilla/5.0 (compatible; ledgedesk.com research)"]
def get(u): return subprocess.run(A+[u],capture_output=True).stdout
pages={}; pdfs={}
for f in sorted(glob.glob("list*.html")):
    t=open(f,errors="ignore").read()
    for m in re.finditer(r'href="\s*([^"]+?)\s*"[^>]*>(.*?)</a>',t,re.S):
        u,x=m[1],html.unescape(re.sub(r"<[^>]+>|\s+"," ",m[2])).strip()
        if ".pdf" in u.lower(): pdfs[u]=x
        elif "/content/" in u: pages[urllib.parse.urljoin(S,u)]=x
log=open("log2.txt","w")
for u,x in list(pages.items())[:160]:
    log.write(f"PAGE {u} | {x[:100]}\n")
    if not re.search(r"प्रतिवेदन|report|statistic|debt|ऋण|20[78]\d|२०८|MTDS|strategy",x+u,re.I): continue
    t=get(u).decode("utf8","ignore")
    for q in re.findall(r'(?:href|src|data)="\s*([^"]+\.pdf[^"]*)"',t): pdfs.setdefault(q,x)
i=0
for u,x in pdfs.items():
    b=get(urllib.parse.urljoin(S,urllib.parse.quote(urllib.parse.unquote(u),safe=":/?&=%()")))
    if b[:4]!=b"%PDF": log.write(f"BAD {u} | {x}\n"); continue
    open("x.pdf","wb").write(b); t=subprocess.run(["pdftotext","-layout","x.pdf","-"],capture_output=True).stdout.decode("utf8","ignore")
    i+=1; log.write(f"PDF {i} {len(b)} {len(t)} {u} | {x[:90]} | {' '.join(t.split())[:110]}\n")
    if re.search(r"GOVERNMENT DEBT STATISTICS|Debt Liability|Public Debt",t): open(f"m/{i:03}.txt","w").write(u+"\n"+t)
P
python3 c.py; rm -f x.pdf c.py list*.html
cat > w.py <<'P'
import json,urllib.request,urllib.parse
UA={"User-Agent":"ledgedesk.com research"}
def j(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
for k,q in {"rembrandt":"Rembrandt Money Changer 1627 Parable of the Rich Fool","reymerswaele":"Marinus van Reymerswaele tax collectors","matsys":"Quentin Matsys moneylender and his wife","ledger":"Dutch painting account books still life 17th century ledger"}.items():
    d=j("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch="+urllib.parse.quote(q)+"&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1800")
    for n,p in enumerate((d.get("query") or {}).get("pages",{}).values()):
        ii=p["imageinfo"][0]; em=ii.get("extmetadata",{})
        print(k,n,p["title"],ii["width"],ii["height"],em.get("LicenseShortName",{}).get("value"),sep=" | ")
        try:
            b=urllib.request.urlopen(urllib.request.Request(ii.get("thumburl") or ii["url"],headers=UA),timeout=60).read(); open(f"art_{k}_{n}.jpg","wb").write(b)
        except Exception as e: print("  ",e)
P
python3 w.py > art.txt 2>&1; rm w.py
