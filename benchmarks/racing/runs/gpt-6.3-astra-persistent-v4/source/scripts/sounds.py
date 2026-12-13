from pathlib import Path
import sys, requests, re, html, json
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
out=Path('output/audio')
def fetch(key,url,params=None):
 path=out/key
 if not path.exists():
  r=requests.get(url,params=params,timeout=20)
  r.raise_for_status()
  path.write_bytes(r.content)
 return path.read_text(encoding='utf8')
def lookup(q):
 query=q.split('#')
 params={'q':query[0],'f':'license:"Creative Commons 0"','page':query[-1] if len(query)>1 else 1}
 doc=fetch('query-'+q.replace(' ','-')+'.html','https://freesound.org/search/',params)
 rows=list(dict.fromkeys(re.findall(r'/people/[^/ <>"]+/sounds/\d+/',doc)))
 data={}
 for row in rows:
  key=row.rstrip('/').split('/')[-1]
  m=re.search('href="'+re.escape(row)+'"[^>]*>(.*?)</a>',doc,re.S)
  if m:
   data[key]=(row,' '.join(html.unescape(re.sub('<[^>]*>',' ',m.group(1))).split())[:83])
 path=out/('query-'+q.replace(' ','-')+'.json')
 path.write_text(json.dumps(data))
 print(q,'hits',len(rows),'; '.join(k+' '+v[1] for k,v in data.items())[:1220])
 if rows and q=='rpm':print(doc[doc.find(rows[0])-170:doc.find(rows[0])+540])
 return rows
if __name__=='__main__':
 with ThreadPoolExecutor(2) as pool:list(pool.map(lookup,sys.argv[1:]))
