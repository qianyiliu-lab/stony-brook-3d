"""Round-robin sampler, physical key releases, stage seating and articulation."""
from collections import defaultdict, Counter
from dataclasses import replace
from functools import lru_cache
import json
from pathlib import Path
import warnings
import numpy as np
from scipy import signal
from scipy.io import wavfile
from session import SR, LOOP, LOOP_S, T, TEMP, Book
from fetch import local_file, MANIFEST
from piano import write_piano, pedal_length
from ensemble import write_lines, write_harp
from rhythm import write_pulses, write_drums
from audio import amplitude, rms, TAU, db, sec, ease, pan, filt, transfer, varispeed, set_level

# Positions as viewed from the concert hall. The inner and outer violin desks split.
SEATS = dict(vn=-.38, solo=-.20, vntrem=-.44, va=.09, vc=.34, cb=.10,
             horn=-.24, fl=-.15, cl=.19, harp=.41, vcpizz=.39, vapizz=.1,
             vnpizz=-.40, vcshort=.36, vashort=-.06, vnshort=-.35)
SUSTAIN = {"cb","vc","va","vn","vntrem","solo","horn","cl","fl"}
# Maximum stereo side RMS as a fraction of the centre. Keeps very wide source pairs mono-safe.
WIDTH = dict(steinway=.54,keyoff=.36,damper=.37,harp=.45,cb=.18,vc=.48,va=.55,
             vn=.64,solo=.33,cl=.31,fl=.36,horn=.45,swells=.9,drums=.25)
# A quiet, independent web arrangement. Cut the theatre and the large final tutti.
WEB = dict(cantabile=-2.7,inner=-1.8,foundation=-5,motion=-5,pizz=-2,wind=-.9,
           frame=-9,brush=-7,metal=-9,mechanics=-2,plucked=-1,concert=None)


def arrange():
    book=Book()
    for part in (write_piano,write_lines,write_harp,write_pulses,write_drums):
        part(book)
    return sorted(book.events, key=lambda e:e.timing()[0])


def web_score(events):
    for e in events:
        if e.bar not in LOOP:
            continue
        offset = WEB.get(e.part, 0)
        if offset is None or e.inst in ('horn','vntrem') or (e.bar==29 and e.beat>3.4 and e.part=='motion'):
            continue
        if e.inst=='swells' and e.bar in (20,28):
            continue
        if e.bar>=28:
            # The camera returns to the opening page. A shared A held over
            # the seam connects the dominant under the new D-major tonic.
            if e.part in ('frame','motion','brush','plucked') or (e.bar==29 and e.part=='cantabile'):
                continue
            if e.bar==29 and e.part=='right' and e.beat>3:
                continue
            if e.part in ('cantabile','wind'):
                offset-=4.2
            elif e.part=='inner' and e.inst=='va' and e.bar==29:
                yield replace(e,key=57,length=5.58,rise=-5.,db=e.db+offset-2)
                continue
            else:
                offset-=1.7 if e.bar==29 else .52
        yield replace(e, db=e.db+offset)


def layer_for(e):
    if e.layer:
        return e.layer
    if e.inst=='steinway':
        if e.db > -21.75 and e.key>=70:
            return 4
        if e.db > -24.45 or (e.key>=48 and e.db>-26 and e.seed%3==1):
            return 3
        return 2
    if e.inst in ('vc','va','vn'):
        forte = e.db > (-30.8 if e.part=='cantabile' else -31.1)
        return (3 if e.inst=='vc' else 2) if forte else 1
    if e.inst=='horn':
        return 2 if e.db>-33.5 or 55<=e.key<=59 else 1
    if e.inst=='keyoff':
        return 2
    return 1


@lru_cache(maxsize=32)
def read_note(path):
    with warnings.catch_warnings():
        warnings.filterwarnings('ignore',category=wavfile.WavFileWarning)
        fs,x=wavfile.read(path)
    scale=1 if x.dtype.kind=='f' else 2**(8*x.itemsize-1)
    x=x[:int(fs*8.3)].astype(np.float32)/float(scale)
    if x.ndim==1:
        x=np.repeat(x[:,None],2,axis=1)
    return fs,x


def image(x,inst,position):
    # Align the direct arrival of strongly anti-correlated notes before a gentle
    # mid/side fold. Limit the lag to one millisecond. Keep the stereo room intact.
    y=x[:min(len(x),SR//3)] if inst not in SUSTAIN else x
    levels=np.sqrt(np.mean(y*y,axis=0,dtype=float)+1.e-18)
    x=x/levels
    if inst in ('steinway','harp','cb','solo') and np.mean(y[:,0]*y[:,1])<.05*np.prod(levels):
        y=x[:min(len(x),SR//2)]
        corr=signal.correlate(y[:,0],y[:,1],method='fft')
        c=len(y)-1
        ds=np.arange(-48,49)
        move=int(ds[np.argmax(corr[c+ds]-.00175*len(y)*abs(ds))])
        if move>0:
            x[move:,1]=x[:-move,1].copy()
            x[:move,1]=0.
        elif move<0:
            x[-move:,0]=x[:move,0].copy()
            x[:-move,0]=0.
    m=(x[:,0]+x[:,1])*.5
    s=(x[:,0]-x[:,1])*.5
    s*=min(.96,WIDTH.get(inst,.53)*rms(m)/rms(s))
    return pan(np.column_stack([m+s,m-s]),position)


def shade(x,cut,retained):
    # A broad minimum-phase high-frequency tilt. Keep the real hammer transient.
    return x*retained+(1-retained)*filt(x,cut,order=1)


def render_pitch(a, e, duration, offset=0., cents=0.):
    fs,x=read_note(local_file(a))
    ratio=2.**((e.key-a['pitch']+cents/100)/12) if e.key else 1.
    s=max(0,round(offset*fs))
    n=round(duration*fs*ratio)+96
    sound=varispeed(x[s:s+n],fs,ratio)
    return sound[:round(duration*SR)]


def keyboard(e,a,length,pedal):
    # The key remains down for 'length'. Resonance is damped later by the foot.
    gate=max(length,pedal)
    release=.86 if e.key<52 else .65
    x=render_pitch(a,e,gate+release)
    t=np.arange(len(x))/SR
    pos=np.clip((e.key-60)*.0085,-.24,.255)
    x=image(x,e.inst,pos)
    action=np.clip((e.db+33)/12,0,1)
    x=shade(x,round(1180+1450*action), .40+.46*action)
    # Keep the hammer colour at pianissimo, then let the soundboard darken.
    residue=filt(x,3550,order=1)
    x=residue+(x-residue)*(.68+.32*np.exp(-4.4*t))[:,None]
    x=set_level(x,e.db,.17)
    decay=np.exp(-np.maximum(0,t-length)*(.17 if e.key<60 else .106))
    tail=np.exp(-np.maximum(0,t-gate)*(7.1 if e.key<55 else 9.2))
    env=ease(t/.00074)*decay*tail*ease((t[-1]-t)/.16)
    return x*env[:,None],0.


def lines(e,a,d,rng):
    # Use the bowed portion of a long recording on a legato transition.
    # On moving parts, pitch, timbre and vibrato continue to be the player's.
    low=e.inst in ('vc','cb','horn')
    if e.part in ('inner','foundation'):
        attack=rng.uniform(.38,.67)
        release=rng.uniform(.31,.52)
        early=attack*.49
    else:
        attack=min(d*.53,rng.uniform(.115,.248))
        release=min(d*.48,rng.uniform(.121,.249))
        early=attack*.57
    if e.inst in ('cl','fl'):
        attack=min(.114,d*.38)
        early=attack*.49
        release=.113
    if e.bar==34:
        release+=.49
    total=d+early+release*.5
    mode=rng.uniform(.16,.71) if e.part=='inner' else rng.uniform(.04,.36)
    pos=max(.12,a['att']*.001+mode-attack*.41)
    if e.inst in ('vn','solo') and a['layer']==1:
        pos+=.38
    # Stay inside the held bow even on a low transposition.
    last=max(.04,a['end']*.001-.28-total*2.**((e.key-a['pitch'])/12))
    pos=min(pos,last)
    cents=rng.uniform(-2.25,2.25)
    if e.inst in ('cl','fl','horn','solo'):
        cents-=np.clip(a['cents'],-9,9)*.70
    x=render_pitch(a,e,total,pos,cents)
    t=np.arange(len(x))/SR
    assert t[-1]>total-.01, (e,a,total,t[-1])
    position=SEATS[e.inst]+e.pan+rng.normal()*.035
    x=image(x,e.inst,position)
    # Gentle level riding follows the phrase without flattening bow pressure.
    window=round(.03*SR)
    power=np.mean(x*x,axis=1)
    count=len(power)//window
    mean=np.sqrt(np.mean(power[:count*window].reshape(-1,window),axis=1))
    if count>8:
        slow=signal.convolve(np.pad(mean,(4,4),mode='edge'),np.ones(9)/9,mode='valid')
        ride=np.clip((rms(x)/(slow+1.e-9))**.42,.66,1.65)
        x*=np.interp(t,(np.arange(count)+.5)*window/SR,ride)[:,None]
    x=shade(x,2200 if low else 3100,.53 if e.part=='inner' else .68)
    x=set_level(x,e.db)
    progress=np.clip((t-early)/d,0.,1.)
    arc=1.65*np.sin(np.pi*progress)**2-.91
    slope=e.rise*(ease(progress)-.5)
    gain=amplitude(arc+slope)
    env=ease(t/attack)*ease((t[-1]-t)/release)
    return x*(gain*env)[:,None],-early


def attack_note(e,a,d,rng):
    ins=e.inst
    detune=0.
    head=max(0.,a['head']*.001-.009)
    if ins=='harp':
        detune=-a['cents']*.93
        length=min(3.8,d+.72)
        offset=-min(.019,.001*(a['att']-a['head'])+.005)
    elif e.part in ('pizz','motion'):
        detune=rng.normal()*2.8
        offset=0.
        length=d+.36
    elif ins in ('swells','drums'):
        length=8. if ins=='swells' else 2.
        head=offset=0.
    else:
        length=min(1.0,d+.23)
        offset=0.
    x=render_pitch(a,e,length,head,detune)
    t=np.arange(len(x))/SR
    x=image(x,ins,e.pan+SEATS.get(ins,0)+rng.normal()*.018)
    x=shade(x,3200,.86 if ins not in ['shakers','swells'] else .64)
    if ins=='swells':
        # Normalize the strongest 140 ms of a roll, not its quiet introduction.
        block=round(.14*SR)
        groups=x[:len(x)//block*block].reshape(-1,block,2)
        level=np.sqrt(np.max(np.mean(groups**2,axis=(1,2))))
        x*=amplitude(e.db)/level
    else:
        x=set_level(x,e.db,.174 if ins in ('harp','vcshort','vcpizz') else .121)
    fade=.07
    if ins=='harp':
        x*=np.exp(-np.maximum(0,t-d)*7.5)[:,None]
        fade=.23
    elif ins=='swells':
        fade=.7
    elif e.part in ('pizz','motion'):
        x*=np.exp(-np.maximum(0,t-d)*8.)[:,None]
    env=ease(t/.00085)*ease((t[-1]-t)/fade)
    return x*env[:,None],offset


class Studio:
    def __init__(self,manifest=MANIFEST):
        self.files=defaultdict(list)
        self.used={}
        self.turn=Counter()
        for item in json.loads(Path(manifest).read_text(encoding="utf8")):
            self.files[item['inst']].append(item)

    def record(self,e):
        inst=e.inst
        pool=self.files[inst]
        if e.take:
            choices=[a for a in pool if e.take in a['path'].split('/')[-1]]
            if len(choices)!=1:
                raise ValueError((inst,e.take,len(choices)))
            a=choices[0]
        else:
            layer=layer_for(e)
            def priority(a):
                # Keep transpositions small. Prefer a distant microphone pair with good coherence.
                return (abs(a['pitch']-e.key)+.95*abs(a['layer']-layer),
                        -.05*a['corr'] if inst in ('harp','steinway') else 0.,
                        -a['pitch'])
            best=min(pool,key=priority)
            choices=[a for a in pool if a['pitch']==best['pitch'] and a['layer']==best['layer']]
            tag=inst,best['pitch'],best['layer']
            a=choices[self.turn[tag]%len(choices)]
            self.turn[tag]+=1
        self.used[a['sha']]=a
        return a

    def play(self,e,stems,loop):
        when,d=e.timing(loop)
        rng=np.random.default_rng(e.seed)
        a=self.record(e)
        if e.inst=='steinway':
            pedal=replace(e,length=pedal_length(e)).timing(loop)[1]
            x,offset=keyboard(e,a,d,pedal)
            if e.key<=81 and (e.bar in [0,1,8,9,18,19,26,27] or (e.part=='right' and e.seed%3==1)):
                lift=replace(e,inst='keyoff',part='mechanics',db=e.db-25,pan=(e.key-60)*.009)
                release,delta=attack_note(lift,self.record(lift),.27,rng)
                transfer(stems['mechanics'],when+d+delta,release,loop)
        elif e.inst in SUSTAIN:
            x,offset=lines(e,a,d,rng)
        else:
            x,offset=attack_note(e,a,d,rng)
        transfer(stems[e.part],when+offset,x,loop)

    def capture(self,events,loop=False,only=None):
        events=list(web_score(events)) if loop else list(events)
        n=round(SR*(LOOP_S if loop else T[-1]))
        # Use explicit disk stems so a mixing pass never has to rerender strings or piano.
        stem_names=sorted(set(e.part for e in events))
        tracks={k:np.zeros((n,2),np.float32) for k in stem_names if not only or k in only}
        self.turn.clear()
        for i,e in enumerate(events):
            if e.part not in tracks:
                continue
            self.play(e,tracks,loop)
            if i%200==0:
                print("web" if loop else "film",i,'/',len(events),flush=True)
        target=TEMP/('web' if loop else 'film')
        target.mkdir(parents=True,exist_ok=True)
        for k,track in tracks.items():
            assert np.isfinite(track).all() and np.max(abs(track))>0
            np.save(target/(k+'.npy'),track)
            print(k,round(db(rms(track)),1),round(db(abs(track).max()),1),flush=True)
        print(len(self.used),"notes sampled",flush=True)
