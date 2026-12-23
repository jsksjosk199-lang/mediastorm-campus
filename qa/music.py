"""Original instrumental for the walkthrough. 36 bars, 125 video frames each.
Run from project root with "python qa/music.py path/to/score.wav".
The music uses only oscillators, generated filtered noise and impulse responses.
"""
import os
os.environ.update(OMP_NUM_THREADS="1",OPENBLAS_NUM_THREADS="1",MKL_NUM_THREADS="1")
import sys, math
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, oaconvolve

SR=48000
N=75*SR
bar=125/60
beat=bar/4
rnd=np.random.default_rng(6167)
PI=math.pi
beatkit=np.zeros((N,2),'f')
chords=np.zeros_like(beatkit)
bass=np.zeros_like(beatkit)
colour=np.zeros_like(beatkit)

def put(track,at,a,pan=0):
    i=round(SR*at)
    n=min(len(a),N-i)
    if n<=0:return
    if i<0:
        a=a[-i:]
        n+=i
        i=0
    side=(pan+1)*PI/4
    track[i:i+n,0]+=a[:n]*math.cos(side)
    track[i:i+n,1]+=a[:n]*math.sin(side)

def span(d):
    return np.arange(round(SR*d))/SR

def adsr(t,attack,decay,release):
    return (1-np.exp(-t/attack))*np.exp(-t/decay)*np.clip((t[-1]-t)/release,0,1)**1.45

def note(n):
    return 440*2**((n-69)/12)

def filtered(a,freq,kind='bandpass',order=2):
    return sosfilt(butter(order,freq,kind,fs=SR,output='sos'),a,axis=0)

def keys(at,n,d,v,p=0,damp=1):
    # FM tine with its short mechanical transient
    t=span(d)
    w=2*PI*note(n)*t
    env=adsr(t,.004,max(d*.692,.32)*damp,min(.29,d*.57))
    mod=.711*np.sin(2.003*w)*np.exp(-9*t)
    main=np.sin(w+mod)+np.sin(1.0017*w+.051)*.376+np.sin(2*w+.11)*.116
    tine=np.sin(4.006*w+mod)*.063*np.exp(-17*t)+np.sin(7.02*w)*.041*np.exp(-24*t)
    put(chords,at,(main+tine)*env*v,p)

def pluck(at,n,d,v,p):
    t=span(d)
    w=2*PI*note(n)*t
    env=adsr(t,.002,.215,d*.38)
    a=(np.sin(w+.41*np.sin(3.014*w)*np.exp(-17*t))+.17*np.sin(w*1.992)+.12*np.sin(w*2.002)+.043*np.sin(4.007*w))
    put(colour,at,a*v*env,p)
    put(colour,at+beat*.75,a*v*.183*env,-p*.97)
    put(colour,at+beat*1.5,a*v*.082*env,p*.727)

def low(at,n,d,amp):
    t=span(d)
    w=2*PI*note(n)*(t+.0032*(1-np.exp(-t/.013)))
    a=np.sin(w)+.372*np.sin(2*w+.049)+.13*np.sin(3.009*w)+.058*np.sin(5*w)*np.exp(-t*17)
    put(bass,at,np.tanh(a*1.12)*adsr(t,.01,.776,min(.126,d*.474))*amp)

def kick(at,v):
    t=span(.315)
    w=2*PI*(54*t+4.38*(1-np.exp(-42*t))+.24*(1-np.exp(-280*t)))
    tick=.11*filtered(rnd.normal(size=len(t)),[2250,5700])*np.exp(-189*t)
    a=(np.sin(w)+tick)*adsr(t,.00116,.091,.061)
    put(beatkit,at,a*v)

def hat(at,v,p,openhat=False):
    t=span(.264 if openhat else .117)
    metal=filtered(rnd.normal(size=len(t)),[7040,14300],order=3)
    a=(metal+.114*np.sin(t*27343)*np.sin(t*48403))*adsr(t,.001,.066 if openhat else .024,.07)
    put(beatkit,at,a*v,p)

def snare(at,v):
    t=span(.229)
    a=filtered(rnd.normal(size=len(t)),[1180,8221])
    noise=a*adsr(t,.002,.067,.04)
    crack=np.sin(2*PI*(t*198+.42*(1-np.exp(-36*t))))*adsr(t,.001,.038,.12)
    put(beatkit,at,(noise+.74*crack)*v,-.09)
    put(beatkit,at+.013,noise*.382*v,.22)
    put(beatkit,at+.024,noise*.18*v,.32)

def brush(at,d,v):
    t=span(d)
    a=filtered(rnd.normal(size=len(t)),[719,9286])
    u=t/d
    env=np.maximum(0,np.sin(PI*u**1.74))**4
    put(colour,at-d*.826,a*env*v,-.54)
    put(colour,at-d*.821,a*env*v*.748,.53)

# Major 9th, minor 7th and suspended voicings. Shorter, thinner phrases during speech.
harmony=[
    (38,[50,57,61,64,66]),(33,[49,52,59,64,69]),
    (35,[50,54,57,61,66]),(31,[47,50,54,57,62]),
    (40,[52,55,59,62,66]),(33,[50,52,57,59,64]),
    (30,[49,52,57,62,64]),(31,[50,54,57,59,66])]
order=[0,1,2,3,0,1,2,3,0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7,2,3,0,5,4,5,6,7,0,1,3,0]
motifs=[
    [(0,74),(.76,76),(1.52,69),(2.87,66)],
    [(.49,64),(1.254,69),(2.5,73),(3.261,71)],
    [(.49,66),(1,62),(1.51,66),(3,69)],
    [(.33,71),(1.5,69),(2.52,66),(3.485,62)]]
for k,ch in enumerate(order):
    root,stack=harmony[ch]
    measure=k*bar
    skinny=k in [0,1,2,3,12,13,16,20,22,23,26,34,35]
    soft=k in [2,3,23,26,27,35]
    for j,n in enumerate(stack):
        delay=.009*j+.005*rnd.random()
        velocity=(1-.067*j)*(.163 if skinny else .142)*rnd.uniform(.9,1.04)
        keys(measure+.023+delay,n,bar*.941,velocity,(j-2)*.211)
        if k in [8,11,15,17,18,24,25,28,29,30,31,32,33] and j>1:
            keys(measure+beat*2.793+.005*j,n,beat*.617,.074,-(j-1)*.187,.748)
    if k<4 or k in (7,9,15,19,22,24,30,31,32,33):
        for j,(offset,n) in enumerate(motifs[k%4]):
            if soft and j>0:continue
            pluck(measure+beat*offset,n,.69 if j==0 else .41,.101 if k>2 else .138,.28 if j%2 else -.315)
    if k not in [1,2,3,23,26]:
        low(measure+.02,root,beat*(1.225 if not skinny else 2.79),.412)
        if not skinny:
            for offset,n,d in [(1.47,root+12,.416),(2.195,root,1.287),(3.497,root+7,.251)]:
                low(measure+beat*offset,n,beat*d,.24 if offset>3 else .324)
    if k in [2,3,35]:continue
    if k>1:
        kick(measure,.586 if not soft else .413)
        if not skinny:
            kick(measure+beat*(2.474 if k%4==3 else 2),.469)
            if k%4==1:kick(measure+beat*3.48,.302)
        if not soft:
            for offset in ([3] if skinny else [1,3]):
                snare(measure+beat*offset+.017,.182 if not skinny else .127)
    if not soft:
        for i in range(8):
            if (skinny or k<4) and i%2==0:continue
            hat(measure+i*beat/2+(.013 if i%2 else 0),(.081 if i%2 else .041)*rnd.uniform(.83,1.073),(-1 if i%2 else 1)*.256,openhat=(k%4==3 and i==7))
            if not skinny and i in [2,6]:
                hat(measure+i*beat/2+.156,.032,.456)

for mark in [490,812,982,1542,2567,3038,3550,3860,4203]:
    brush(mark/60,.451,.023)
for off,key in [(0,69),(.061,74),(.135,78)]:
    pluck(73.216+off,key,1.452,.179,-.27+off*4.565)

dry=np.zeros_like(beatkit)
for c in range(2):
    t=span(1.3)
    impulse=filtered(rnd.normal(size=len(t)),[310,6200])*np.exp(-5*t)
    impulse[:1166]=0
    impulse=impulse/np.linalg.norm(impulse)
    wet=oaconvolve(chords[:,c]+colour[:,c],impulse)[:N]
    dry[:,c]=chords[:,c]+colour[:,c]+beatkit[:,c]+bass[:,c]+.155*wet
a=filtered(dry,31,'highpass')
n=np.arange(N)/SR
# Let the slide, its landing, and the mechanical shutter stand out.
levels=np.interp(n,[0,.021,3.63,4.6,6.96,7.892,8.34,24.91,25.55,31.912,33.3,33.62,36,40.84,42.61,46.12,50.19,53.91,57.5,58.37,64.012,64.91,69.16,71.93,73.091,74.264,74.98],[0,.8,.78,.45,.23,.462,.98,.97,.77,.821,.59,.816,.79,.777,.923,.749,.73,.847,.764,1.082,1.017,.72,.76,.611,1,1,0])
a=np.tanh(a*1.176)*levels[:,None]
a*=.856/np.max(np.abs(a))
path=Path(sys.argv[1] if len(sys.argv)>1 else 'visuals/instrumental.wav')
path.parent.mkdir(parents=True,exist_ok=True)
sf.write(path,a,SR,subtype='PCM_24')
print('Score',len(a),'samples, RMS',20*np.log10(np.sqrt((a*a).mean())))
