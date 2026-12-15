"""Courts of Light / 光落庭间. Original, deterministic offline score. Python 3.10+, NumPy, SciPy."""
from pathlib import Path
import json, wave
import numpy as np
from scipy import signal
BASE = Path(__file__).resolve().parent
rng = np.random.default_rng(20261215)
FS, SEC = 48000, 60
N, BEAT = FS*SEC, 60./96
TAU = 2*np.pi
def lin(db): return 10.**(db/20.)
def db(a): return 20.*np.log10(np.maximum(1e-12,a))
def rms(a): return np.sqrt(np.mean(a*a)+1.e-25)
def hz(m): return 440.*2**((m-69)/12)
def clock(s): return np.arange(round(s*FS))/FS
def smooth(x): return 0.5-0.5*np.cos(np.pi*np.clip(x,0,1))
def noise(n): return rng.standard_normal(n)
def filt(x, c, mode='low', n=2):
    return signal.sosfilt(signal.butter(n,c,mode,fs=FS,output='sos'),x,axis=0)
def alloc(): return np.zeros((N,2),dtype=float)
buses={key:alloc() for key in ('keys','wood','strings','bass','kit','air')}
def place(bus, when, x, pan, gain, cue=0, sh=0):
    # gain is the approximate RMS of each channel for a centred source
    start=round((when*BEAT + sh)*FS)
    stop=min(N,start+len(x))
    if start>=stop or stop<=0: return
    k=lin(gain)/rms(x[:round(cue*FS)] if cue else x)
    if x.ndim==1: x=x[:,None]
    amp=k*np.array([np.sqrt(1-pan),np.sqrt(1+pan)])
    buses[bus][max(0,start):stop]+=x[max(-start,0):stop-start]*amp

def felt(when, m, g, dur=2.3, pan=None, sh=None):
    # Dispersive 2- or 3-string unison, double decay and felt hammer contact.
    f=hz(m)
    hold=dur*BEAT
    t=clock(hold+1.65)
    bright=np.clip((g+40)/21,.25,1)
    y=np.zeros_like(t)
    stiffness=0.00018*2**((m-62)/18)
    tone=.85*2**((64-m)/23)
    for i,amp in enumerate([1,.56,.31,.16,.155,.087,.049,.042,.024,.020,.009,.008],1):
        fp=f*i*np.sqrt(1+stiffness*(i*i-1))
        if fp>11500: break
        p=rng.uniform(-.6,.6)
        w=TAU*fp*t
        u=np.sin(w+p)+.64*np.sin(w*1.00088+p+.05)+.54*np.sin(w*.99923+p-.08)
        a=amp*(bright**((i-1)*.28))*(.93+.14*rng.random())
        inv=(.65+.43*(i**1.34))/tone
        y+=a*u*(.66*np.exp(-t*inv*1.65)+.34*np.exp(-t*inv*.33))
    body=filt(noise(len(t)),[170,520+f*2.7],'band')
    y+=body*np.exp(-t*35)*.72
    y+=.18*np.sin(TAU*f*.5*t)*np.exp(-15*t)
    y*=smooth(t/.0055)*np.exp(-np.maximum(0,t-hold)*6.5)
    if pan is None: pan=np.clip((m-58)*.016,-.41,.41)
    if sh is None: sh=rng.normal(0,.009)
    place('keys',when,y,pan,g,.18,sh)

def mallet(when,m,g,p):
    t=clock(1.25); w=TAU*hz(m)*t
    y=np.sin(w)*np.exp(-6*t)+.25*np.sin(w*2.004)*np.exp(-13*t)
    y+=.11*np.sin(w*3.991)*np.exp(-17*t)+.13*np.sin(w*5.29)*np.exp(-33*t)
    y+=.16*filt(noise(len(t)),3600)*np.exp(-71*t)
    place('wood',when,y*smooth(t/.006),p,g,.12,rng.normal(0,.006))

def celeste(when,m,g,p):
    t=clock(3.6); w=TAU*hz(m)*t
    y=np.sin(w-.6*np.exp(-3*t)*np.sin(w*2.002))*np.exp(-1.55*t)
    y+=.32*np.sin(1.0018*w)*np.exp(-2*t)+.22*np.sin(w*3.008)*np.exp(-8*t)
    place('wood',when,y*smooth(t/.015)*smooth((3.6-t)/.6),p,g,.25,.008)

def sawtable(f,high):
    # Band-limit before modulating pitch to avoid aliasing.
    x=TAU*np.arange(4096)/4096
    tab=np.zeros(len(x))
    for i in range(1,int(9000/f)+1):
        shape=.5 + .76*np.exp(-((f*i-530)/220)**2) + .45*np.exp(-((f*i-2070)/480)**2)
        tab+=np.sin(x*i)*shape/(i**1.06*(1+(f*i/high)**3))
    return tab

def bow(when,m,g,beats,pan,kind='pad',atk=None):
    f=hz(m)
    if kind=='lead': a,r,top,vib=.21,.47,3550,9.
    elif kind=='cello': a,r,top,vib=.13,.3,1630,5.
    elif kind=='short': a,r,top,vib=.037,.14,1860,1.
    else: a,r,top,vib=.67,.85,1820,5.5
    if atk is not None: a=atk
    hold=beats*BEAT; t=clock(hold+r)
    tab=sawtable(f,top)
    z=np.zeros((len(t),2)); env=smooth(t/a)*smooth((hold+r-t)/r)
    if kind=='short': env*=np.exp(-t*6)
    else: env*=.74+.3*smooth(t/hold)+.03*np.sin(TAU*t*1.38)
    parts=4 if kind=='short' else 8
    for j in range(parts):
        cents=rng.normal(0.,5)+vib*np.sin(TAU*rng.uniform(4.5,6.)*t+rng.uniform(0,TAU))*smooth(t/.37)
        cents+=np.sin(TAU*rng.uniform(.35,.66)*t+rng.uniform(0,TAU))*3.2
        ph=np.cumsum((1+cents*.0005776)*(f*4096/FS))+rng.uniform(0,4096)
        ix=ph.astype(np.int32)
        frac=ph-ix
        y=tab[ix&4095]*(1-frac)+tab[(ix+1)&4095]*frac
        spread=.88*(2*j/(parts-1)-1)
        z[:,0]+=y*np.sqrt(1-spread)
        z[:,1]+=y*np.sqrt(1+spread)
    z+=.043*filt(rng.standard_normal(z.shape),[700,3500],'band')
    place('strings',when,z*env[:,None],pan,g,sh=-a*.37+rng.normal(0,.009))

def foundation(when,m,g,dur=4):
    hold=dur*BEAT;t=clock(hold+.32);w=TAU*hz(m)*t
    x=np.sin(w)+.31*np.sin(w*2)+.13*np.sin(w*3)+.085*np.sin(w*3.004)
    x*=smooth(t/.085)*smooth((hold+.32-t)/.39)*(.7+.3*np.exp(-t*1.5))
    place('bass',when,x,0.,g)

def thump(when,g,big=False):
    t=clock(2.7 if big else .75); f=41.2 if big else 55.
    w=TAU*(f*t+2.18*(1-np.exp(-26*t))+.27*(1-np.exp(-174*t)))
    y=(np.sin(w)+.28*np.sin(2*w)*np.exp(-t*20))*np.exp(-t*(3.1 if big else 10))
    y+=.28*filt(noise(len(t)),1950)*np.exp(-89*t)
    place('kit',when,y*smooth(t/.0018),0.,g,.12)

def tick(when,g,pan,metal=False):
    t=clock(.44)
    if metal:
        y=filt(noise(len(t)),[5500,13800],'band')*np.exp(-t*24)
        y+=.24*np.sin(TAU*t*7673)*np.exp(-t*88)
    else:
        y=filt(noise(len(t)),[1050,3500],'band')*np.exp(-t*53)
        y+=.29*np.sin(TAU*882*t)*np.exp(-t*94)+.13*np.sin(TAU*1260*t)*np.exp(-t*67)
    place('kit',when,y*smooth(t/.0013),pan,g,.05,rng.normal(.002,.006))

def sweep(at,g,span=3):
    t=clock(span*BEAT+1.65);u=t-span*BEAT
    env=smooth(t/(span*BEAT))**2*np.exp(-np.maximum(0.,u)*3)*smooth((t[-1]-t)/.29)
    x=rng.standard_normal((len(t),2))
    y=filt(x,[370,1400],'band') + .18*filt(x,[2100,8700],'band')*env[:,None]**2
    place('air',at-span,y*env[:,None],0,g)

def lift(at,m,g,span=2.5):
    t=clock(span*BEAT); w=TAU*hz(m)*t
    y=np.sin(w)+.5*np.sin(2.003*w)+.28*np.sin(3.005*w)
    y*=smooth(t/t[-1])**3*smooth((t[-1]-t)/.07)
    place('air',at-span,y,rng.uniform(-.6,.6),g)

# Piece in D major. Each entry = sub, piano bass, three inner strings, 4 ostinato pitches.
D  = [38,50, [54,57,64],[62,69,76,66]]
A  = [33,45, [52,57,61],[61,64,71,69]]
AC = [37,49, [52,57,61],[61,64,71,69]]
B  = [35,47, [54,57,62],[62,66,73,69]]
G  = [31,43, [50,59,66],[59,62,69,66]]
DF = [30,42, [50,57,64],[57,62,69,66]]
E  = [28,40, [52,59,62],[59,64,71,66]]
AS = [33,45, [52,57,62],[57,64,71,62]]
changes=[D,AC, B,G,D,A, B,G,DF,AS, E,G,B,A, G,A,B,DF, G,D,E,AS, D]
# Felt piano. Offset within bar, pitch, gate in beats, relative dynamics.
phrases=[
[(0,69,2,0),(.75,74,2,2),(1.5,78,2.3,3),(3,76,1.5,-1)],
[(0,73,3,0),(2,69,1.75,-3),(3.5,64,1,-7)],
[(0,66,2,0),(1,69,2,-1),(2,74,2,1)],
[(0,71,2,0),(1.5,69,1.5,-2),(3,66,1,-3)],
[(0,64,2,-1),(1,66,1,-2),(1.5,69,2,1),(3.5,74,.5,-2)],
[(0,73,2,1),(2,71,1,0),(3,69,1,-2)],
[(0,74,2,2),(1.5,78,2,1),(3,76,1,-2)],
[(0,74,2,1),(1,71,1,-2),(2.5,69,1,-2),(3,71,1,0)],
[(0,74,2,2),(1.5,76,1,-1),(2,78,1.75,0)],
[(0,76,2,2),(2,73,2,0),(3.5,69,.55,-4)],
[(0,71,1.75,2),(1.5,74,1,1),(2.5,76,1.1,0),(3.5,78,.5,-1)],
[(0,79,2,2),(1.5,78,1,0),(2,74,1.9,1)],
[(0,78,1.25,2),(1,76,1,0),(1.5,74,1,-2),(2.5,73,.5,-1),(3,71,1,0)],
[(0,69,2,2),(1.5,73,1.4,0),(2.5,76,1.4,-1)],
[(0,67,2,0),(.75,71,2,1),(1.5,74,2.35,2),(3,78,1,-1)],
[(0,76,2,1),(1.5,73,1,-2),(2.5,69,1.3,-3)],
[(0,66,2,0),(.75,69,2,1),(1.5,74,2,2),(3,76,1,-1)],
[(0,78,3,1),(2.5,76,1,-2),(3,74,1,-1)],
[(0,71,2,1),(.75,74,2,1),(1.5,79,2,2),(3,78,1.25,0)],
[(0,76,2,1),(1.5,74,1.75,0),(3,69,1,-3)],
[(0,71,1.5,0),(1,74,1.5,-1),(2,76,1,1),(3,78,.95,-1)],
[(0,76,1.3,1),(1,74,1,-1),(2,73,1.9,0)],
[(0,69,6,2),(.75,74,5,2),(1.5,78,4,1),(2,81,4,-4)]]
levels=[-24,-25,-28,-28,-27,-27,-26,-26,-26,-26,-26,-26,-26,-26,-25,-25,-25,-25,-24,-24,-24,-25,-24]
padlevels=[-38,-37,-40,-40,-38,-37,-36,-35,-35,-35,-34,-34,-33,-33,-31,-31,-31,-31,-30,-30,-30,-31,-35]
for i,(sub,base,pad,ost) in enumerate(changes):
    at=i*4
    print('Bar',i+1,flush=True)
    end=i==22
    lvl=levels[i]
    # keyboard phrasing
    felt(at,base,lvl-2,5.7 if end else 2.5,sh=0.)
    for j,m in enumerate(pad):
        felt(at,m,lvl-7+(1 if i>=14 else 0),4.8 if end else 2.2,sh=.012+j*.012)
    for pos,m,d,v in phrases[i]:
        felt(at+pos,m,lvl+v,d,sh=.051 if pos==0 else None)
    if 2<=i<22:
        # uneven ripple in the upper registers
        order=([0,1,2,1,3,1,2,1],[0,1,3,2,1,0,1,2])[i%2]
        for j,v in enumerate(order):
            if (i<6 or i in [14,15]) and j in [0,2,4,7]: continue
            if i in [5,9,13,17,21] and j>5: continue
            if i==21 and j>=4: continue
            boost= 2 if i>=10 else 0
            mallet(at+.5*j,ost[v],-34+boost+[-2,-1,0,-3,0,-1,1,-1][j],[-.35,.36,-.2,.28][j%4])
    # Acoustic layer
    for j,m in enumerate(pad):
        b=7.35 if end else 4.01
        if j==2 and i in [9,21]:
            bow(at,m,padlevels[i],1.88,.42)
            bow(at+2,m-1,padlevels[i],1.9,.42,atk=.36)
        else:
            bow(at,m,padlevels[i]-(2 if j==2 else 0),b,[-.21,.24,-.44][j])
    foundation(at,sub, max(-34,padlevels[i]+5),6.9 if end else 4)
    if i>=6 and not end:
        for j in ([0,2,3.5] if i<10 else [0,.75,1.5,2,3,3.5]):
            if (i%4==1 and j>2.99) or (i in [14,15] and j not in [0,2]): continue
            bow(at+j,base+(12 if j in [.75,2] else 0),(-30 if j==0 else -34)+int(i>=16),.42,-.13,'short')
    if i>=10:
        bow(at,base,-30 if not end else -34,3.75 if not end else 6,-.1,'cello',atk=.37)
    if 2<=i<22:
        # Paper and glass ticks, with space at the cuts
        for j in (1.5,3.5):
            if i%4==1 and j>3 and i!=5: continue
            tick(at+j,(-40 if i<6 else -33)+(0 if j==1.5 else -2),.37 if j==1.5 else -.38)
        if i>=6 and i not in (14,15):
            thump(at,-21+int(i>=18))
            thump(at+2.5,-25 if i<10 else -23)
            tick(at+2,-28,-.08)
            if i>=10:
                for j in (.5,1,1.75,2.5,3,3.75):
                    if i%4==1 and j>=3: continue
                    tick(at+j,(-40 if j%1!=.5 else -35),rng.uniform(-.52,.52),True)
    if i in [0,2,6,10,14,18,22]:
        thump(at,-20 if i in [0,14,22] else -24,True)
        sweep(at,{0:-40,2:-45,6:-36,10:-41,14:-38,18:-34,22:-42}[i],{0:1.8,2:2.,6:3.4,10:2.1,14:4.8,18:3.6,22:2.6}[i])
    if i in [1,5,9,13,17,21]:
        for j,m in enumerate({1:[69,73],5:[69,76],9:[71,76],13:[69,76],17:[74,78],21:[69,76]}[i]):
            lift(at+4,m,(-42 if i in [1,9,21] else -40)-j*2,(2.8 if i in [1,9,21] else 3.5)-j*.75)

# Counterline and small chimes
for bar,notes in [
    (6,[(0,66,5.85),(6,64,1.8)]),(8,[(0,66,3.95),(4,69,3.9)]),
    (10,[(0,67,3.8),(4,71,3.8)]),(12,[(0,69,3.8),(4,73,2.95),(7,76,.93)]),
    (14,[(0,74,3.88),(4,73,3),(7,71,.93)]),(16,[(0,69,3.8),(4,74,3.8)]),
    (18,[(0,79,2.94),(3,78,.96),(4,76,1.46),(5.5,74,2.45)]),
    (20,[(0,71,1.95),(2,74,2.9),(5,76,.95),(6,73,1.9)]),
    (22,[(0,74,5.2)])]:
    for pos,m,b in notes:
        bow(bar*4+pos,m,-35 if bar<10 else (-32 if bar<14 or bar==22 else -29),b,.34,'lead')
for when,m,g,p in [(0,81,-34,.2),(1.5,90,-39,-.32),(8,78,-35,.26),(14.5,81,-37,-.29),
                    (24,86,-34,.34),(32,81,-34,-.2),(40,83,-34,.31),(46,86,-37,-.27),
                    (56,86,-34,.3),(63,81,-36,-.39),(64,78,-34,.31),(72,83,-35,-.3),
                    (76,81,-34,.36),(88,81,-32,-.3),(90,86,-35,.29)]:
    celeste(when,m,g,p)

print('Mixing',flush=True)
def echo(x,spacing,feedback,reps):
    y=np.zeros_like(x)
    for i in range(1,reps+1):
        delay=round(FS*spacing*BEAT*i)
        y[delay:]+=x[:-delay,::(-1 if i%2 else 1)]*feedback**i
    return y

def hall(x):
    y=np.zeros_like(x)
    t=clock(4.5)
    for j in range(2):
        ir=noise(len(t))*np.exp(-t*2.15)*smooth((t-.018)/.06)
        ir=filt(ir,[170,5300],'band')
        ir/=np.linalg.norm(ir)
        for k,d in enumerate([.026,.034,.043,.062,.079,.095,.117]):
            ir[int(FS*(d+rng.uniform(-.002,.002)))]+=(-1)**(j+k)*.34*(.91**k)
        sound=.74*x[:,j]+.26*x[:,1-j]
        y[:,j]=signal.oaconvolve(sound,ir,mode='full')[:N]
    return y
buses['wood']+=echo(filt(buses['wood'],4100),.75,.41,5)
buses['keys']+=echo(filt(buses['keys'],3700),1.5,.165,2)
for inst,cut in [('keys',95),('wood',250),('strings',89),('kit',33),('bass',27),('air',160)]:
    buses[inst]=filt(buses[inst],cut,'high')
mix=alloc(); room=alloc()
for name,send,volume in [('keys',.34,0),('strings',.31,-1),('kit',.12,-1),('bass',0,-1),('wood',.46,0),('air',.39,-1)]:
    layer=buses[name]*lin(volume)
    print(name,'rms',round(db(rms(layer)),2),'peak',round(db(np.max(abs(layer))),2))
    mix+=layer
    room+=layer*send
mix+=hall(room)
mix=filt(mix,26,'high')
# Light bus compression with stereo-linked detector, soft end, peak softening.
def power(x,window):
    return signal.lfilter([1-window],[1,-window],np.mean(x*x,axis=1))
meter=power(mix,np.exp(-1/(.075*FS)))
gain=-np.maximum(0,db(np.sqrt(meter))+22)*.32
mix*=lin(gain)[:,None]
mix=np.tanh(mix*1.65)/1.65
t=clock(SEC)
mix*=(smooth(t/.008)*smooth((60.-t)/2.44))[:,None]

# BS.1770 K-weighting @ 48 kHz, 400 ms blocks, 75% overlap, absolute and relative gates.
def loud(x):
    shape=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],
        [1,-1.69065929318241,.73248077421585],x,axis=0)
    kw=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],shape,axis=0)
    p=(kw**2).sum(axis=1).reshape(-1,4800).mean(axis=1)
    p=np.convolve(p,np.ones(4)/4,'valid')
    def lu(energy): return -.691+10*np.log10(np.maximum(energy,1e-16))
    mask=lu(p)>-70
    above=lu(p)>lu(p[mask].mean())-10
    return lu(p[above&mask].mean())
def tp(x):
    return db(max(np.max(abs(signal.resample_poly(ch,4,1,window=('kaiser',9)))) for ch in x.T))

target=-15.
mix*=lin(target-loud(mix))
print('prelimit TP dB',tp(mix))
# Smooth 3ms look-ahead linked limit followed by a 60 ms release
from scipy.ndimage import maximum_filter1d
maxabs=maximum_filter1d(np.max(np.abs(mix),axis=1),size=round(FS*.007))
reduction=1-np.minimum(1.,lin(-1.55)/(maxabs+1.e-12))
def soften(x):
    a=np.exp(-1/(.00055*FS))
    s=signal.lfilter([1-a],[1,-a],x)
    a=np.exp(-1/(.026*FS))
    return np.maximum(s,signal.lfilter([1-a],[1,-a],s))
mix*=(1-soften(reduction)[:,None])
mix*=lin(min(0.,-1.48-tp(mix)))
# TPDF dither, stereo PCM24 little endian.
scaled=np.rint(mix*8388608+rng.random(mix.shape)-rng.random(mix.shape)).astype('<i4')
with wave.open(str(BASE/'score.wav'),'wb') as wf:
    wf.setparams((2,3,FS,N,'NONE','not compressed'))
    wf.writeframes(scaled.view(np.uint8).reshape(-1,4)[:,:3].tobytes())
with wave.open(str(BASE/'score.wav'),'rb') as wf:
    assert wf.getnframes()==N and wf.getnchannels()==2 and wf.getframerate()==FS
    data=np.frombuffer(wf.readframes(N),dtype=np.uint8).reshape(-1,3)
    check=np.zeros((len(data),4),dtype=np.uint8)
    check[:,1:]=data
    audio=check.view('<i4').reshape(-1,2)/2**31
assert np.max(abs(audio-mix))<2.e-7
report=dict(title='Courts of Light',bpm=96,bars=24,meter='4/4',key='D major',
    sample_rate=FS,channels=2,pcm_bits=24,frames=N,duration_s=N/FS,
    LUFS_I=round(loud(audio),2),dBTP_4x=round(tp(audio),2),
    stereo_correlation=round(np.corrcoef(audio.T)[0,1],3),
    loudness_by_5s=[round(loud(x),2) for x in np.split(audio,12)])
print(report)
(BASE/'master.json').write_text(json.dumps(report,indent=2),encoding='utf8')

