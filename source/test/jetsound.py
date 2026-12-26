import numpy as np
from numpy.fft import rfft,rfftfreq
def aw(f):
    f=np.maximum(f,1.);r=(12194**2*f**4)/((f**2+20.6**2)*np.sqrt((f**2+107.7**2)*(f**2+737.9**2))*(f**2+12194**2));return r*1.2589
for n in('old','new'):
    x=np.fromfile(f'/tmp/jet_{n}.raw',np.int16).reshape(-1,2)[:,0]/32767.
    print(n)
    for lab,a,b in(('hover',1,3),('weak',5,7),('strong start',8.1,9),('strong held',11,14),('taps',15,18.5),('silence',14.7,15)):
        s=x[int(a*44100):int(b*44100)];N=8192;w=np.hanning(N);P=np.mean([np.abs(rfft(s[i:i+N]*w))**2 for i in range(0,max(1,len(s)-N),N//2)],0);f=rfftfreq(N,1/44100);W=aw(f)**2
        A=10*np.log10((P*W).sum()/(N*N*.375/2)+1e-12);rm=20*np.log10(np.sqrt((s**2).mean())+1e-9);cen=(P*W*f).sum()/((P*W).sum()+1e-20);hi=10*np.log10((P*W)[f>3000].sum()/(P*W).sum()+1e-9)
        k=np.convolve(P,np.ones(41)/41,'same');m=(f>150)&(f<9000);i=np.argmax((P/(k+1e-15))[m]);pk=10*np.log10((P/(k+1e-15))[m][i])
        env=np.sqrt(np.convolve(s**2,np.ones(2205)/2205,'valid')[::441]);
        band=[10*np.log10((P*W)[(f>=lo)&(f<hi2)].sum()/(P*W).sum()+1e-9) for lo,hi2 in((0,150),(150,400),(400,1000),(1000,2500),(2500,6000),(6000,20000))]
        print(f'  {lab:13s} rms {rm:6.1f}  dBA {A:6.1f}  centroidA {cen:6.0f}  >3k {hi:5.1f}  tone {pk:4.1f} dB @{f[m][i]:.0f}  wander {20*np.log10(env.std()/env.mean()+1e-9):.1f}  bands',' '.join('%5.0f'%q for q in band))
