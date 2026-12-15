"""Run matching in-memory lighting tests. The local HTML contains the shot list.
Example: blender --background --threads 4 --factory-startup --python batch.py -- both --samples 16
"""
import argparse,sys,re,json,struct,time,runpy,hashlib,zlib
from pathlib import Path
HERE=Path(__file__).resolve().parent
OUT=HERE/'cache';OUT.mkdir(exist_ok=True)
cfg=argparse.ArgumentParser(description=__doc__)
cfg.add_argument('mode',choices=('source','cycles','both','check'))
cfg.add_argument('--shots',default='all')
cfg.add_argument('--samples',type=int,default=16)
cfg.add_argument('--size',type=int,default=896)
cfg.add_argument('--features',default='all')
cfg.add_argument('--density',type=float,default=1.)
cfg.add_argument('--reuse',action='store_true')
cfg.add_argument('--dry',action='store_true')
args=cfg.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
text=(HERE/'review.html').read_text(encoding='utf8')
shots=json.loads(re.search(r'const shots=(.+?);\s*const \$=',text,re.DOTALL)[1])
pick=range(len(shots)) if args.shots=='all' else [int(v)-1 for v in args.shots.split(',')]
modes=('source','cycles') if args.mode in ('both','check') else (args.mode,)
start=time.monotonic()
checks=[];images={}
def inspect_png(path):
    """Validate the encoded image, including data chunks, with no re-save."""
    data=path.read_bytes()
    if data[:8]!=b'\x89PNG\r\n\x1a\n' or len(data)<12000:raise ValueError(path)
    expected=(args.size,round(args.size*.625))
    if struct.unpack('>II',data[16:24])!=expected:raise ValueError('Unmatched resolution '+str(path))
    if data[24:29]!=bytes((8,2,0,0,0)):raise ValueError('Expected 8-bit RGB PNG '+str(path))
    offset=8;body=bytearray()
    while offset<len(data):
        length,kind=struct.unpack_from('>I4s',data,offset)
        stop=offset+length+8
        if zlib.crc32(data[offset+4:stop])!=struct.unpack_from('>I',data,stop)[0]:
            raise ValueError('PNG chunk check failed '+str(path))
        if kind==b'IDAT':body.extend(data[offset+8:stop])
        offset=stop+4
        if kind==b'IEND':break
    if kind!=b'IEND' or offset!=len(data):raise ValueError('Missing PNG terminator '+str(path))
    raster=zlib.decompress(body)
    if len(raster)!=expected[1]*(1+3*expected[0]):raise ValueError('Incomplete image '+str(path))
    checks.append(dict(file=path.name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
    return hashlib.sha256(raster).hexdigest()
for mode in modes:
    row={}
    for i in pick:
        scene,light,book,title,note=shots[i]
        filename=OUT/f'{mode}-{scene}-{light}.png'
        if args.mode=='check' or (args.reuse and filename.exists()):
            fingerprint=inspect_png(filename)
            if images.get(i)==fingerprint:raise ValueError('Empty comparison '+str(filename))
            images[i]=fingerprint
            continue
        row.setdefault((light,book),[]).append(scene)
    for (light,book),names in row.items():
        settings=['--studio'] if light=='studio' else ['--light',light]
        if book:settings.append('--book')
        if mode=='source':settings.append('--base')
        settings.extend(['--samples',str(args.samples),'--size',str(args.size),
                         '--features',args.features,'--density',str(args.density)])
        original=sys.argv
        try:
            sys.argv=['blender','--',mode,*names,*settings]
            print('Optical test',*sys.argv[2:],flush=True)
            if not args.dry:runpy.run_path(str(HERE/'study.py'),run_name='__main__')
        finally:sys.argv=original
if args.mode=='check' and args.shots=='all':
    summary=dict(pairs=len(shots),size=[args.size,round(args.size*.625)],
                 totalBytes=sum(entry['bytes'] for entry in checks),files=checks)
    (OUT/'image-checks.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    print('Verified',len(checks),'local RGB images,',summary['totalBytes'],'bytes.',flush=True)
print('Portrait batch',args.mode,len(pick),'views in',round(time.monotonic()-start,2),'seconds',flush=True)
