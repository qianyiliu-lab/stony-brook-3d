"""Two timed edits, PCM master, constant-rate delivery. Use from the reconstruction root."""
import subprocess,sys,os,re,json,hashlib,shutil
from pathlib import Path
ff = next(Path('.tools/imageio_ffmpeg/binaries').glob('*.exe'),shutil.which('ffmpeg'))
out=Path('Release/film')
out.mkdir(parents=True,exist_ok=True)
edit=Path("edit")
edit.mkdir(exist_ok=True)
def run(args,capture=False):
    command=[str(ff),'-hide_banner','-nostdin','-y','-loglevel','error',*map(str,args)]
    return subprocess.run(command,check=True,stdout=subprocess.PIPE if capture else None).stdout
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1<<20),b''):h.update(b)
    return h.hexdigest()
def video_opts(vert):
    return ['-an','-r','24','-c:v','libx264','-threads','12','-preset','fast','-crf','15' if vert else '16','-g','120','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-video_track_timescale','24000']
def audit(p,w,h):
    # Full video decode, compare every frame, decode PCM for duration.
    checksum=run(['-i',p,'-map','0:v:0','-vf','scale=256:-2:flags=bilinear','-f','framemd5','-'],True).decode()
    frames=[line.strip().split(',') for line in checksum.splitlines() if line and line[0]!='#']
    assert len(frames)==1440 and [int(r[2]) for r in frames]==list(range(1440))
    assert '#tb 0: 1/24' in checksum
    identical=sum(a[-1]==b[-1] for a,b in zip(frames,frames[1:]))
    assert identical<8,identical
    raw=run(['-i',p,'-map','0:a:0','-ar','48000','-ac','2','-f','s16le','-'],True)
    assert abs(len(raw)/192000-60)<.025
    meta=subprocess.run([str(ff),'-hide_banner','-i',str(p)],stderr=subprocess.PIPE).stderr.decode('utf8','ignore')
    assert f'{w}x{h}' in meta and '24 fps' in meta and 'stereo' in meta and '48000 Hz' in meta
    m=dict(file=p.name,bytes=p.stat().st_size,sha256=sha(p),pixels=[w,h],fps=24,frames=len(frames),consecutive_duplicate_frames=identical,decoded_audio_seconds=len(raw)/192000,encoded_audio='AAC 48 kHz stereo')
    print(m,flush=True)
    return m
def finish(tall,step):
    src='vertical' if tall else 'master'
    dst='Courts-of-Light-9x16' if tall else 'Courts-of-Light-4K'
    w,h=(1080,1920) if tall else (3840,2160)
    opening='typeTall' if tall else 'typeWide'
    body=edit/(src+'-body.mp4')
    intro=edit/(src+'-opening.mp4')
    dest=out/(dst+'.mp4')
    if step=='body':
        run(['-r','24','-i',src+'.h264','-vf','trim=start_frame=60:end_frame=1440,setpts=N/(24*TB),scale=in_range=full:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709:flags=lanczos,format=yuv420p',*video_opts(tall),body])
    if step in ['preview','mix']:
        inputs=['-framerate','24','-start_number','1','-i','macro/%04d.png','-framerate','24','-start_number','1','-i',opening+'/%04d.png']
        resize='crop=608:1080:(iw-608)/2:0,' if tall else ''
        fc=f'[0:v]{resize}scale={w}:{h}:flags=lanczos,setsar=1,format=rgb24[shot];[shot][1:v]overlay=format=rgb:shortest=1,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[v]'
        if step=='preview':
            imgs=[Path('blender_proofs/proof20.png'),Path(opening+'/0042.png')]
            run(['-i',imgs[0],'-i',imgs[1],'-filter_complex',fc.replace('crop=608:1080:(iw-608)/2:0','crop=304:540:(iw-304)/2:0')+';[v]scale=-2:540[pr]','-map','[pr]','-frames:v','1','-q:v','2',edit/(src+'-start.jpg')])
            return
        assert all(Path(f'macro/{i:04d}.png').is_file() for i in range(1,61))
        run([*inputs,'-filter_complex',fc,'-map','[v]',*video_opts(tall),'-frames:v','60',intro])
        join=edit/(src+'.txt')
        join.write_text("file '"+intro.name+"'\nduration 2.500\nfile '"+body.name+"'\nduration 57.500\n")
        run(['-f','concat','-i',join,'-i','music/cinema.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-metadata','title=光落庭间 · Courts of Light','-metadata','comment=Independent 3D reconstruction. © OpenStreetMap contributors / openstreetmap.org/copyright · NYS ITS & USGS 2024 · CC0 materials from Poly Haven',dest])
        run(['-ss','3.83','-i',dest,'-frames:v','1','-q:v','1',out/(dst+'-cover.jpg')])
    if step=='check':
        return audit(dest,w,h)
    print(step,src,'complete',flush=True)
if __name__=='__main__':
    for step in sys.argv[1:] or ['body','mix','check']:
        tests=[finish(tall,step) for tall in [True,False]]
        if step=='check':(out/'video-check.json').write_text(json.dumps(tests,indent=2))
