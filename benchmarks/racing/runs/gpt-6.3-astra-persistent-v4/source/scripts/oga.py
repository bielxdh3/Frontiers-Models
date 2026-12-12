from sounds import *
def search(q):
 doc=fetch('oga-'+q.replace(' ','-')+'.html','https://opengameart.org/art-search-advanced',{'keys':q,'field_art_type_tid[]':13,'field_art_licenses_tid[]':4})
 if q=='skid':
  for pat in ('CC0','Sound Effect'):
   i=doc.find('>'+pat)
   print(doc[i-220:i+110] if i>0 else 'missing '+pat)
 hits=list(dict.fromkeys(re.findall(r'href="(?:https://opengameart.org)?/content/([a-z0-9\-]+)"',doc)))
 print(q,hits[:22],flush=True)
def page(name):
 doc=fetch('oga-'+name+'.page','https://opengameart.org/content/'+name)
 cc=bool(re.search('creativecommons.org/publicdomain/zero/1.0',doc))
 files=list(dict.fromkeys(re.findall(r'href="(https://opengameart.org/sites/default/files/[^"]+\.(?:wav|ogg|mp3|flac|zip|7z))"',doc)))
 print(name,cc,[(i,f.split('/')[-1]) for i,f in enumerate(files)][:12],flush=True)
 if cc:
   (out/('oga-'+name+'.json')).write_text(json.dumps(dict(web='https://opengameart.org/content/'+name,files=files,license='https://creativecommons.org/publicdomain/zero/1.0/')))
 return cc,files
def task(q):
 try:
  if q.startswith('@'):
   name=q[1:].split(':')[0]
   cc,files=page(name)
   if ':' in q and cc:
    for j in q.split(':')[1:]:
     url=files[int(j)];p=out/url.split('/')[-1]
     if not p.exists():
      r=requests.get(url,timeout=25)
      r.raise_for_status();p.write_bytes(r.content)
  else:search(q)
 except Exception as e:print(q,str(e)[:156])
with ThreadPoolExecutor(2) as pool:list(pool.map(task,sys.argv[1:]))
