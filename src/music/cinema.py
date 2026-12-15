"""Courts of Light — 60 s atmosphere mix, Python + NumPy + SciPy.

Original synthesis from independent oscillators and seeded noise only.
No external sample libraries. All cues are timed in seconds.
"""
from pathlib import Path
import hashlib
import json
import wave
import numpy as np
from scipy import signal
from scipy.io.wavfile import read
from scipy.interpolate import CubicSpline, PchipInterpolator

HERE = Path(__file__).resolve().parent
FS, N = 48000, 48000*60
TAU = 2*np.pi
rng = np.random.default_rng(3345829)
U = rng.uniform
def lin(db): return 10.**(db/20.)
def db(a): return 20.*np.log10(np.maximum(1e-13,a))
def rms(a): return np.sqrt(np.mean(a*a)+1.e-25)
def norm(x): return x / rms(x)
def avg(x,level): return norm(x)*lin(level)
def tvec(length): return np.arange(round(length*FS))/FS
def smooth(x): return .5-.5*np.cos(np.pi*np.clip(x,0,1))
def ramp(t,at,length): return smooth((t-at)/length)
def filt(x,hp,lp,n=2):
    return signal.sosfilt(signal.butter(n,[hp,lp],btype='bandpass',fs=FS,output='sos'),x,axis=0)
def rnd(n): return rng.standard_normal(n)
def flutter(t,changes):
    a=np.linspace(0,t[-1],int(3+t[-1]*changes))
    return CubicSpline(a,rnd(len(a)))(t)
def air(t,lo,hi,width):
    side=norm(filt(rnd((len(t),2)),lo,hi))
    centre=norm(filt(rnd(len(t)),lo,hi))
    return side*width+centre[:,None]*np.sqrt(1-width*width)
def pan(x,where):
    if np.isscalar(where): return x[:,None]*np.sqrt([1-where,1+where])
    return x[:,None]*np.sqrt(np.column_stack((1-where,1+where)))
def phase(f): return np.cumsum(f)*TAU/FS
def lay(out,when,x):
    i=round(when*FS)
    start=max(0,i);end=min(i+len(x),len(out))
    if start<end: out[start:end]+=x[start-i:end-i]

def breeze():
    # Common low frequencies and broad uncorrelated leaves in the upper band.
    t=tvec(60)
    level=PchipInterpolator(
        [0,2.5,4,5.7,12,16,20,24,27,31,36,39,42,45,49,51,53,56,58,60],
        [-5,1,0,-8,-11,-6,-3,0,2,0,2,-2,0,0,1,1,0,3,-3,-12])(t)
    gust=2.05*flutter(t,1.13)
    x=air(t,56,285,.47)*lin(-44+level+gust)[:,None]
    x+=air(t,170,820,.69)*lin(-45.5+level+.8*gust+1.4*flutter(t,1.81))[:,None]
    x+=air(t,825,3680,.9)*lin(-53.5+level+gust+1.9*flutter(t,3.1))[:,None]
    x+=air(t,2900,8700,.95)*lin(-62+level+gust+2.3*flutter(t,6))[:,None]
    return x

def fountain(out,start,end,level,density):
    # Broad spray and hundreds of short air-bubble pitches, different at each cut.
    t=tvec(end-start)
    surge=1.25*flutter(t,2.8)+.65*flutter(t,9.9)
    x=air(t,230,780,.62)*lin(level+surge)[:,None]
    x+=air(t,640,1740,.79)*lin(level-2+surge)[:,None]
    x+=air(t,1680,4850,.87)*lin(level-4+surge+.85*flutter(t,15))[:,None]
    x+=air(t,4480,11000,.94)*lin(level-7+surge+1.1*flutter(t,29))[:,None]
    for k in range(int(t[-1]*density)):
        at=U(0,t[-1])
        f=np.exp(U(np.log(740),np.log(6250)))
        decay=U(.005,.023)*np.sqrt(1670/f)
        tau=tvec(decay*5)
        speed=U(.07,.25)
        tone=np.sin(TAU*f*tau*(1+speed*tau/(decay*2)))+rng.standard_normal(len(tau))*.125
        splash=filt(rnd(len(tau)),1350,9800)*np.exp(-tau/(decay*.48))
        y=(tone*.51+splash*.74)*smooth(tau/.0013)*np.exp(-tau/decay)
        lay(x,at,pan(y*lin(level+U(-15,2)),U(-.94,.94)))
    env=smooth(t/.6)*smooth((t[-1]-t)/.92)
    lay(out,start,x*env[:,None])

def twitter(out,when,length,notes,flit,speed,position,level):
    t=tvec(length)
    # Contoured bird whistle with two vocal modes, tremolo and breath noise.
    pitch=PchipInterpolator(np.linspace(0,length,len(notes)),notes)(t)
    pitch*=1+.004*flutter(t,97)+flit*np.sin(TAU*t*(speed-4*t))
    ph=phase(pitch)
    env=smooth(t/(length*.23))*smooth((length-t)/(length*.33))
    env*=np.clip(.87+.1*flutter(t,55)+.14*np.cos(TAU*t*speed),.23,1.4)
    noise=norm(filt(rnd(len(t)),min(notes)*.64,max(notes)*1.38))
    y=np.sin(ph)+.13*np.sin(2.006*ph+.19)+.08*np.sin(1.31*ph+.5)*np.exp(-24*t)
    y+=noise*.086
    y=avg(y*env,level)
    lay(out,when,pan(y,position))
    # Distant reflections have different high-frequency rolloff and timing.
    for dt,loss in [(.033,-14),(.067,-18),(.106,-21),(.148,-26),(.215,-30)]:
        echo=filt(y,870,U(2450,4300))
        lay(out,when+dt*U(.92,1.14),pan(echo*lin(loss),U(-.9,.9)))

def waterline(out,start,end):
    # Soft lapping and individual splashes for the pond.
    t=tvec(end-start)
    x=air(t,260,730,.81)*lin(-43+2.6*flutter(t,2.64))[:,None]
    x+=air(t,960,3440,.84)*lin(-48+3.0*flutter(t,4.4))[:,None]
    for j in range(14):
        a=U(.25,2.4);d=U(.08,.24);u=tvec(d)
        y=norm(filt(rnd(len(u)),370,2970))
        y*=np.sin(np.pi*u/d)**2
        lay(x,a,pan(y*lin(U(-49,-39)),U(-.81,.81)))
    lay(out,start,x*(smooth(t/.32)*smooth((t[-1]-t)/.61))[:,None])

def swell(out,at,before,after,depth,shine,direction):
    t=tvec(before+after); rel=t-before
    envelope=smooth(t/before)**2*smooth((t[-1]-t)/after)**3
    movement=direction*np.tanh(rel*2.3)
    low=air(t,65,260,.43)*lin(depth)
    mid=air(t,250,1650,.74)*lin(depth-4)
    high=air(t,1320,6900,.86)*lin(shine)
    x=low+mid+high*(.43+.57*envelope[:,None])
    x*=envelope[:,None]*np.sqrt(np.column_stack([1-movement,1+movement]))
    lay(out,at-before,x)

def bloom(out,at,tone,strength):
    t=tvec(3.72)
    # Smooth low-frequency weight, no sharp attack at the splice.
    f=tone*(1+.57*np.exp(-21*t)+.023*np.exp(-3*t))
    ph=phase(f)
    x=(np.sin(ph)+.27*np.sin(ph*2+.03)+.098*np.sin(ph*3.006))
    x*=np.exp(-1.83*t)*smooth(t/.024)*smooth((t[-1]-t)/.9)
    y=x*lin(strength)/rms(x[:FS//4])
    lay(out,at,pan(y,0.))
    tail=air(t,45,161,.56)*(smooth(t/.085)*np.exp(-1.7*t)*smooth((t[-1]-t)/.9))[:,None]
    lay(out,at,tail*lin(strength-4))

def linework(out):
    # Grain passing left to right as linework and elevation points appear.
    for start,stop,freq,gain in [(5.34,7.08,1300,-47),(7.49,8.85,1700,-48),
                                  (10.03,12.23,3230,-48),(12.51,14.43,4220,-48)]:
        t=tvec(stop-start)
        x=filt(rnd(len(t)),freq*.54,freq*1.9)
        x=norm(x)*lin(gain+2.1*flutter(t,31))*np.sin(np.pi*t/t[-1])**1.58
        lay(out,start,pan(x,-.71+1.42*t/t[-1]))
    for i in range(26):
        a=U(9.97,14.3)
        t=tvec(U(.017,.053))
        freq=U(2000,6200)
        y=np.sin(TAU*freq*t)+.65*rnd(len(t))
        y*=smooth(t/.0018)*np.exp(-t*170)*smooth((t[-1]-t)/.006)*lin(U(-59,-45))
        lay(out,a,pan(y,U(-.84,.84)))

def ambience():
    out=breeze()
    fountain(out,-.49,3.02,-39,135)
    fountain(out,29.56,35.41,-38,125)
    fountain(out,52.08,55.44,-37.5,120)
    waterline(out,49.78,52.78)
    for note in [
        (.74,.155,[2620,3400,3160,2310],.026,21,-.42,-45),
        (.94,.108,[2570,2550,2910,2730],.017,33,-.37,-48),
        (3.34,.204,[3370,3090,3630,3490,2730],.031,27,.43,-48),
        (3.64,.079,[3420,4040,3280],.018,17,.39,-50),
        (26.42,.185,[2260,3050,3210,2560],.044,29,-.48,-43),
        (26.68,.147,[2330,2640,1880],.032,38,-.44,-45),
        (26.87,.097,[2440,2610,1960],.028,33,-.43,-47),
        (36.43,.126,[2670,3200,2280],.026,18,.46,-44),
        (36.65,.216,[2830,2590,3180,2350],.014,26,.52,-46),
        (50.38,.19,[3110,3040,3890,3530,2420],.029,34,-.31,-43),
        (50.64,.117,[2650,3200,2530],.018,32,-.34,-44),
        (51.62,.166,[2310,2540,2010],.04,32,.59,-47)]:
        twitter(out,*note)
    linework(out)
    for cue in [
        (.06,.33,1.1,-36,-45,.37),(2.49,1.19,.95,-34,-44,.66),
        (5,.59,.54,-40,-48,-.29),(10,1.22,1.18,-36,-47,-.67),
        (15,1.83,2.23,-36,-47,.45),(20,.77,1.26,-35,-44,-.71),
        (24.98,.86,1.33,-36,-47,.53),(29.99,.77,.64,-39,-48,-.58),
        (35,1.43,1.95,-34,-46,.44),(40,1.2,1.23,-39,-46,-.39),
        (45,1.64,2.36,-35,-46,.62),(55,1.56,2.45,-32,-43,-.54)]:
        swell(out,*cue)
    for cue in [(0,36.708,-27),(10,49.,-34),(15,30.867,-30),(45,49.,-32),(55,36.708,-25)]:
        bloom(out,*cue)
    t=tvec(60)
    return filt(out,25,13800)*(smooth(t/.021)*smooth((60-t)/2.91))[:,None]

# Standards-based stereo, integrated BS.1770 meter, 48 kHz K weighting.
def loud(x):
    a=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],
        [1,-1.69065929318241,.73248077421585],x,axis=0)
    y=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],a,axis=0)
    p=(y*y).sum(axis=1).reshape(-1,4800).mean(axis=1)
    p=np.convolve(p,np.ones(4)/4,'valid')
    def lu(v): return -.691+10*np.log10(np.maximum(v,1e-16))
    ok=lu(p)>-70
    return lu(p[ok & (lu(p)>lu(p[ok].mean())-10)].mean())
def tp(x):
    return db(max(np.max(abs(signal.resample_poly(ch,4,1,window=('kaiser',9)))) for ch in x.T))
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()

if __name__=='__main__':
    original=HERE/'score.wav'
    h0=digest(original)
    fs,x=read(original)
    assert fs==FS and x.shape==(N,2) and x.dtype==np.int32
    score=x/2**31
    fx=ambience()
    mix=score+fx
    mix*=lin(-15.-loud(mix))
    mix*=lin(min(0.,-1.66-tp(mix)))
    master=HERE/'cinema.wav'
    values=np.rint(mix*8388608+rng.random(mix.shape)-rng.random(mix.shape)).astype('<i4')
    with wave.open(str(master),'wb') as wav:
        wav.setparams((2,3,FS,N,'NONE','not compressed'))
        wav.writeframes(values.view(np.uint8).reshape(-1,4)[:,:3].tobytes())
    fs,x=read(master)
    assert fs==FS and x.shape==(N,2)
    check=x/2**31
    assert np.max(abs(check-mix)) < 2.e-7 and digest(original)==h0
    qa={'title':'Courts of Light • Cinema','source_sha256':h0,'master_sha256':digest(master),
        'sample_rate':FS,'channels':2,'pcm_bits':24,'frames':N,'duration_s':N/FS,
        'LUFS_I':round(loud(check),2),'dBTP_4x':round(tp(check),2),
        'FX_LUFS_I':round(loud(fx),2),'stereo_correlation':round(np.corrcoef(check.T)[0,1],3),
        'final_20ms_peak_dBFS':round(db(abs(check[-960:]).max()),2),
        'by_5s_LUFS_I':[round(loud(i),2) for i in np.split(check,12)],
        'FX_by_5s_LUFS_I':[round(loud(i),2) for i in np.split(fx,12)]}
    print(qa)
    (HERE/'cinema.json').write_text(json.dumps(qa,indent=2,ensure_ascii=False),encoding='utf8')
