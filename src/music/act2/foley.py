"""Sound design pass. Real wind, birds, cascades and pages, edited against the picture.

The outdoor recordings are from a public park in Australia, not from SBU.
All other atmospheric gestures are physically modelled or derived from filtered noise.
"""
import io
from functools import lru_cache
import subprocess
import warnings
import wave
import zipfile
import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.interpolate import PchipInterpolator
from audio import amplitude as amp, ease, filt, ffmpeg, pan, rms, set_level, sec, TAU, transfer, varispeed
from session import CLOCK, T, FPS, SR, time_at
from fetch import CACHE

PAGES = 'BookFlip_SFX.zip'
WATER = 'water-splash-slime-sfx.zip'


def field(kind, offset, seconds):
    f=CACHE/f"park_ambience_{kind}.wav"
    with wave.open(str(f),"rb") as w:
        assert w.getnchannels()==2 and w.getframerate()==SR
        w.setpos(round(offset*SR))
        data=w.readframes(round(seconds*SR))
        if w.getsampwidth()==2:
            return np.frombuffer(data,'<i2').reshape(-1,2)/32768.
        raw=np.frombuffer(data,'u1').reshape(-1,3)
        full=np.zeros((len(raw),4),dtype='u1')
        full[:,1:]=raw
        return full.view('<i4').reshape(-1,2)/2147483648.


@lru_cache(maxsize=16)
def prop(archive, name):
    with zipfile.ZipFile(CACHE/archive) as z:
        data=z.read(name)
    if name.endswith(".wav"):
        with warnings.catch_warnings():
            warnings.filterwarnings("ignore",category=wavfile.WavFileWarning)
            rate,x=wavfile.read(io.BytesIO(data))
        if x.ndim==1:
            x=np.repeat(x[:,None],2,axis=1)
        return varispeed(x.astype(float),rate)
    x=subprocess.check_output([ffmpeg(),'-v','error','-i','pipe:0','-ac','2','-ar',str(SR),
                               '-f','f32le','pipe:1'],input=data)
    return np.frombuffer(x,'<f4').reshape(-1,2).astype(float)


def fade(x, attack, release):
    t=np.arange(len(x))/SR
    return x*(ease(t/attack)*ease((t[-1]-t)/release))[:,None]


def shade_source(x,archive):
    return .38*x+.62*filt(x,2450 if archive==WATER else 3050,order=1)


def bed(rng, t, lo, hi, spread):
    common=filt(rng.standard_normal(len(t)),(lo,hi),'band')
    sides=filt(rng.standard_normal((len(t),2)),(lo,hi),'band')
    return set_level(common[:,None]*np.sqrt(1-spread**2)+sides*spread,0)


class Foley:
    def __init__(self):
        self.mix=np.zeros((round(T[-1]*SR),2),np.float32)
        self.rng=np.random.default_rng(171427)
        self.U=self.rng.uniform

    def lay(self,at,x,scene=None,level=0):
        # An optional integer points to the shot receiving the incoming J-cut.
        k=min(17,max(0,int(at//5))) if scene is None else scene
        t=time_at(at*1.6)+CLOCK["fx_offsets_frames"].get(str(k),0)/FPS
        transfer(self.mix,t,x*amp(level))

    def outdoors(self,kind,start,stop,offset,level,fadein,fadeout,lo,hi,stereo,scene):
        length=time_at(stop*1.6)-time_at(start*1.6)
        x=field(kind,offset,length)
        x=filt(x,(lo,hi),'band')
        x=stereo*x+(1-stereo)*x.mean(axis=1)[:,None]
        self.lay(start,fade(set_level(x,level),fadein,fadeout),scene)

    def source(self,at,archive,file,gain,speed,position,hi,lo=100,trim=0,length=None,room=.0):
        x=prop(archive,file)[round(trim*SR):]
        if length:
            x=x[:round(length*SR)]
        x=varispeed(x,SR,speed)
        x=filt(x,(lo,hi),'band')
        x=fade(x,.002,min(.096,len(x)/SR*.22))
        x=set_level(x,gain)
        # Near-field transients need a soft edge when placed behind the orchestra.
        limit=amp(-23 if archive==WATER else -25)
        x=limit*np.tanh(x/limit)
        x=shade_source(x,archive)
        self.lay(at,pan(x,position))
        if room:
            y=filt(x[:,::-1],3400)
            for d,g in [( .019,.28),(.041,.2),(.068,.14),(.101,.08),(.136,.064),(.196,.047)]:
                self.lay(at+d,pan(y*g*room,-position*.57))

    def drop(self,at,frequency,gain,position):
        # Cavity pinches off, then the trapped bubble runs up in pitch as it rises.
        t=sec(.43)
        y=np.zeros(len(t))
        for start,ratio,decay,detune,level in [
                (.001,1.,.051,.28,1.),(.004,1.98,.031,.19,.37),(.013,.67,.062,.15,.51),
                (.037,1.31,.024,.27,.24),(.045,2.22,.017,.32,.12)]:
            u=np.maximum(0,t-start)
            ph=TAU*frequency*ratio*u*(1+.51*detune*u/decay)
            y+=level*np.sin(ph)*ease(u/.002)*np.exp(-u/decay)
        wet=filt(self.rng.normal(size=len(t)),(1200,7200),'band')
        y+=wet*(.81*np.exp(-t*120)+.17*np.exp(-t*22))*ease(t/.0008)
        y=set_level(y*ease((t[-1]-t)/.061),gain,.1)
        self.lay(at,pan(y,position))
        for dt,loss in ((.027,-14),(.047,-17),(.076,-19),(.129,-23),(.194,-26),(.292,-30)):
            self.lay(at+dt,pan(filt(y,3200),self.U(-.83,.83)),level=loss)

    def movement(self,at,before,after,gain,side,hi,scene):
        t=sec(before+after)
        x=bed(self.rng,t,60,245,.45)
        x+=bed(self.rng,t,230,1360,.78)*.52
        x+=bed(self.rng,t,1320,hi,.88)*.13
        u=(t-before)
        amp_env=(ease(t/before)**2*ease((t[-1]-t)/after)**2)
        x*=amp_env[:,None]
        self.lay(at-before,pan(x,side*np.tanh(2.8*u)),scene,level=gain)

    def points(self,start,end,level,mode,scene):
        # Individual chalk and graphite contacts pass across the stereo field.
        # At the render desk they thin out as the image converges.
        t=sec(end-start)
        rel=t/t[-1]
        x=np.zeros((len(t),2))
        total=int(t[-1]*(315 if mode=="resolve" else 156))
        for j in range(total):
            pos=self.U(0,t[-1])
            if mode=='resolve':
                pos=pos**1.65/t[-1]**.65
            length=self.U(.012,.064)
            s=sec(length)
            cutoff=self.U(810,4450)
            grain=filt(self.rng.normal(size=len(s)),(cutoff*.62,cutoff*1.8),'band')
            grain*=ease(s/.005)*ease((length-s)/.008)*np.exp(-s*1.8/length)
            grain*=self.U(.21,1.)**1.23
            place=(pos/t[-1]-.5)*1.42 if mode=="line" else self.U(-.91,.91)
            transfer(x,pos,pan(grain,place))
        x=set_level(x,0)*.49+bed(self.rng,t,510,3100,.54)*.51
        if mode=='resolve':
            x*=(1-rel[:,None])**1.8
        else:
            x=pan(x,-.55+1.1*rel)
        self.lay(start,fade(x,.19,.22),scene,level=level-2.5)

    def floors(self):
        # Rubber sole, small heel impact, then a diffuse lobby return.
        for i,at in enumerate((30.53,31.07,31.61,32.13)):
            t=sec(.49)
            heel=filt(self.rng.normal(size=len(t)),(95,350),'band')
            grit=filt(self.rng.normal(size=len(t)),(950,2900),'band')
            env=ease(t/.009)*np.exp(-t*26)
            slide=ease((t-.065)/.054)*ease((.268-t)/.133)
            foot=set_level(heel*env+.144*grit*(env*.61+slide*.22),-44-i,.22)
            place=.31-.14*i
            self.lay(at,pan(foot,place))
            for gap in (.027,.049,.09,.131,.175):
                self.lay(at+gap,pan(foot,-place),level=-11.-70*gap)

    def ripples(self,start,duration,level,where):
        t=sec(duration)
        x=np.zeros((len(t),2))
        for onset in np.sort(self.rng.uniform(.05,duration-.6,9)):
            pos=where+self.U(-.19,.19)
            d=self.U(.38,1.03)
            u=sec(d)
            wake=filt(self.rng.standard_normal(len(u)),(276,1980),'band')
            wake*=ease(u/(.49*d))*ease((u[-1]-u)/(.87*d))*self.U(.17,.43)
            transfer(x,onset,pan(wake,pos))
            for _ in range(21):
                tau=sec(.081)
                f=np.exp(self.U(np.log(570),np.log(4100)))
                ph=TAU*f*tau*(1+self.U(1.69,7.1)*tau)
                y=(np.sin(ph)+self.rng.standard_normal(len(tau))*.29)
                y*=ease(tau/.002)*np.exp(-tau*self.U(67,147))*self.U(.023,.12)
                transfer(x,onset+self.U(.03,d*.79),pan(y,pos+self.U(-.23,.23)))
        self.lay(start,fade(set_level(x,level),.28,.54))

    def waterline(self):
        self.outdoors("river", -.38,2.86,219.7,-40,.33,1.54,154,7000,.83,0)
        self.source(.046,WATER,"splash_03.ogg",-44,.84,.12,6700,160,0,.44,.8)
        self.drop(.075,590,-32.5,-.09)
        self.drop(.312,1528,-45,.36)
        self.outdoors("river",50.76,55.29,73.16,-40.1,1.38,.93,220,5400,.89,10)
        self.source(52.09,WATER,"loop_water_03.ogg",-46,.87,-.19,6200,240,.32,2.21,.46)
        self.drop(53.41,1340,-43.5,.27)
        self.outdoors("river",59.27,65.68,214.25,-36.8,1.06,1.37,100,10300,1.,12)
        self.outdoors("river",61.57,64.38,267.01,-39.8,.78,1.23,178,5900,.63,12)
        self.source(62.32,WATER,"loop_water_03.ogg",-45.1,1.11,.17,7000,180,.22,2.15)
        self.outdoors("river",64.31,70.87,72.68,-45.6,1.44,1.53,140,3700,.73,13)
        self.outdoors("river",69.31,75.13,225.61,-44.5,1.22,1.21,164,3900,.82,14)
        for at,no,gain,speed,position in [
                (65.71,12,-45,.78,-.37),(67.74,2,-44,.73,.22),
                (70.33,11,-44,.66,-.27),(73.31,2,-45,.82,.41)]:
            self.source(at,WATER,f"splash_{no:02d}.ogg",gain,speed,position,5950,155,0,None,.34)
        self.ripples(65.19,4.94,-49.2,-.31)
        self.ripples(69.96,4.85,-47.6,.16)
        self.outdoors("river",85.32,89.12,220.43,-48,1.79,2.41,180,5600,.9,17)

    def places(self):
        self.outdoors("wind",1.32,5.78,47.28,-42,1.81,1.44,125,5100,.91,0)
        self.outdoors("wind",5.02,9.14,101.25,-46,.62,1.43,92,3900,.65,1)
        self.outdoors("wind",14.55,20.62,31.45,-43,.98,1.5,90,4500,.8,3)
        self.outdoors("wind",19.49,25.57,54.04,-39.5,.89,1.21,117,7900,1.,4)
        self.source(22.69,PAGES,"BookFlip11.wav",-47,.83,.2,4600,135,room=.33)
        self.floors()
        self.source(36.54,PAGES,'BookFlip13.wav',-49,.87,-.27,5000,210,room=.74)
        self.source(38.71,PAGES,'BookFlip10.wav',-45.7,.95,.29,5300,180,room=.74)
        self.outdoors("wind",54.67,60.12,99.94,-44.8,1.39,1.25,88,3800,.76,11)
        self.outdoors("wind",65.31,70.49,59.06,-42.1,.93,1.3,105,5300,.75,13)
        self.outdoors("wind",70.04,75.37,37.14,-43,.87,1.4,95,4100,.9,14)
        self.outdoors("wind",78.41,85.73,44.93,-43,1.59,1.93,89,4500,.8,16)
        for start,stop,gain in [(29.83,40.87,-55.4),(39.8,50.38,-54.4),(50.23,55.6,-55)]:
            t=sec(stop-start)
            x=bed(self.rng,t,55,370,.58)+.18*bed(self.rng,t,470,2500,.72)
            self.lay(start,fade(x,1.12,1.19),level=gain)

    def details(self):
        self.points(6.83,9.37,-43.5,"line",1)
        self.points(10.32,12.26,-44.9,"line",2)
        self.points(13.31,14.86,-46.3,"line",2)
        self.points(15.97,17.27,-46.8,"line",3)
        self.points(25.21,26.72,-44.7,"line",5)
        self.points(40.37,43.99,-40.6,"resolve",8)
        for at,pre,tail,gain,p,max_hz,k in [
                (5.,1.2,1.32,-37,-.49,5800,1),(7.54,.74,.82,-42.5,.65,6200,1),
                (10.,.94,.97,-39.3,-.55,4950,2),(12.6,.73,.95,-41.2,.64,4100,2),
                (15.,1.58,1.2,-37,-.56,3900,3),(20.,.74,.84,-43,.21,7400,4),
                (25.,1.36,1.37,-37,.42,5500,5),(27.47,.87,.99,-40,-.71,6800,5),
                (30.,.87,1.21,-41,.31,4800,6),(35.,1.1,.88,-42,.47,3650,7),
                (40.,1.28,1.44,-37.8,-.53,4600,8),(42.43,.87,1.16,-40,.4,5900,8),
                (50.,1.53,1.46,-39.5,-.4,4400,10),(55.,.87,1.03,-40.8,.61,3800,11),
                (60.,1.6,1.71,-36.3,-.4,5950,12),(65.,.85,.93,-40,.25,4100,13),
                (70.,1.09,1.17,-39.2,-.55,6800,14),(75.,1.51,1.99,-35,.54,6400,15),
                (80.,1.51,2.21,-38,-.61,4350,16),(85.,1.73,1.89,-37,.32,4700,17)]:
            self.movement(at,pre,tail,gain,p,max_hz,k)

    def render(self):
        self.waterline()
        self.places()
        self.details()
        return fade(filt(self.mix,(34,15000),'band'),.012,2.18).astype(np.float32)
