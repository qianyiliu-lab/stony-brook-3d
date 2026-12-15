"""Shared floating-point stage and exact PCM helpers."""
from functools import lru_cache
from fractions import Fraction
import hashlib
from pathlib import Path
import shutil
import os
import wave
import numpy as np
from scipy import signal
from scipy.io import wavfile
from session import HERE, SR

TAU = 2*np.pi


def ffmpeg():
    tool = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
    if tool:
        return tool
    for exe in (HERE.parent.parent / '.tools/imageio_ffmpeg/binaries').glob('*.exe'):
        return str(exe.resolve())
    raise FileNotFoundError("Set FFMPEG to a local FFmpeg executable.")


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def amplitude(g):
    return 10.**(g*.05)


def db(x):
    return 20*np.log10(np.maximum(1.e-12, x))


def rms(x):
    return np.sqrt(np.mean(x*x,dtype=np.float64)+1.e-23)


def set_level(x, level, t=0):
    n = int(t*SR) if t else len(x)
    return x*(amplitude(level)/rms(x[:n]))


def sec(length):
    return np.arange(round(SR*length))/SR


def ease(x):
    t=np.clip(x,0.,1.)
    return t*t*(3.-2.*t)


def pan(x, p):
    if x.ndim == 1:
        x = x[:,None]
    if np.isscalar(p):
        return x*np.sqrt([1-p,1+p])
    return x*np.sqrt(np.column_stack((1-p,1+p)))


def transfer(dest, t, x, loop=False):
    i = round(t*SR)
    if loop:
        assert len(x)<len(dest)
        i %= len(dest)
        n = min(len(x),len(dest)-i)
        dest[i:i+n] += x[:n]
        if n<len(x):
            dest[:len(x)-n] += x[n:]
    else:
        a,b = max(i,0),min(len(dest),i+len(x))
        if b>a:
            dest[a:b] += x[a-i:b-i]


@lru_cache(maxsize=128)
def sos(cut, typ, order):
    return signal.butter(order,cut,btype=typ,fs=SR,output='sos')


def filt(x,cut,typ="low",order=2):
    return signal.sosfilt(sos(cut,typ,order),x,axis=0)


def varispeed(x, orig, speed=1.):
    if orig==SR and speed==1:
        return x.copy()
    ratio=Fraction(float(SR/(orig*speed))).limit_denominator(1700)
    return signal.resample_poly(x,ratio.numerator,ratio.denominator,axis=0,window=('kaiser',8.6))


def read_pcm(path):
    fs,x = wavfile.read(path)
    assert fs==SR and x.dtype==np.int32 and x.shape[1]==2
    return x/2**31


def write_pcm(path, x, seed):
    assert x.shape[1]==2 and np.max(np.abs(x))<.999
    rng=np.random.default_rng(seed)
    with wave.open(str(path),"wb") as f:
        f.setparams((2,3,SR,len(x),'NONE','not compressed'))
        for i in range(0,len(x),SR):
            chunk=x[i:i+SR]
            y=np.rint(chunk*8388608 + rng.random(chunk.shape)-rng.random(chunk.shape)).astype('<i4')
            f.writeframesraw(y.view(np.uint8).reshape(-1,4)[:,:3].tobytes())
    with wave.open(str(path),"rb") as f:
        assert f.getparams()[:4]==(2,3,SR,len(x))
    check=read_pcm(path)
    assert np.max(abs(check-x))<2.e-7
    return check
