"""Extract steady recorded periods and make clickless, level-matched loops."""
import soundfile as sf, numpy as np, json,sys
from scipy.signal import butter, sosfilt, resample_poly, correlate
from pathlib import Path
from math import gcd
src=Path('output/audio')
dest=Path('assets/audio')
rate=44100
manifest=Path('scripts/samples.json')
meta=json.loads(manifest.read_text()) if manifest.exists() else {}
def extract(key,record,start=0,duration=2,lo=25,hi=12400,loop=True,level=.186):
    if type(record)==int:
        info=json.loads((src/(str(record)+'.json')).read_text())
        name=info['url'].split('/')[-1]
        audioFile=src/(str(record)+'.'+name.split('.')[-1])
    else:
        name='pings_and_scrapes.7z' if record.startswith('pings and scrapes') else '%5Bkdd%5DDifferentSteps_0.zip' if record in ['gravel.ogg','leaves02.ogg','stone01.ogg'] else record
        info=next(m for m in (json.loads(p.read_text()) for p in src.glob('oga-*.json')) if any(u.endswith('/'+name) for u in m['files']))
        audioFile=src/record
    assert 'publicdomain/zero' in info['license']
    with sf.SoundFile(audioFile) as f:
        sr=f.samplerate
        f.seek(int(start*sr))
        samples=f.read(int(sr*duration))
    if samples.ndim==2:samples=samples.mean(1)
    if sr!=rate:
        factor=gcd(rate,sr)
        samples=resample_poly(samples,rate//factor,sr//factor)
    samples=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=rate,output='sos'),samples)
    samples-=np.mean(samples)
    length=len(samples)
    if loop:
        # Correlate the head against the last 14 percent and overlap at
        # the closest phase. The join to the remaining head is contiguous.
        size=min(6000,length//6)
        last=min(length//6,4800)
        score=correlate(samples[-size-last:],samples[:size],mode='valid',method='fft')
        tail=length-size-last+int(np.argmax(score))
        w=.5-.5*np.cos(np.linspace(0,np.pi,size))
        join=samples[tail:tail+size]*(1.-w)+samples[:size]*w
        samples=np.concatenate([samples[size:tail],join])
    else:
        n=min(770,length//7)
        samples[:n]*=np.linspace(0,1,n)**.35
        samples[-n:]*=np.linspace(1,0,n)
    rms=np.sqrt((samples**2).mean())
    samples=samples*min(.91/np.max(np.abs(samples)),level/rms)
    sf.write(dest/(key+'.wav'),samples,rate,subtype='PCM_16')
    meta[key]={'source':info['web'],'license':info['license'],'recording':name if type(record)==int or name==record else name+' / '+record,'at':start,'seconds':round(length/rate,5),'loop':loop,'length':len(samples),'peak_dbfs':round(20*np.log10(max(abs(samples))),2)}
    print(key,record,round(len(samples)/rate,3),meta[key]['peak_dbfs'])
def motors():
    for key,id,start,duration in [('idle',779214,52.46,3.76),('low',401556,.09,1.94),('cruise',779214,102.75,3.99),('mid',779214,155.75,4.55),('load',669622,27.62,2.29),('red',181161,37.76,1.42)]:
        extract(key,id,start,duration,37 if key!='idle' else 21,10500)
    extract('idleOff',779214,61.62,3.29,24,5930)
    extract('rollOff',779214,110.1,3.55,43,4300)
    extract('highOff',779214,166.265,3.04,55,4860)
    extract('sportOff',669622,17.5,2.75,71,6210)
    extract('sportIdle',865228,2.1,2.76,46,8690)
if __name__=='__main__':
    if not sys.argv[1:]:motors()
    else:
        for params in json.loads(Path(sys.argv[1]).read_text()):extract(*params)
    manifest.write_text(json.dumps(meta,indent=2))
