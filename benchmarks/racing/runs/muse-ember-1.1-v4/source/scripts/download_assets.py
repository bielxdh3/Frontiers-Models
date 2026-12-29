import json, os, urllib.request, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, "assets", "textures")
HDR = os.path.join(ROOT, "assets", "hdri")
os.makedirs(TEX, exist_ok=True); os.makedirs(HDR, exist_ok=True)
def get(url):
    req = urllib.request.Request(url, headers={"User-Agent":"racing-bench/1.0"})
    return urllib.request.urlopen(req, timeout=60).read()
def dl(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        print("skip", path); return
    data = get(url)
    open(path,"wb").write(data)
    print("ok", path, len(data))
manifest=[]
# slug -> (res preference)
textures = {
 "asphalt_track":"2k","coast_sand_02":"1k","damp_sand":"1k","rock_wall_07":"1k",
 "leaves_forest_ground":"1k","forest_ground_04":"1k","cobblestone_pavement":"1k",
 "concrete_pavement":"1k","gravel_road":"1k","clay_roof_tiles":"1k",
 "white_plaster_rough_01":"1k","yellow_plaster":"1k","worn_plaster_wall":"1k",
 "painted_plaster_wall":"1k","old_stone_wall_02":"1k","wood_planks":"1k",
 "brick_wall_04":"1k","grey_roof_tiles":"1k","rock_05":"1k","grass_ground":"1k",
}
maps = ["Diffuse","nor_dx","Rough","AO"]
for slug,res in textures.items():
    try:
        d=json.loads(get(f"https://api.polyhaven.com/files/{slug}"))
    except Exception as e:
        print("FAIL meta",slug,e); continue
    for m in maps:
        node=d.get(m,{})
        # resolutions keys like '2k','1k'
        chosen=None
        for r in [res,"1k","2k","4k"]:
            if r in node and "jpg" in node[r]:
                chosen=node[r]["jpg"]["url"]; used=r; break
        if not chosen:
            print("no map",slug,m); continue
        ext="jpg"
        path=os.path.join(TEX,f"{slug}_{m}_{used}.{ext}")
        try:
            dl(chosen,path); manifest.append({"slug":slug,"map":m,"res":used,"source":chosen,"file":os.path.relpath(path,ROOT)})
        except Exception as e:
            print("FAIL dl",slug,m,e)
for slug in ["venice_sunset","rogland_moonlit_night"]:
    try:
        d=json.loads(get(f"https://api.polyhaven.com/files/{slug}"))
        url=d["hdri"]["2k"]["hdr"]["url"]
        path=os.path.join(HDR,f"{slug}_2k.hdr")
        dl(url,path); manifest.append({"slug":slug,"map":"hdri","res":"2k","source":url,"file":os.path.relpath(path,ROOT)})
    except Exception as e:
        print("FAIL hdri",slug,e)
json.dump(manifest,open(os.path.join(ROOT,"assets","manifest.json"),"w"),indent=2)
print("manifest",len(manifest))
