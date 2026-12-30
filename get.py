import json,urllib.request,urllib.parse,os,time,re
UA={"User-Agent":"LedgeDeskDesignPreview/1.0 (https://ledgedesk.com/about)"}
def get(u,h=UA): return urllib.request.urlopen(urllib.request.Request(u,headers=h),timeout=60).read()
Q={"chess":"Retzsch Schachspieler","chessb":"Moritz Retzsch chess","dyce":"Dyce Francesca Rimini","judithg":"Gentileschi Judith Holofernes Uffizi","saturn":"Goya Saturno Prado","isle":"Böcklin Toteninsel","isleb":"Isle of the Dead Böcklin","flatiron":"Steichen Flatiron","ambition":"Stieglitz New York night","skyline":"Gottscho New York skyline","chrysler":"Chrysler Building 1930s night","delano":"Jack Delano Chicago rail yard","kodachrome":"Kodachrome 1942 road Office of War Information","palmer":"Alfred Palmer 1942 color aircraft","storm":"storm dust road Rothstein","highway":"highway U.S. Farm Security Administration","whistler":"Whistler Nocturne Black Gold","grimshaw":"Grimshaw moonlight","vault":"bank vault door","diner":"FSA night street neon 1940","cain":"Cain and Abel painting Titian","gothic":"gargoyle Notre-Dame Paris black and white","rain":"Coburn New York 1910"}
log=[]
for k,q in Q.items():
    try:
        u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode({"action":"query","format":"json","generator":"search","gsrsearch":q+" filetype:bitmap","gsrnamespace":6,"gsrlimit":10,"prop":"imageinfo","iiprop":"url|size|extmetadata|mime","iiurlwidth":1280})
        ps=sorted(json.loads(get(u))["query"]["pages"].values(),key=lambda p:p["index"])
        n=0
        for p in ps:
            i=p["imageinfo"][0]; m=i["extmetadata"]; lic=m.get("LicenseShortName",{}).get("value","")
            if i["width"]<900 or n>=4 or not re.search("public domain|CC0|No restrictions",lic,re.I): continue
            try: open(f"{k}-{n}.jpg","wb").write(get(i["thumburl"]))
            except Exception as e: log.append([k,"ERR",str(e)]); time.sleep(3); continue
            log.append([f"{k}-{n}",p["title"],lic,i["width"],i["height"],re.sub("<[^>]+>","",m.get("Artist",{}).get("value",""))[:80]]); n+=1; time.sleep(1)
    except Exception as e: log.append([k,"ERR",str(e)])
json.dump(log,open("log2.json","w"),indent=1,ensure_ascii=False)
for n in ("wire","pulse"):
    try: open(n+".json","wb").write(get("https://ledgedesk.com/api/"+n))
    except Exception as e: print(n,e)
