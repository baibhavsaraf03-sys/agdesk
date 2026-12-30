import json,urllib.request,urllib.parse,os,time,re
UA={"User-Agent":"LedgeDeskDesignPreview/1.0 (https://ledgedesk.com/about)"}
def get(u,h=UA): return urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=60).read()
Q={"isle":"Die Toteninsel Böcklin","saturn":"Goya Saturno devorando","dyce":"William Dyce Francesca","chess":"Die Schachspieler Retzsch","whistler":"Whistler Nocturne Falling Rocket","grimshaw":"John Atkinson Grimshaw","flatiron":"Flatiron Steichen 1904","delano":"Jack Delano 1943 railroad yard Chicago","road":"Dorothea Lange highway New Mexico 1938","cain":"Cain Abel painting","gargoyle":"Stryge Notre-Dame Nègre","vault":"bank vault interior","street":"Fifth Avenue night rain Stieglitz","havana":"Havana harbor 1904 Detroit Publishing","raf":"Harbor moonlight painting Vernet"}
log=[]
for k,q in Q.items():
    try:
        u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode({"action":"query","format":"json","generator":"search","gsrsearch":q+" filetype:bitmap","gsrnamespace":6,"gsrlimit":10,"prop":"imageinfo","iiprop":"url|size|extmetadata|mime","iiurlwidth":1280})
        d={}
        for w in (0,8,20,40):
            time.sleep(3+w)
            try: d=json.loads(get(u))
            except Exception as e: d={"error":str(e)}
            if "query" in d: break
        if "query" not in d: raise Exception(json.dumps(d)[:300])
        ps=sorted(d["query"]["pages"].values(),key=lambda p:p["index"])
        n=0
        for p in ps:
            i=p["imageinfo"][0]; m=i["extmetadata"]; lic=m.get("LicenseShortName",{}).get("value","")
            if i["width"]<900 or n>=4 or not re.search("public domain|CC0|No restrictions",lic,re.I): continue
            try: open(f"{k}-{n}.jpg","wb").write(get(i["thumburl"]))
            except Exception as e: log.append([k,"ERR",str(e)]); time.sleep(3); continue
            log.append([f"{k}-{n}",p["title"],lic,i["width"],i["height"],re.sub("<[^>]+>","",m.get("Artist",{}).get("value",""))[:80]]); n+=1; time.sleep(1)
    except Exception as e: log.append([k,"ERR",str(e)])
json.dump(log,open("log3.json","w"),indent=1,ensure_ascii=False)
for n in ("wire","pulse"):
    try: open(n+".json","wb").write(get("https://ledgedesk.com/api/"+n))
    except Exception as e: print(n,e)
