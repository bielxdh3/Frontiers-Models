"""Build-time fetcher for permitted Poly Haven photo textures and skies.
The installed game and verification do not need Python or network assets.
"""
import requests, hashlib, sys, pathlib, json, concurrent.futures
from pathlib import Path
from PIL import Image
from io import BytesIO
cache=Path('output/source')
cache.mkdir(exist_ok=True,parents=True)
def fetch(url):
    assert url.split('/')[2] in ['api.polyhaven.com','dl.polyhaven.org','dl.polyhaven.com']
    r=requests.get(url,headers={'User-Agent':'CalaDOro 1.0 PBR asset client'},timeout=45)
    r.raise_for_status()
    return r.content
def get(arg):
    kind,name,sz=arg.split(':')
    sky=kind=='sky'
    info=cache/(name+'.meta')
    if not info.exists():info.write_bytes(fetch('https://api.polyhaven.com/files/'+name))
    data=json.loads(info.read_text())
    sources={}
    for channel in (['hdri'] if sky else ['Diffuse','nor_gl','arm' if 'arm' in data else 'Rough']):
        available=data[channel][sz]
        f=available['hdr' if sky else 'jpg' if 'jpg' in available else 'png']
        file=Path('assets/sky/'+name+'.hdr') if sky else Path('assets/maps/'+kind+'-'+{'Diffuse':'c','nor_gl':'n','arm':'a','Rough':'a'}[channel]+'.jpg')
        src=cache/Path(f['url']).name
        if not src.exists():
            blob=fetch(f['url'])
            assert hashlib.md5(blob).hexdigest()==f['md5']
            src.write_bytes(blob)
        if src.suffix.lower()=='.png':
            Image.open(src).convert('RGB').save(file,quality=96,subsampling=0)
        else:file.write_bytes(src.read_bytes())
        sources[file.name]=f['url']
    print(arg,[(k,v.split('/')[-1]) for k,v in sources.items()],flush=True)
    return dict(key=name if sky else kind,source='https://polyhaven.com/a/'+name,res=sz,files=sources)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as ex:
        jobs=[ex.submit(get,k) for k in sys.argv[1:]]
        for j in jobs:
            if j.exception():print(j.exception(),flush=True);continue
            p=Path('scripts/photography.json')
            obj=json.loads(p.read_text()) if p.exists() else {}
            entry=j.result()
            obj[entry['key']]=entry
            p.write_text(json.dumps(obj,indent=2))
