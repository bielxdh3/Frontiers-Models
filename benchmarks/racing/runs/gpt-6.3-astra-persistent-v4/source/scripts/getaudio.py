from sounds import *
import subprocess
catalog={}
for p in out.glob('query-*.json'):catalog.update(json.loads(p.read_text()))
def metadata(key):
 path,title=catalog[key]
 page=fetch(key+'.html','https://freesound.org'+path)
 if not re.search(r'creativecommons.org/publicdomain/zero/1.0',page):
  print(key,'no CC0 indication');return
 desc=re.search(r'<meta (?:property="og:description"|name="description") content="([^"]*)"',page)
 desc=html.unescape(desc.group(1)) if desc else ''
 url=re.search(r'https://cdn.freesound.org/previews/\d+/'+key+r'_\d+-hq.(?:mp3|ogg)',page)
 length=re.search(r'data-duration="([^"]*)"',page)
 if not url:
  print(key,"no hq URL");return
 m=dict(id=key,title=title,web='https://freesound.org'+path,desc=desc,url=url.group(),license="https://creativecommons.org/publicdomain/zero/1.0/")
 print(key,title[:47],length.group(1) if length else '',desc[:174],flush=True)
 (out/(key+'.json')).write_text(json.dumps(m))
 return m
def process(q):
 key=q.lstrip('+')
 p=out/(key+'.json')
 if p.exists(): m=json.loads(p.read_text())
 else:m=metadata(key)
 if m and q.startswith('+'):
   local=out/(key+'.'+m['url'].split('.')[-1])
   if not local.exists():
    resp=requests.get(m['url'],timeout=30)
    resp.raise_for_status();local.write_bytes(resp.content)
   print(key,'downloaded',local.stat().st_size)
if __name__=='__main__':
 with ThreadPoolExecutor(2) as pool:list(pool.map(process,sys.argv[1:]))
