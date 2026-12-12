from pathlib import Path
import numpy as np, soundfile as sf,sys
from scipy.signal import find_peaks
for name in sys.argv[1:]:
 p=next((p for p in Path('output/audio').glob(name+'.*') if p.suffix in ('.mp3','.ogg')),None)
 if not p:continue
 a,sr=sf.read(p)
 print(p,sr,a.shape,len(a)/sr)
 if a.ndim>1:a=a.mean(1)
 peaks=[]
 for t in range(int(len(a)/sr)):
  x=a[t*sr:(t+1)*sr];spectrum=abs(np.fft.rfft(x*np.hanning(sr)))[:801]
  freq=find_peaks(spectrum,distance=10)[0];order=sorted([f for f in freq if f>20],key=lambda f:-spectrum[f])[:5]
  peaks.append(' '.join(str(f) for f in order))
 print('Top harmonics by second')
 for n in range(0,len(peaks),10):
  print(n,' '.join(x.split()[0] if x else '-' for x in peaks[n:n+10]),' | ',peaks[n])
