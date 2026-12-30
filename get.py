import json,urllib.request,urllib.parse,os,time,re
UA={"User-Agent":"LedgeDeskDesignPreview/1.0 (https://ledgedesk.com/about)"}
def get(u,h=UA): return urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=60).read()
Q={"skeleton":"Van Gogh Skull of a Skeleton with Burning Cigarette","chess":"Retzsch Chess Players","rizzio":"Murder of David Rizzio","dyce":"Dyce Francesca da Rimini","grey":"Delaroche Execution of Lady Jane Grey","judithc":"Caravaggio Judith Beheading Holofernes","judithg":"Gentileschi Judith Slaying Holofernes","saturn":"Goya Saturno devorando a su hijo","medusa":"Géricault Raft of the Medusa Louvre","isle":"Böcklin Isle of the Dead Toteninsel","friedrich":"Friedrich Mönch am Meer Monk by the Sea",
"flatiron":"Steichen Flatiron 1904","ambition":"Stieglitz City of Ambition","gottscho":"Gottscho New York City views night skyline","gargoyle":"Gargoyle Notre Dame Chrysler building Gottscho","delano":"Delano FSA kodachrome 1943 locomotive night","highway":"FSA OWI color highway 1942 truck","jack":"Farm Security Administration color transparency storm road","night":"Jack Delano Chicago rail yard night 1943 color","vault":"bank vault door 1910 photograph Library of Congress","whistler":"Whistler Nocturne Black and Gold Falling Rocket","grimshaw":"Atkinson Grimshaw night moonlight docks"}
log=[]
for k,q in Q.items():
    try:
        u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode({"action":"query","format":"json","generator":"search","gsrsearch":q+" filetype:bitmap","gsrnamespace":6,"gsrlimit":6,"prop":"imageinfo","iiprop":"url|size|extmetadata|mime","iiurlwidth":1280})
        ps=sorted(json.loads(get(u))["query"]["pages"].values(),key=lambda p:p["index"])
        n=0
        for p in ps:
            i=p["imageinfo"][0]; m=i["extmetadata"]; lic=m.get("LicenseShortName",{}).get("value","")
            if i["width"]<900 or n>=3 or not re.search("public domain|CC0|No restrictions",lic,re.I): continue
            try: open(f"{k}-{n}.jpg","wb").write(get(i["thumburl"]))
            except Exception as e: log.append([k,"ERR",str(e)]); time.sleep(3); continue
            log.append([f"{k}-{n}",p["title"],lic,i["width"],i["height"],re.sub("<[^>]+>","",m.get("Artist",{}).get("value",""))[:80]]); n+=1; time.sleep(1)
    except Exception as e: log.append([k,"ERR",str(e)])
json.dump(log,open("log.json","w"),indent=1,ensure_ascii=False)
for n in ("wire","pulse"):
    try: open(n+".json","wb").write(get("https://ledgedesk.com/api/"+n))
    except Exception as e: print(n,e)
