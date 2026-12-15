"""Headless OpenGL 4.2 print pass, sidecar edit records, first-generation encodes.

Run from the project root via 'python picture/cut.py film wide finish'. The
OCIO display transform is already in each camera master. UI plates retain the
actual editor colour values. This pass is deliberately mild on the cameras.
"""
import contextlib, json, os, sys, subprocess, time, hashlib
from pathlib import Path
from dataclasses import dataclass, replace, asdict
from negative import FP, ROOT, FPS, MIX
from cut import RES, TAG, THREADS, command, audit, run
sys.path.insert(0,str(ROOT/'.tools/cutting'))
import moderngl as gl

@dataclass(frozen=True)
class Print:
    # stops, strength of a cubic shoulder, chroma, blend
    density: tuple=(.031,.37,1.032,.89)
    # near PSF, wide PSF, acutance, change in corner transmission
    lens: tuple=(.051,.016,.136,.051)
    white: tuple=(1.012,1.,.984)
    shadows: tuple=(-.009,.002,.013)
    highlights: tuple=(.006,.0,-.012)
    grain: float=.00338
CLEAN=Print(density=(0.,0.,1.,0.),lens=(0.,)*4,grain=0.)
OUTSIDE=Print(density=(.051,.415,1.028,.933),lens=(.041,.009,.11,.013),white=(1.007,1.,1.013),grain=.0021)
TUNGSTEN=Print(density=(.008,.297,1.007,.941),lens=(.056,.016,.184,.081),
    white=(.991,1.,1.036),shadows=(-.009,.003,.015),highlights=(.004,0.,-.004),grain=.00308)
INTERIOR=Print(density=(.017,.352,.996,.892),lens=(.071,.023,.16,.054),white=(.997,1.,1.026))
LAGOON=Print(density=(.042,.372,1.042,.94),lens=(.088,.026,.137,.082),white=(1.016,1.,1.003),grain=.00308)
CUTS={
    **{k:TUNGSTEN for k in ('cabinet','wire','grand','result','rail')},
    **{k:INTERIOR for k in ('mezzanine','red','reading','specimen','loft','lantern','globe')},
    **{k:LAGOON for k in ('bronze','nappe','willow','rust','lift','beads')},
    **{k:CLEAN for k in ('returns','survey','relief','assemble')},
    'lobbyY':replace(INTERIOR,lens=(.080,.022,.093,.024),grain=.00208),
    'offices':replace(INTERIOR,lens=(.055,.028,.086,.072),grain=.00218),
}
def recipe(piece):
    if piece.handling=='desk':return CLEAN
    return CUTS.get(piece.key,OUTSIDE if piece.handling=='realtime' else Print())
def sat(x):return min(1.,max(0.,x))
def ease(x):
    t=sat(x)
    return t*t*(3.-2.*t)
def read(name):return (FP/name).read_text(encoding='utf8')
class Printer:
    def __init__(self,size,words=False):
        self.size=size
        self.ctx=c=gl.create_standalone_context(require=420)
        self.renderer=c.info['GL_RENDERER']
        self.n=size[0]*size[1]*6
        self.running=True
        self.scan=c.texture(size,3,dtype='u2')
        self.final=c.texture(size,4,dtype='u2')
        self.master=c.framebuffer([self.final])
        def target(n):
            opt=c.texture(tuple((v+n-1)//n for v in size),4,dtype='f2')
            opt.repeat_x=opt.repeat_y=False
            return opt,c.framebuffer([opt])
        self.high,self.seed=target(4)
        self.ping,self.pong=target(4)
        self.small,self.inner=target(4)
        self.coarse,self.h1=target(8)
        self.veil,self.h2=target(8)
        def shader(name):
            p=c.program(vertex_shader=read('plates.vert'),fragment_shader=read(name+'.frag'))
            return p,c.vertex_array(p,[])
        self.light,self.extract=shader('diffusion')
        self.blur,self.convolve=shader('convolve')
        self.grade,self.quad=shader('print')
        self.empty=c.texture((1,1),4,b'\0\0\0\0')
        self.black=c.texture((1,1),4,b'\0\0\0\0')
        self.last=None
        self.cues=[]
        self.loader=None
        if words:
            from lettering import Typesetter
            self.loader=Typesetter(c,size)
    def close(self):
        if self.running:
            self.ctx.release()
            self.running=False
    def __enter__(self):return self
    def __exit__(self,*a):self.close()
    def sweep(self,base,dest,dx,dy):
        base.use(1)
        self.blur['delta'].value=(dx,dy)
        dest.use()
        self.convolve.render(vertices=3)
    def print(self,raw,preset,i,*,fade=1.,flash=0.,text=True):
        if len(raw)!=self.n:raise EOFError((i,len(raw),self.n))
        prog=self.grade
        self.scan.write(raw,alignment=1)
        self.scan.use(0)
        if preset.lens[0] or preset.lens[1]:
            # Radius proportional to the smaller gate, regardless of orientation.
            unit=min(self.size)/955.
            dx,dy=(unit/r for r in self.size)
            self.seed.use();self.extract.render(vertices=3)
            self.sweep(self.high,self.pong,1.183*dx,0.)
            self.sweep(self.ping,self.inner,0.,1.183*dy)
            self.sweep(self.small,self.h1,4.744*dx,0.)
            self.sweep(self.coarse,self.h2,0.,4.744*dy)
            self.small.use(1);self.veil.use(2)
        else:
            self.black.use(1);self.black.use(2)
        if self.last!=preset:
            prog['style'].value=preset.density
            prog['balance'].value=preset.white
            prog['blueShade'].value=preset.shadows
            prog['sunbleach'].value=preset.highlights
            prog['optics'].value=preset.lens
            prog['sensitivity'].value=preset.grain
            self.last=preset
        prog['shutter'].value=flash
        prog['fade'].value=fade
        prog['frame'].value=i
        if self.loader is not None and text:ink,rect,params=self.loader.at(i)
        else:ink,rect,params=None,(0.,0.,1.,1.),(0.,0.,1.,0.)
        prog['paint'].value=params
        prog['rect'].value=rect
        (ink or self.empty).use(3)
        self.master.use()
        self.quad.render(vertices=3)
        return self.master.read(components=3,alignment=1,dtype='u2')
def from_encoder():
    return ['-vf','zscale=matrixin=709:matrix=gbr:rangein=limited:range=full,format=gbrp16le,format=rgb48le',
               '-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb48le','-']
def from_pixels(w,h):
    return ['-f','rawvideo','-pix_fmt','rgb48le','-r','24','-s',f'{w}x{h}','-i','pipe:0']
def encoding(proxy,vertical):
    # One final quantisation to a distribution copy. Graphics stay full width
    # through all processing before this final chroma resampling step.
    return ['-vf','format=gbrp16le,zscale=matrixin=gbr:matrix=709:rangein=full:range=limited:dither=error_diffusion,format=yuv420p,setsar=1',
         '-c:v','libx264','-preset','veryfast' if proxy else 'slow',
         '-crf','15' if proxy else ('14.9' if vertical else '14.4'),'-profile:v','high',
         '-g',48,'-bf',3,'-pix_fmt','yuv420p','-threads',THREADS,*TAG,
         '-video_track_timescale',24000,'-movflags','+faststart']
def wait(p):
    code=p.wait()
    if code:raise RuntimeError('Transcode '+str(code))
@contextlib.contextmanager
def pipeio(inArgs,outArgs):
    decoder=command(inArgs+from_encoder())
    encoder=command(outArgs)
    with subprocess.Popen(decoder,stdout=subprocess.PIPE,bufsize=2097152) as d,subprocess.Popen(encoder,stdin=subprocess.PIPE,bufsize=2097152) as e:
        try:
            yield d.stdout,e.stdin
            e.stdin.close()
            remain=d.stdout.read()
            wait(e);wait(d)
            if len(remain):raise RuntimeError('Undelivered bytes '+str(len(remain)))
        finally:
            if d.poll() is None:d.terminate()
            if e.poll() is None:e.terminate()
def final(pieces,paths,index,sound,args):
    size=RES[args.gate];vertical=size[0]<size[1]
    proxy=args.gate in ('tiny','wproxy','vproxy')
    opt=MIX/args.gate
    key=args.edit+('.print' if args.edit=='film' else '.proof')
    target=opt/(key+'.mp4');dest=target.with_suffix('.working.mp4')
    meta=opt/(key+'.json')
    total=sum(p.length for p in pieces)
    clocks=pieces[0].at,pieces[-1].tail
    outArgs=[*from_pixels(*size),'-i',sound,'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','320k',*encoding(proxy,vertical),dest]
    inArgs=['-threads',THREADS,'-f','concat','-safe',0,'-i',index,'-map','0:v:0','-an']
    report={'size':size,'timing':clocks,'rate':24,'items':[]}
    with Printer(size,words=os.getenv('TYPE','1')=='1') as lab,pipeio(inArgs,outArgs) as (a,b):
        print('Finishing',total,args.gate,lab.renderer,flush=True)
        report['renderer']=lab.renderer
        start=time.time()
        n=0
        for p in pieces:
            style=recipe(p)
            for j in range(p.length):
                frame=p.at+j
                fade=ease((frame+.5)/10.)*ease((2160-frame-.5)/31.)
                b.write(lab.print(a.read(lab.n),style,frame,fade=fade))
                n+=1
            print('Printed',p.key,p.length,n,round(time.time()-start,1),flush=True)
            report['items'].append(dict(key=p.key,start=p.at,end=p.tail,grade=asdict(style)))
        assert n==total
    dest.replace(target)
    audit(target,n,size)
    report['sha256']=hashlib.sha256(target.read_bytes()).hexdigest()
    meta.write_text(json.dumps(report,indent=2),encoding='utf-8')
if __name__=='__main__':
    import numpy as np
    # Identity test for RGB lane order, origin, 16-bit precision and viewport.
    w,h=512,288
    rng=np.random.default_rng(50)
    v=rng.integers(0,65536,(h,w,3),dtype=np.uint16)
    with Printer((w,h)) as e:
        def test(profile):return np.frombuffer(e.print(v.tobytes(),profile,81),dtype='<u2').reshape(h,w,3)
        clean=test(CLEAN);emulsion=test(INTERIOR)
        print(e.renderer,clean.shape,'max abs error',abs(clean.astype(float)-v).max())
        assert np.array_equal(clean,v)
        assert np.array_equal(test(INTERIOR),emulsion)
        print('mean difference',abs(emulsion.astype(float)-v).mean()/257,'/255')
