"""Continuous listening edition of the walk (fixed order; the browser varies the order)."""
import argparse
from pathlib import Path
import json
import subprocess
import wave
import sys
import numpy as np

sys.path.insert(0,str(Path(__file__).resolve().parent.parent / 'act2'))
from audio import SR, ffmpeg, digest, read_pcm
from mastering import run_ebu

# Outgoing tail in seconds. Incoming music begins under the dying chord.
PROGRAM = [('arch',2.25),('bricks',1.42),('grove',.79),('page',1.77),
           ('plaza',2.45),('pond',1.22),('concert',1.42),('dusk',0)]

def build(folder,out):
    wav=out.with_suffix('.wav')
    mp3=out.with_suffix('.mp3')
    meta=out.with_suffix('.json')
    if any(f.exists() for f in [wav,mp3,meta]):
        raise FileExistsError('Choose a fresh album name')
    def write(block):
        if np.max(np.abs(block))>=.96:
            raise ValueError('Check overlap peaks')
        for start in range(0,len(block),SR):
            x=np.rint(block[start:start+SR]*8388608).astype('<i4')
            master.writeframesraw(x.view(np.uint8).reshape(-1,4)[:,:3].tobytes())
    tail=None
    cues={}
    with wave.open(str(wav),'wb') as master:
        master.setparams((2,3,SR,0,'NONE','not compressed'))
        for name,overlap in PROGRAM:
            y=read_pcm(folder/(name+'.wav'))
            cues[name]=round(master.tell()/SR,3)
            if tail is not None:
                t=np.arange(len(tail))/SR
                # As in the walk, only fade up the very beginning of the incoming phrase.
                y[:len(t)]=tail*(1-t/overlap_in)[:,None]+y[:len(t)]*np.minimum(1,t/.14)[:,None]
            stop=len(y)-round(overlap*SR)
            write(y[:stop])
            tail=y[stop:].copy()
            overlap_in=overlap
        count=master.tell()
    subprocess.run([ffmpeg(),'-nostdin','-loglevel','error','-n','-i',str(wav),
        '-codec:a','libmp3lame','-q:a','2','-metadata','title=漫步石溪 / West Campus Suite',
        '-metadata','album=Courts of Light','-metadata','artist=Qianyi Liu',
        '-metadata','comment=An original AI-assisted score for the Stony Brook campus walk.',
        '-metadata','genre=Soundtrack',str(mp3)],check=True)
    result={'cues':cues,'sample_rate':SR,'sample_frames':count,'seconds':count/SR}
    for path in (wav,mp3):
        levels=run_ebu(path)
        assert levels['dBTP']<-1.3 and -17<levels['LUFS_I']<-16
        result[path.suffix[1:]]={'sha256':digest(path),'bytes':path.stat().st_size,**levels}
    with subprocess.Popen([ffmpeg(),'-xerror','-nostdin','-loglevel','error','-i',str(mp3),'-f','s16le','-'],
                          stdout=subprocess.PIPE) as proc:
        size=0
        while block:=proc.stdout.read(1024*1024):
            size+=len(block)
        assert proc.wait()==0 and size==count*4
    meta.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(result)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('out',type=Path,help='base path without extension')
    args=parser.parse_args()
    build(args.folder,args.out)
