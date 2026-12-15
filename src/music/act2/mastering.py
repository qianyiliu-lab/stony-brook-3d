"""Linked stereo dynamics, BS.1770 integrated loudness and true-peak verification."""
import json
import re
import subprocess
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.ndimage import maximum_filter1d
from audio import (SR, amplitude, db, rms, digest, read_pcm, write_pcm, ffmpeg, filt)
from session import HERE, TEMP, FPS, CLOCK, LOOP_S, T


def loudness(x):
    # Weight once at 48 kHz. For stereo both K-weighted channels carry unit gain.
    z=signal.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],
                     [1,-1.69065929318241,.73248077421585],x,axis=0)
    z=signal.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],z,axis=0)
    block=SR//10
    count=len(z)//block
    power=np.sum(z[:block*count]**2,axis=1).reshape(count,block).mean(axis=1)
    p=np.convolve(power,np.ones(4)/4,'valid')
    def units(power):
        return -.691+10*np.log10(np.maximum(power,1e-18))
    gate=units(p)>-70
    if not np.any(gate):
        return -120.
    rel=units(p[gate].mean())-10
    return float(units(p[gate&(units(p)>rel)].mean()))


def true_peak(x, loop=False):
    # Four-times interpolation. Overlap handles peaks spanning chunk and loop boundaries.
    size=3*SR
    w=96
    pad=np.pad(x,((w,w),(0,0)),mode='wrap' if loop else 'constant')
    peak=0.
    for i in range(0,len(x),size):
        item=pad[i:i+size+2*w]
        up=signal.resample_poly(item,4,1,axis=0,window=('kaiser',9.0))
        peak=max(peak,float(np.max(np.abs(up[4*w:-4*w]))))
    return float(db(peak))


def memory(x,length):
    k=np.exp(-1/(length*SR))
    return signal.lfilter([1-k],[1,-k],x)


def compressor(x):
    detect=filt(x,57,"high")
    p=memory((detect**2).mean(axis=1),.089)
    above=db(np.sqrt(p))+21.
    reduction=(np.logaddexp(0,above*.84)/.84)*.144
    return x*amplitude(-memory(reduction,.018))[:,None]


def limit(x,ceiling):
    # Catch only the briefest transient crests. Both channels use the same gain.
    peak=np.max(np.abs(x),axis=1)
    over=np.maximum(0.,db(peak)-ceiling)
    guard=maximum_filter1d(over,size=round(SR*.012)+1)
    fast=memory(guard,.00092)
    slow=memory(fast,.025)
    attenuation=np.maximum(fast,slow)
    return x*amplitude(-attenuation)[:,None],attenuation


def finish(x,loop=False):
    target=-14.65
    ceiling=-2.16 if not loop else -2.39
    if loop:
        source=np.vstack([x[-2*SR:],x,x[:SR]])
        view=slice(2*SR,-SR)
    else:
        source=x
        view=slice(None)
    comp=compressor(source)
    trim=target-loudness(comp[view])
    for _ in range(3):
        master, reduction=limit(comp*amplitude(trim),ceiling)
        master=master[view]
        diff=target-loudness(master)
        if abs(diff)<.015:
            break
        trim+=diff
    # A tiny fallback margin covers intersample peaks that do not occur at integer samples.
    safety=min(0.,ceiling+.06-true_peak(master,loop))
    master*=amplitude(safety)
    info=dict(normalization_gain_dB=round(float(trim),4),safety_gain_dB=round(float(safety),4),
              limiter_max_dB=round(float(np.max(reduction[view])),3),
              fraction_limited_over_0p25dB=round(float(np.mean(reduction[view]>.25)),6))
    return master,info


def run_ebu(path):
    r=subprocess.run([ffmpeg(),'-hide_banner','-nostats','-i',str(path),'-af',
                      'ebur128=peak=true:framelog=verbose','-f','null','-'],
                     stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,check=True)
    log=r.stderr.decode('utf8',errors='replace')
    values={}
    for token,key in [('I:','LUFS_I'),('LRA:','LRA_LU'),('Peak:','dBTP')]:
        matches=re.findall(r'\s'+token+r'\s+(-?\d+(?:\.\d+)?)',log)
        values[key]=float(matches[-1])
    return values


def measure(path,x,loop=False):
    starts=[i for i in range(0,len(x),SR*5) if len(x)-i>SR*.4]
    report=dict(sha256=digest(path),sample_rate=SR,channels=2,pcm_bits=24,
                sample_frames=len(x),seconds=len(x)/SR,video_frames=round(len(x)*FPS/SR),
                LUFS_I=round(loudness(x),3),dBTP_4x=round(true_peak(x,loop),3),
                sample_peak_dBFS=round(float(db(np.max(abs(x)))),3),
                stereo_correlation=round(float(np.corrcoef(x.T)[0,1]),4),
                left_minus_right_dB=round(float(db(rms(x[:,0])/rms(x[:,1]))),3),
                by_5s_LUFS_I=[round(loudness(x[i:i+5*SR]),2) for i in starts],
                ffmpeg_ebur128=run_ebu(path))
    mono=np.repeat(x.mean(axis=1)[:,None],2,axis=1)
    report["dual_mono_LUFS_I"]=round(loudness(mono),3)
    if loop:
        delta=x[0]-x[-1]
        neighborhood=np.concatenate([x[-SR//10:],x[:SR//10]])
        differences=np.diff(neighborhood,axis=0)
        report["seam"]={"boundary_step_LR":[round(float(v),7) for v in delta],
                        "step_rms_in_200ms":round(float(rms(differences)),7),
                        "max_relative_step":round(float(np.max(abs(delta))/np.max(abs(differences))),4)}
    else:
        report["last_10ms_peak_dBFS"]=round(float(db(np.max(np.abs(x[-SR//100:])))),3)
    return report


def codec_report(path):
    info=run_ebu(path)
    raw=subprocess.check_output([ffmpeg(),'-v','error','-i',str(path),'-ar',str(SR),
                                 '-ac','2','-f','f32le','pipe:1'])
    samples=np.frombuffer(raw,'<f4').reshape(-1,2)
    info.update(decoded_frames=len(samples),decoded_s=len(samples)/SR,bytes=path.stat().st_size,
                sha256=digest(path))
    return info,samples


def publish(key, audio, directory=HERE):
    loop=key=='loop'
    path=directory/(key+'.wav')
    master,info=finish(audio,loop)
    x=write_pcm(path,master,seed=202612+int(loop))
    assert len(x)==round((LOOP_S if loop else T[-1])*SR)
    metrics=measure(path,x,loop)
    metrics.update(info)
    assert -15<=metrics['LUFS_I']<=-14 and metrics['dBTP_4x']<=-1.5,metrics
    assert -15<=metrics['ffmpeg_ebur128']['LUFS_I']<=-14
    assert metrics['ffmpeg_ebur128']['dBTP']<=-1.5
    print(key,metrics,flush=True)
    return metrics


def publish_mp3(directory=HERE):
    path=directory/'loop.mp3'
    subprocess.run([ffmpeg(),'-y','-v','error','-i',str(directory/'loop.wav'),
                    '-map_metadata','-1','-af','volume=0.4dB','-codec:a','libmp3lame','-ar','48000','-b:a','128k',
                    '-write_xing','1','-id3v2_version','3','-metadata','title=Courts of Light II • Garden',
                    '-metadata','album=Courts of Light','-f','mp3',str(path)],check=True)
    info,samples=codec_report(path)
    assert len(samples)==round(LOOP_S*SR),info
    assert -15<=info['LUFS_I']<=-14 and info['dBTP']<=-1.5,info
    info['seam_step_LR']=[round(float(v),7) for v in (samples[0]-samples[-1])]
    info['bitrate_kbps']=128
    print("mp3",info,flush=True)
    return info


def video_codec_check(directory=HERE):
    path=TEMP/'master-aac-check.m4a'
    subprocess.run([ffmpeg(),'-y','-v','error','-i',str(directory/'master.wav'),
                    '-codec:a','aac','-b:a','256k','-ar','48000',str(path)],check=True)
    info,_=codec_report(path)
    assert -15<=info['LUFS_I']<=-14 and info['dBTP']<=-1.5,info
    assert abs(info['decoded_frames']-round(T[-1]*SR))<1024,info
    print("256 kb/s AAC",info,flush=True)
    return info
