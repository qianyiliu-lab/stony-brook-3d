"""Conform the camera gate and the actual Blender desk recordings in frame units.
This module only chooses frames. FFmpeg performs colour conversion and encoding.
Media paths start at the reconstruction root. One integer frame is 2000 samples.
"""
from __future__ import annotations
import json, sys, os, math, struct
from pathlib import Path
from dataclasses import dataclass
from functools import cache
from typing import Optional
ROOT=Path(__file__).resolve().parent.parent
FP=ROOT/'picture'
FPS=24
MIX=FP/'mix'
TICK=48000//FPS

@dataclass(frozen=True)
class Piece:
    key: str
    folder: str
    shot: str
    frames: tuple
    at: int
    handling: str='scene'
    ox: float=.5
    oy: float=.5
    correction: str=''
    def __post_init__(self):
        assert self.frames and self.at>=0 and min(self.frames)>=0
        assert 0<=self.ox<=1. and 0<=self.oy<=1.
    @property
    def length(self):return len(self.frames)
    @property
    def tail(self):return self.at+self.length
    def source(self,i):
        if self.handling=='realtime':
            return FP/'web'/self.folder/f'{self.shot}.mkv'
        subdir='ui' if self.handling=='desk' else 'plates'
        return FP/subdir/self.folder/f'{self.shot}_{i:04d}.png'
    def crop(self,portrait=False):
        """The full gate has 2160 scanlines at 2560 px wide, not cropped 16x9 footage.
        Desktop recordings are authored twice. Preserve the edges of the editor."""
        path=self.source(self.frames[0])
        if self.handling=='realtime':
            w,h=log(path.with_suffix('.json'))[0]['size']
        else:w,h=png_size(path)
        aw,ah=(9,16) if portrait else (16,9)
        s=min(w/aw,h/ah)
        cw,ch=round(aw*s),round(ah*s)
        x=round(self.ox*(w-cw));y=round(self.oy*(h-ch))
        return cw,ch,x,y
    def report(self):
        return dict(key=self.key,incl=self.at,excl=self.tail,seconds=[self.at/FPS,self.tail/FPS],
                    first_pcm_sample=self.at*TICK,source=self.source(self.frames[0]).relative_to(ROOT).as_posix(),
                    take=self.frames,handling=self.handling)
    def check(self):
        assert not any(u>v for u,v in zip(self.frames,self.frames[1:]))
        paths={self.source(i) for i in self.frames}
        for f in paths:
            if not f.is_file() or f.stat().st_size<=500:raise FileNotFoundError(str(f))
        if self.handling=='realtime':
            ledger=log(self.source(0).with_suffix('.json'))
            assert len(ledger)>self.frames[-1]
            assert all(ledger[i]['label']==self.shot and ledger[i]['id']==i and ledger[i]['size']==ledger[0]['size'] for i in self.frames)
            return
        assert len({png_size(f) for f in paths})==1
        if self.handling=='desk':
            folder=next(iter(paths)).parent
            data='development.json' if self.shot=='develop' else 'sessions.json'
            inventory=log(folder/data)
            names={e.get('file',e.get('id')) for e in inventory}
            assert {p.name for p in paths}.issubset(names)
        else:
            data=next(iter(paths)).parent/'records.jsonl'
            records=log(data)
            seen={r['frame']:r for r in records if r['camera']==self.shot}
            assert all(i in seen for i in self.frames), (self.shot,len(seen))
            assert all(list(png_size(self.source(i)))==seen[i]['resolution'] for i in self.frames)
            if self.key in ('cabinet','wire','grand','closing') :
                # Keyboard animation on the source timeline begins 40 s into the track.
                assert all(seen[i]['animation_frame']==self.at+j-40*FPS+1 for j,i in enumerate(self.frames))
@cache
def log(path):
    raw=path.read_text(encoding='utf8')
    if path.suffix=='.jsonl':return [json.loads(s) for s in raw.splitlines() if s.strip()]
    return json.loads(raw)

@cache
def png_size(path):
    with path.open('rb') as f:
        h=f.read(24)
        assert len(h)==24 and h.startswith(b'\x89PNG\r\n\x1a\n'),str(path)
        return struct.unpack('>II',h[16:24])

def native(at,group,shot,count,start=0,**kw):
    return Piece(kw.pop('key',shot),group,shot,tuple(range(start,start+count)),at,**kw)

def desk(at,tall,shot,count,start=0,rev='03',**kw):
    return Piece(kw.pop('key',shot),('tall' if tall else 'wide')+rev,shot,
                 tuple(range(start,start+count)),at,'desk',**kw)

def develop(at,tall,count):
    # Real accumulated samples. Skip initialization and blank frames, keep the
    # final denoise; log-spaced screenshots already favour the first noisy pass.
    group='frontDeskV' if tall else 'frontDesk'
    sources=log(FP/'ui'/group/'development.json')
    start,end=(13 if tall else 15),len(sources)-1
    ids=[]
    for i in range(count):
        t=i/(count-1)
        f=t*(1.387-.387*t)
        ids.append(round(start+f*(end-start)))
    assert len(set(ids))==len(ids) and sources[ids[-1]]['status']=='final'
    return Piece('cycles',group,'develop',tuple(ids),at,'desk',.32 if tall else .5)

def performance(portrait=False):
    """40–50 s. 5 s to build and render, 5 s of the mechanism and stage."""
    return [
        native(960,'layout','assemble',45,handling='clay'),
        develop(1005,portrait,55),
        Piece('result','converged','proscenium',(59,)*20,1060,'release'),
        native(1080,'reprise','cabinet',45,ox=.476,oy=.489),
        native(1125,'action','wire',30,ox=.528,oy=.496),
        native(1155,'action','closing',45,key='grand',ox=.418,oy=.417)
    ]
def ensure_continuity(pieces):
    for a,b in zip(pieces,pieces[1:]):
        assert a.tail==b.at,(a.key,a.tail,b.key,b.at)
    names=[c.key for c in pieces]
    assert len(names)==len(set(names)),names
    for c in pieces:c.check()
    return pieces
def plan(ed,portrait):
    if ed=='stage':return performance(portrait)
    if ed=='steps':return [native(927,'foyer','rail',33,ox=.503,oy=.433)]
    if ed=='study':
        return [desk(600,portrait,'panels',60,rev='02'),desk(660,portrait,'brick',36,rev='02')]
    from sequence import program
    return program(ed,portrait)
if __name__=='__main__':
    for tall in [False,True]:
        for q in sys.argv[1:] or ['stage']:
            for p in ensure_continuity(plan(q,tall)):print(p.key,p.at,p.length,p.crop(tall))
