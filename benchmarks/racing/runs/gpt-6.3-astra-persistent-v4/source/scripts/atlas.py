from pathlib import Path
import requests,sys,io,zipfile,json,concurrent.futures
from PIL import Image,ImageStat
def download(name):
 url="https://ambientcg.com/get?file="+name+"_2K-JPG.zip"
 path=Path('output/source')/(name+'.zip')
 if not path.exists():
  r=requests.get(url,timeout=30)
  r.raise_for_status()
  path.write_bytes(r.content)
 with zipfile.ZipFile(path) as zp:
  files={n.split('_')[-1].split('.')[0]:n for n in zp.namelist() if n.endswith('.jpg')}
  print(name,files.keys(),flush=True)
  def read(tag):return Image.open(io.BytesIO(zp.read(files[tag])))
  def save(img,ext):img.save('assets/maps/'+name+'-'+ext+'.jpg',quality=95,subsampling=0)
  color=read('Color')
  mask=read('Opacity').convert('L')
  save(mask,'o')
  save(color,'c')
  save(read('NormalGL'),'n')
  rough=read('Roughness').convert('L')
  ao=read('AmbientOcclusion').convert('L') if 'AmbientOcclusion' in files else Image.new('L',rough.size,255)
  save(Image.merge('RGB',[ao,rough,rough]),'a')
  color.putalpha(mask)
  color.thumbnail((396,396))
  return color
names=sys.argv[1:]
sheet=Image.new('RGB',(len(names)*400,400),'#444444')
with concurrent.futures.ThreadPoolExecutor(3) as pool:
 tasks={k:pool.submit(download,k) for k in names}
 for i,(k,t) in enumerate(tasks.items()):
  if t.exception():print(t.exception());continue
  image=t.result()
  sheet.paste(image,(i*400,0),image)
sheet.save('output/atlases.png')
