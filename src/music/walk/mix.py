"""West Campus Suite. Mix 48 kHz performances with the Courts of Light sample library.
Use an empty output folder. See README.md for the session layout.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.io import wavfile
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'act2'))
from audio import SR, amplitude, ease, db, digest, ffmpeg, filt, rms, transfer, write_pcm
from mastering import limit, loudness, true_peak, run_ebu
from session import Event, note
from stage import peaking, room
from studio import Studio, keyboard, attack_note, lines

NAMES = {
  "concert": [
    "Staller Recital",
    "斯托勒音乐厅"
  ],
  "arch": [
    "Through the Arch",
    "穿过拱门"
  ],
  "pond": [
    "Ripples on Roth Pond",
    "罗斯池的涟漪"
  ],
  "grove": [
    "Under the Oaks",
    "橡树下的圆舞曲"
  ],
  "page": [
    "An Open Book",
    "读到这一页"
  ],
  "plaza": [
    "Between Lectures",
    "下课以后"
  ],
  "dusk": [
    "Last Light on the Lawn",
    "草坪上的余晖"
  ],
  "bricks": [
    "Sunlit Bricks",
    "阳光下的砖路"
  ]
}
# Source edit in seconds, stereo width, room send and broad EQ in Hz, Q, dB.
SETTINGS = {
    'arch': (.05, 91.94, 1.00, -19, [(680, .9, -1.45), (2340, .73, -.7)]),
    'pond': (.59, 87.36, .98, -18, [(258, .78, -.7), (2600, .75, -1.35), (8700, .54, .78)]),
    'grove': (.23, 90.98, .92, -18.5, [(1050,.73,-1.5),(2850,.83,-2.72),(160,.79,1.50)]),
    'page': (.01, 92.42, 1.19, -16.8, [(185,.94,-1.42),(1420,.72,.77),(4200,.86,-.95)]),
    'plaza': (0, 90.61, 1.06, -19.6, [(86,.94,-1.3),(709,.8,-.84),(2500,.81,.33)]),
    'dusk': (.12, 100.51, .95, -23, [(182,1,.57),(338,.84,-.7),(3180,.84,-2.6)]),
    'bricks': (.08, 88.31, .99, -17.9, [(258,.77,-.86),(1422,.83,.71),(4500,.77,.46)]),
    'concert': (0, 75, .92, -29, [(149,.83,-.38),(2980,.87,-1.6)])
}
# A few quiet responses played into the open spaces in the ensemble.
# Start time on source, duration, level, notes from bottom to top.
RESPONSES = {
    'arch': [
        (0.74,2.05,-31,'D2 A2 D3'),(1.78,1.1,-36,'A3'),(2.66,1.24,-35,'F#3 A3'),
        (3.67,2.23,-34,'B2 F#3'),(4.68,.87,-35,'A3'),(5.31,1.04,-35,'D4'),
        (6.12,2.82,-33,'G2 D3'),(6.85,.88,-34,'B3'),(7.28,.82,-34,'A3'),
        (7.67,.91,-35,'F#3'),(8.69,1.68,-35,'E3 B3'),(10.21,1.36,-34,'A2 E3'),
        (16.09,2.34,-32,'B2 F#3'),(18.25,.91,-35,'A3 D4'),
        (22.91,1.94,-34,'B2 F#3'),(26.08,1.82,-34,'F#2 A3'),
        (38.12,1.68,-32,'G2 D3'),(39.61,1.68,-34,'B2 G3'),
        (41.28,1.73,-33,'C3 G3'),(43.04,1.04,-35,'Bb2 G3'),(44.31,1.74,-33,'A2 E3'),
        (46.22,1.43,-35,'B2 F#3 A3'),(49.05,2.57,-34,'E3 B3'),
        (55.94,2.04,-34,'B2 D3'),(60.93,.88,-33,'G3 B3'),(62.64,1.57,-34,'A2 E3')
    ],
    'pond': [
        (.90,2.25,-35,'G2 D3'),(4.92,2.18,-39,'G3'),
        (8.43,1.12,-38,'G3'),(9.74,1.12,-38,'G3'),(12.36,2.03,-37,'G2 D3'),
        (32.87,1.38,-35,'E2 B2'),(34.38,1.19,-36,'B2 D3'),(36.26,1.53,-35,'C#3 E3'),
        (38.11,1.6,-37,'B2 F#3'),(41.82,1.32,-36,'E2 B2'),(43.51,1.58,-36,'B2 D3'),
        (45.16,1.36,-35,'A2 E3'),(47.18,1.56,-34,'B2 F#3')
    ],
    'grove': [
        (.93,1.49,-35,'D3 A3'),(2.47,1.46,-34,'F2 C3'),
        (4.03,1.26,-33,'Bb2 F3'),(5.40,1.20,-35,'A2 F3'),
        (6.93,1.45,-34,'G2 D3'),(8.42,.48,-36,'C3 E3'),(13.19,1.43,-34,'C3 E3'),
        (17.25,1.03,-34,'F2 C3'),(20.01,1.27,-36,'Bb2 D3'),
        (54.86,.84,-34,'F3 A3'),(55.48,.65,-36,'C4'),
        (56.13,1.18,-36,'D3 A3'),(58.83,1.12,-35,'A2 E3'),
        (61.43,1.97,-35,'Bb2 F3'),(64.25,.75,-34,'G3 D4'),(66.32,.64,-36,'C3 G3')
    ],
    'plaza': [
        (.39,2.03,-34,'G3 Bb3 D4'),(3.41,1.46,-36,'C4 Eb4'),(5.14,.59,-36,'Bb3 G4'),
        (7.93,.61,-31,'G4'),(8.42,.37,-32,'Bb4'),(8.68,.81,-33,'G4'),
        (9.44,.55,-34,'F4'),(11.25,.9,-34,'G3 Bb3'),(14.38,1.23,-36,'Eb4 G4'),
        (39.38,1.54,-32,'C3 G3 Eb4'),(40.7,.39,-35,'G4'),(41.16,.6,-34,'D5'),
        (42.04,1.88,-33,'Eb3 Bb3 D4'),(43.63,.48,-35,'G4'),(44.24,.55,-33,'Bb4'),
        (45.2,1.8,-33,'Ab2 Eb3 C4'),(46.31,.41,-34,'D4'),(46.67,.6,-34,'Eb4'),
        (47.51,.49,-34,'G4'),(48.16,1.4,-33,'C3 G3 Eb4'),
        (50.07,.73,-36,'Eb3 G3 Bb3'),(52.71,1.32,-35,'Ab3 C4 Eb4'),(54.49,1.1,-35,'G3 D4'),
        (56.06,1.62,-32,'C3 Eb3 Bb3'),(58.15,.78,-34,'Bb2 F3 Ab3')
    ],
    'bricks': [
        (5.55,1.43,-37,'D4'),(6.81,.83,-35,'F4'),(7.43,.64,-34,'G4'),
        (8.46,1.12,-36,'D4'),(10.54,1.11,-36,'G3 Bb3'),(14.22,.88,-34,'G4'),
        (36.28,2.24,-34,'Eb3 Bb3'),(38.58,1.46,-34,'F3 C4'),(40.02,1.54,-34,'Bb2 F3'),
        (43.44,1.23,-33,'Eb3 Bb3'),(47.86,1.48,-35,'F3 C4'),(50.69,.83,-37,'G3 Bb3'),
        (55.04,2.03,-35,'Bb2 F3')
    ]
}
HARP = {
    'arch': [(51.92,.73,-33,'B4'),(52.25,.98,-34,'G4'),(52.72,.81,-35,'E4'),
             (58.35,.8,-34,'B3'),(58.71,1.23,-32,'E4'),(59.21,.73,-34,'G4'),(59.77,.72,-34,'B4'),
             (63.76,1.31,-34,'A4'),(64.65,.91,-36,'E4')],
    'pond': [(8.78,.98,-36,'B4'),(9.56,.77,-34,'D5'),(10.19,.77,-35,'G4'),(10.83,.53,-35,'E4'),
             (11.23,.71,-36,'D4'),(13.89,.77,-34,'A4'),(14.61,1.10,-36,'G4'),
             (41.54,.98,-35,'B3'),(42.41,1.04,-34,'D4'),(43.17,.66,-33,'F#4'),
             (43.54,.7,-33,'E4'),(45.21,.91,-36,'A4'),(47.36,.68,-35,'F#4'),(48.36,.77,-33,'D4')],
    'concert': [(69.98,1.82,-36,'D3 A3'),(70.14,1.79,-37,'F#4'),(70.26,1.81,-38,'A4 D5')]
}

def keynum(pitch):
    for a,b in [('Bb','A#'),('Eb','D#'),('Ab','G#')]:
        pitch=pitch.replace(a,b)
    return note(pitch)

def answers(sound, st, n):
    layer=np.zeros((n,2))
    rng=np.random.default_rng(283)
    for inst,cues in [('steinway',RESPONSES),('harp',HARP)]:
        for at,dur,level,keys in cues.get(sound,[]):
            start=at
            for i,key in enumerate(keys.split()):
                gain=level-i*1.75+rng.uniform(-.5,.5)
                e=Event(0,0,inst,keynum(key),gain,dur,0.,'left',layer=2 if inst=='steinway' else 1)
                if inst=='steinway':
                    x,offset=keyboard(e,st.record(e),.71*dur,dur)
                else:
                    x,offset=attack_note(e,st.record(e),dur,rng)
                transfer(layer,start+offset+rng.normal()*.006,x)
                start+=rng.uniform(.018,.041)
    return filt(layer,36,'high')

def shade(sound, x, t):
    def curve(points):
        return PchipInterpolator(*zip(*points))(np.clip(t,points[0][0],points[-1][0]))[:,None]
    if sound=='arch':
        x*=amplitude(curve([(0,3),(9,3.3),(12,.5),(16,-1.9),(30,0),(34,-.6),(40,2.6),
                            (47,1.3),(49,-1),(57,-1),(60,1.1),(68,.2),(72,-.8),(86,.15)]))
        mask=curve([(0,0),(14,0),(16,.6),(30,.5),(33,0),(48,0),(49,1),(61,.6),(65,0)])
        x+=mask*(peaking(peaking(x,429,1.42,-2.25),1382,.86,-1.35)-x)
        x*=amplitude(curve([(0,0),(15,0),(16,-1.2),(29,0),(47,0),(49,-1.5),(51,-2.),(53,0),(55,-1.5),(57,-2.),(59,0)]))
    if sound=='page':
        # Locally reduce finger slides, keeping the guitar body and the rest of the attack.
        narrow=np.zeros(len(x))
        for at in (6.87,10.56,12.61,15.08,18.32,26.54,28.78,29.97,32.65,33.06,
                   63.70,68.54,72.52,75.88,78.50,83.65):
            a,b=round((at-.094)*SR),round((at+.153)*SR)
            narrow[a:b]=ease((t[a:b]-at+.094)/.058)*ease((at+.153-t[a:b])/.115)
        x+=narrow[:,None]*(peaking(peaking(x,3650,.57,-10.8),1870,1.2,-5.55)-x)
        x*=amplitude(curve([(0,-1.86),(3,0),(6,.3),(19,.66),(24,0),(82,-.45),(89,0)]))
    if sound=='plaza':
        # Make room for the piano to answer the low reeds in the bridge.
        mask=curve([(0,0),(38.84,0),(39.37,1),(44.19,1),(46,.67),(50,.45),(58,.83),(59,0)])
        x+=mask*(peaking(peaking(x,798,.74,-2.8),2232,.61,-4.3)*.52-x)
    if sound=='pond':
        x*=amplitude(curve([(0,2.5),(9,2.1),(15,.1),(26,0),(42,.46),(62,-.35),(74,-1.2),(81,.34)]))
    if sound=='grove':
        # Ease the violin's most exposed phrase on small speakers.
        violin=curve([(0,0),(18,0),(21.9,.45),(23,.92),(30,1),(33,0),
                      (65,0),(67,.82),(70,.9),(71.3,.12),(77,.27),(80,0)])
        mellow=peaking(peaking(peaking(x,838,2,-2.35),1695,1.4,-2.5),3190,.68,-4.3)
        x+=violin*(mellow*.91-x)
        x*=amplitude(curve([(0,.56),(16,.45),(19,-1.55),(25,0),(39,1.38),(54,.21),(71,-.87),(84,0)]))
    return x

def balance(x):
    # A linked, slow fader. Ignore the floor during rests and on the natural tail.
    samples=SR//20
    p=(x*x).mean(axis=1)
    p=np.pad(p,(0,(-len(p))%samples)).reshape(-1,samples).mean(axis=1)
    window=gaussian_filter1d(p,16,mode='nearest')
    level=db(np.sqrt(window))
    movement=np.clip((-24.-level)*.47,-4.4,4.9)*ease((level+49)/12)
    gain=gaussian_filter1d(movement,10,mode='nearest')
    curve=np.interp(np.arange(len(x)),samples*(np.arange(len(gain))+.5),gain)
    return x*amplitude(curve)[:,None]

def master(x,target=-16.3):
    delta=target-loudness(x)
    for _ in range(3):
        y,reduction=limit(x*amplitude(delta),-2.28)
        err=target-loudness(y)
        if abs(err)<.012:break
        delta+=err
    y*=amplitude(min(0.,-2.15-true_peak(y)))
    return y,dict(peak_control_db=round(float(max(reduction)),3),
                  controlled_fraction=round(float(np.mean(reduction>.25)),6))

def mix(sound,source):
    rate,s=wavfile.read(source)
    if rate!=SR or s.ndim!=2 or s.shape[1]!=2 or s.dtype.kind!='i':
        raise ValueError('Expected a stereo 48 kHz PCM session')
    start,stop,width,send,eq=SETTINGS[sound]
    x=s.astype(float)/(2**(8*s.itemsize-1))
    n=round(stop*SR)
    if sound=='concert':
        assert len(x)==70*SR
        # The web score is circular. Reuse the film's resolving cadence in the
        # same meter, with a short overlap during the final dominant chord.
        sr,ending=wavfile.read(source.with_name('cadence.wav'))
        assert sr==SR and len(ending)==90*SR
        ending=ending.astype(float)/(2**(8*ending.itemsize-1))
        x=np.pad(x,((0,n-len(x)),(0,0)))
        overlap=round(.78*SR)
        from_sample=70*SR-overlap
        w=ease(np.arange(n-from_sample)/overlap)[:,None]
        x[from_sample:]=x[from_sample:]*(1.-w)+ending[85*SR-overlap:]*w*.84
    elif len(x)<n:
        raise ValueError('Incomplete performance')
    x=x[:n].copy()
    t=np.arange(n)/SR
    x=filt(x,32,'high')
    # Leave the stage itself alone, but centre performances with channel imbalance.
    trim=.49*db(rms(x[:,1])/rms(x[:,0]))
    x*=amplitude(np.array([trim,-trim]))
    mid=x.mean(axis=1,keepdims=True)
    x=mid+width*(x-mid)
    for spec in eq:x=peaking(x,*spec)
    x*=amplitude(-22.-loudness(x))
    x=shade(sound,x,t)
    x=balance(x)
    st=Studio()
    layer=answers(sound,st,n)
    if sound=='concert':
        # Only the 70 s performance has timed key motion.
        x*=ease(t/.14)[:,None]
    reverberation=room(x*amplitude(send)+layer*amplitude(-10.8))
    a=round(start*SR)
    y=(x+layer+reverberation)[a:]
    y*=ease((t[a:,None]-start)/.045)*ease((stop-t[a:,None])/1.08)
    y,stats=master(y)
    stats['sample_ids']=sorted(st.used)
    stats['original_sha256']=digest(source)
    if sound=='concert':stats['cadence_source_sha256']=digest(source.with_name('cadence.wav'))
    return y,stats

def check(y):
    return dict(samples=len(y),duration=round(len(y)/SR,4),lufs=round(loudness(y),3),
                correlation=round(float(np.corrcoef(y.T)[0,1]),4),
                lr_delta_db=round(float(db(rms(y[:,0])/rms(y[:,1]))),3),
                end_dbfs=round(float(db(np.max(abs(y[-480:])))),2))

def process(src,out,selected):
    out.mkdir(parents=True,exist_ok=True)
    for sound in selected:
        src_wav=src/(sound+'.wav')
        dest=out/(sound+'.wav')
        mp3=dest.with_suffix('.mp3')
        meta=dest.with_suffix('.json')
        if any(p.exists() for p in (mp3,dest,meta)):
            raise FileExistsError('Use a fresh output location')
        y,stats=mix(sound,src_wav)
        y=write_pcm(dest,y,186215)
        stats.update(check(y))
        stats['master']=run_ebu(dest)
        stats['sha256']=digest(dest)
        subprocess.run([ffmpeg(),'-loglevel','error','-nostdin','-n','-i',str(dest),
                        '-codec:a','libmp3lame','-q:a','2','-metadata','title='+NAMES[sound][0]+' / '+NAMES[sound][1],
                        '-metadata','artist=Qianyi Liu','-metadata','album=Courts of Light / West Campus Suite',
                        '-metadata','track='+str(list(SETTINGS).index(sound)+1),
                        '-metadata','comment=Original AI-assisted instrumental score for the Stony Brook campus walk.',
                        '-metadata','genre=Soundtrack',str(mp3)],check=True)
        stats['mp3']=run_ebu(mp3)
        stats['mp3_bytes']=mp3.stat().st_size
        stats['mp3_sha256']=digest(mp3)
        pcm=subprocess.run([ffmpeg(),'-loglevel','error','-nostdin','-xerror','-i',str(mp3),
                            '-f','f32le','-'],check=True,capture_output=True).stdout
        assert len(pcm)==len(y)*8
        mp3decoded=np.frombuffer(pcm,dtype='<f4').reshape(-1,2)
        stats['mp3_match']=round(float(np.corrcoef(y.mean(1),mp3decoded.mean(1))[0,1]),6)
        meta.write_text(json.dumps(stats,indent=2)+'\n',encoding='utf-8')
        print(sound,stats['duration'],stats['mp3'],stats['lr_delta_db'],stats['peak_control_db'],stats['mp3_match'],flush=True)
        if not (stats['mp3']['dBTP']<=-1.25 and stats['mp3_match']>.985 and abs(stats['lufs']+16.3)<.35):
            raise RuntimeError('Inspect '+sound)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('session',type=Path)
    p.add_argument('out',type=Path)
    p.add_argument('movements',nargs='*')
    args=p.parse_args()
    process(args.session,args.out,args.movements or SETTINGS)
