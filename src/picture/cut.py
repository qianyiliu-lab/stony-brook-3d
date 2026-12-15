"""Conform selected original render files, no desktop capture or network access.
Usage: python picture/cut.py stage wproxy review
       python picture/cut.py stage tall review
       python picture/cut.py film wide finish
"""
import os,sys,subprocess,re,json,time,hashlib,shutil,argparse
from contextlib import ExitStack
from pathlib import Path
from negative import *
FF=next((ROOT/'.tools/imageio_ffmpeg/binaries').glob('*.exe'),shutil.which('ffmpeg'))
THREADS=max(1,int(os.getenv('CUT_THREADS','5')))
RES={'tiny':(944,530),'wproxy':(1600,900),'vproxy':(540,960),'tall':(1080,1920),'wide':(1920,1080)}
AUDIO=ROOT/'music/act2/master.wav'
TAG=['-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709']
PREFIX=[FF,'-nostdin','-y','-hide_banner','-loglevel','error',
        '-filter_threads',THREADS,'-filter_complex_threads',THREADS]
def command(cmd):return list(map(str,PREFIX+cmd))
def run(cmd):subprocess.run(command(cmd),cwd=ROOT,check=True)
def out(*args):print(*args,flush=True)
def load_args():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('edit')
    p.add_argument('gate',choices=RES)
    p.add_argument('job',choices=['review','conform','finish','audio','audit','clean'])
    p.add_argument('--pieces',default='')
    return p.parse_args()
def write(path,text):path.write_text(text,encoding='utf8')
def concatlist(path,clips):write(path,'ffconcat version 1.0\n'+''.join("file '"+x.resolve().as_posix().replace("'","'\\''")+"'\n" for x in clips))
def feed(command,inputs):
    with subprocess.Popen(command,cwd=ROOT,stdin=subprocess.PIPE,bufsize=1024*512) as p:
        try:
            for path in inputs:
                with path.open('rb') as fp:shutil.copyfileobj(fp,p.stdin,length=1024*512)
        except BrokenPipeError:
            pass
        finally:
            try:p.stdin.close()
            except OSError:pass
        if p.wait():raise RuntimeError('ffmpeg failed with '+str(p.returncode))
def filtergraph(piece,res,proxy):
    w,h=res
    cw,ch,x,y=piece.crop(h>w)
    filter=['format=gbrp16le',f'crop={cw}:{ch}:{x}:{y}:exact=1']
    if piece.handling=='release':
        # A short rostrum move on the full-resolution clean plate. Keeping
        # frames 1–19 on oversampled film avoids a jagged pan in the seats.
        filter += [f'zscale={min(5760,3*w)}:-2:f=spline36:matrixin=gbr:matrix=709:rangein=full:range=limited', 'format=yuv444p',
             f"zoompan=z='1+.046*(1-pow(1-on/{piece.length},2))':x='iw*.5-iw/(2*zoom)':y='ih*.5-ih/(2*zoom)':d={piece.length}:s={w}x{h}:fps={FPS}",
             'zscale=matrixin=709:matrix=gbr:rangein=limited:range=full', 'format=gbrp16le']
    else:
        filter += [f'zscale={w}:{h}:f={"bicubic" if proxy else "lanczos"}']
    if piece.correction:filter.append(piece.correction)
    dest='yuv420p' if proxy else 'yuv422p10le'
    filter+=['setsar=1','zscale=matrixin=gbr:matrix=709:rangein=full:range=limited:dither=ordered','format='+dest,'settb=1/24','setpts=N']
    if piece.handling=='slow':
        # 20 original Cycles intervals at one third speed. Linear exposure
        # blending at the two intervening subframes; no generative inserts.
        filter[-2:-2]=['framerate=fps=72:interp_start=0:interp_end=255:scene=100']
    return ','.join(filter)
def make_clip(piece,path,res,proxy):
    ext=path.suffix
    dest=path.with_suffix('.tmp'+ext)
    graph=filtergraph(piece,res,proxy)
    data=['-an','-frames:v',piece.length,'-vf',graph,'-threads',THREADS,'-fps_mode','cfr','-r',FPS,'-video_track_timescale',24000,*TAG]
    if proxy:data += ['-c:v','libx264','-preset','veryfast','-crf','13','-g',48]
    else:data += ['-c:v','prores_ks','-profile:v',3,'-pix_fmt','yuv422p10le','-vendor','apl0','-qscale:v',7]
    if piece.handling=='realtime':
        assert piece.frames==tuple(range(piece.frames[0],piece.frames[-1]+1))
        data[data.index(graph)]=f'trim=start_frame={piece.frames[0]}:end_frame={piece.frames[-1]+1},'+graph
        run(['-threads',THREADS,'-i',piece.source(0),*data,dest])
    else:
        files=[piece.source(i) for i in piece.frames]
        if piece.handling=='release':files=files[:1]
        if piece.handling=='slow':files=[piece.source(i) for i in range(22)]
        feed(command(['-threads',THREADS,'-f','image2pipe','-framerate',FPS,'-vcodec','png','-i','pipe:0',*data,dest]),files)
    dest.replace(path)
def audit(path,count,res,audio=True):
    stream=subprocess.Popen(command(['-threads',THREADS,'-i',path,'-map','0:v:0','-an','-vf','scale=180:-2:flags=area','-f','framemd5','-']),stdout=subprocess.PIPE)
    lines=stream.communicate()[0].decode()
    if stream.returncode:raise RuntimeError(path)
    data=[line.strip().split(',') for line in lines.splitlines() if line and line[0]!='#']
    duplicate=[i+1 for i,(a,b) in enumerate(zip(data,data[1:])) if a[-1]==b[-1]]
    shown=subprocess.run([str(FF),'-hide_banner','-i',str(path)],stderr=subprocess.PIPE).stderr.decode('utf8','ignore')
    assert f'{res[0]}x{res[1]}' in shown and '24 fps' in shown,shown
    assert len(data)==count and [int(row[2]) for row in data]==list(range(count)),(len(data),count,[r[2] for r in data][-7:])
    assert '#tb 0: 1/24' in lines
    duration=None
    if audio:
        buf=subprocess.check_output(command(['-i',path,'-map','0:a:0','-ar',48000,'-ac',2,'-f','s16le','pipe:1']))
        duration=len(buf)/192000
        assert abs(duration-count/FPS)<.022,duration
    record=dict(file=path.name,size=path.stat().st_size,res=res,fps=FPS,frames=count,duplicated=duplicate,duration=duration)
    out(record)
    write(path.with_suffix('.audit.json'),json.dumps(record,indent=2))
    return record
def pcm(pieces,dest):
    first,end=pieces[0].at,pieces[-1].tail
    samples=(end-first)*TICK
    op=f'atrim=start_sample={first*TICK}:end_sample={end*TICK},asetpts=PTS-STARTPTS'
    if first:op+=',afade=t=in:ss=0:ns=2400'
    if end<FPS*90:op+=',afade=t=out:ss='+str(samples-12960)+':ns=12960'
    run(['-i',AUDIO,'-af',op,'-ar',48000,'-ac',2,'-c:a','pcm_s24le',dest])
def assemble(args,pieces):
    res=RES[args.gate];proxy=args.gate in ('tiny','wproxy','vproxy')
    target=MIX/args.gate
    stock=target/'camera'
    stock.mkdir(parents=True,exist_ok=True)
    index=target/(args.edit+'.ffconcat')
    sound=target/(args.edit+'.wav')
    dest=target/(args.edit+'.mp4')
    if args.job=='audit':
        audit(dest,sum(p.length for p in pieces),res)
        return
    paths=[]
    if args.job!='audio':
        for piece in pieces:
            path=stock/(piece.key+('.mp4' if proxy else '.mov'))
            paths.append(path)
            if args.pieces and piece.key not in args.pieces.split(','):continue
            piece.check()
            token=hashlib.sha256(str((piece.report(),piece.crop(res[1]>res[0]),res,
                  filtergraph(piece,res,proxy),[piece.source(i).stat().st_mtime_ns for i in piece.frames])).encode()).hexdigest()
            stamp=path.with_suffix('.fingerprint')
            if path.is_file() and path.stat().st_size>1024 and stamp.is_file() and stamp.read_text()==token:
                out('Cached',path.name);continue
            t=time.perf_counter()
            out('Conform',path.name,piece.length)
            make_clip(piece,path,res,proxy)
            write(stamp,token)
            out('Encoded',path.name,round(time.perf_counter()-t,2),'s',path.stat().st_size)
        if args.pieces:return
        ensure_continuity(pieces)
        concatlist(index,paths)
        write(index.with_suffix('.frames.json'),json.dumps([c.report() for c in pieces],indent=1))
        if args.job=='conform':return
    pcm(pieces,sound)
    if args.job=='audio':return
    if args.job=='finish':
        from grading import final
        final(pieces,paths,index,sound,args)
    else:
        if not proxy:dest=dest.with_suffix('.mov')
        run(['-f','concat','-safe',0,'-i',index,'-i',sound,'-map','0:v','-map','1:a','-c:v','copy','-c:a',
             'aac' if proxy else 'pcm_s24le','-b:a','320k','-video_track_timescale',24000,'-movflags','+faststart',dest])
        audit(dest,sum(c.length for c in pieces),res)
if __name__=='__main__':
    args=load_args()
    assemble(args,plan(args.edit,RES[args.gate][1]>RES[args.gate][0]))
