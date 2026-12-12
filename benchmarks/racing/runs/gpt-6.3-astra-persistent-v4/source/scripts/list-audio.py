from pathlib import Path
import soundfile as sf, re,zipfile
p=Path('output/audio')
for f in p.iterdir():
 if f.suffix in ('.ogg','.flac','.wav'):
    try:print(f.name,round(sf.info(f).duration,2))
    except Exception as e:print(e)
 if f.suffix=='.zip':
    with zipfile.ZipFile(f) as z:print(f.name,z.namelist()[:7])
 if f.suffix=='.page' and f.name.startswith(('oga-metal-interactions','oga-31-')):
    print(f.name,re.findall('href="(https://opengameart.org/sites/default/files/[^"]+)"',f.read_text(encoding='utf8'))[:4])
