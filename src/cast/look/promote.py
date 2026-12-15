"""Synchronize a verified character build, never the campus or its GLB/BLEND.
Dry-run unless --apply is supplied. Run from a workspace containing cast/look.
"""
from pathlib import Path
from collections import Counter
import argparse,hashlib,json,shutil
import numpy as np
HERE=Path(__file__).resolve().parent
BASE=HERE.parent
ROOT=BASE.parent
CACHE=HERE/'cache'

def load(name):return json.loads((CACHE/name).read_bytes())
def digest(src):return hashlib.sha256(src.read_bytes()).hexdigest()
def actor_size(path):
    raw=path.read_bytes()
    return json.loads(raw.split(b'window.SBU_CAST=',1)[1].rstrip()[:-1])

def review():
    src=CACHE/'cast-lod.js';motion=HERE/'motion.npz'
    sha=digest(src)
    body=actor_size(src)
    assert body['version']==3 and len(body['characters'])==13
    representatives={row['name']:row for row in body['characters']}
    assert all(len(r['joints'])==len(body['bones'])==38 and len(r['lods'])==2 and r['device'] and len(r['grip'])==2 for r in representatives.values())
    trace=load('scene-actors.json');g=trace['grade'];counts=Counter(a['name'] for a in trace['actors'])
    assert g['fps']==24 and g['duration']==60 and g['count']>10000
    report=load('motion-accuracy.json');blender=load('full-memory-review.json');stats=blender['stats']
    assert stats['actors']==len(trace['actors'])==167 and stats['walkers']==45 and stats['props']==39
    # The five example actions add constant key pairs to every unused channel.
    # Blender also remaps components into the rig's local axes.
    assert stats['examples']==5 and stats['keys']>0
    assert blender['peak_bone_mm'][0]<2 and blender['peak_prop_mm'][0]<1 and blender['peak_vertex_mm'][0]<3 and blender['loop_mm']<.1
    source=load('joints.json')
    with np.load(motion,allow_pickle=False) as data:
        meta=json.loads(data['header'].tobytes())
        assert report['totalKeys']==sum(int(count)*int(mask).bit_count() for *_,count,mask in data['tracks'])
        assert meta['sha256']==source['sha256']==sha and meta['bones']==source['bones']==body['bones']
        assert meta['actors']==source['actors'] and meta['people']==167 and meta['stride']==277
    assert (CACHE/'joints.bin').stat().st_size==4*meta['stride']*sum(a['frames'] for a in meta['actors'])
    assert min((CACHE/'full-memory-review.json').stat().st_mtime,(CACHE/'motion-accuracy.json').stat().st_mtime)>max(
        f.stat().st_mtime for f in [HERE/'people.js',src,CACHE/'scene-actors.json',CACHE/'joints.json'])
    assert (CACHE/'full-memory-review.json').stat().st_mtime>=max(motion.stat().st_mtime,(HERE/'motion.py').stat().st_mtime)
    triangles=[r['nt'] for r in representatives.values()]
    vertices=[r['nv'] for r in representatives.values()]
    upper=sum(representatives[name]['nt']*n for name,n in counts.items())
    print('Templates',len(vertices),'vertices',sum(vertices),min(vertices),max(vertices),'triangles',sum(triangles),min(triangles),max(triangles))
    print('Roster',stats,'upper triangle bound before props and lenses',upper)
    print('Payload bytes',src.stat().st_size,'archive bytes',motion.stat().st_size,'SHA-256',sha)
    print('Time samples',g['count'],'grade adjustments',len(g['corrections']),'worst mm',round(max(a['worst'] for a in report['actors']),4))
    return sha

def sync(apply):
    sha=review()
    tmp=CACHE/'ready';tmp.mkdir(exist_ok=True)
    def translated(name,pairs):
        source=(HERE/name).read_text(encoding='utf8')
        for a,b in pairs:
            assert a in source,(name,a)
            source=source.replace(a,b)
        assert 'cast/look/cache/' not in source
        path=tmp/name
        path.write_text(source,encoding='utf8')
        return path
    scripts={
        'lod.mjs':translated('lod.mjs',[("from '../tools/","from './tools/")]),
        'sample-motion.cjs':translated('sample-motion.cjs',[
            ('../../three.min.js','../three.min.js'),("path.resolve(__dirname,'../..')","path.resolve(__dirname,'..')"),
            ('cast/look/cache/scene-actors.json','cast/cache/scene-actors.json'),("cast/look/cache/cast-lod.js","cast/people-data.js"),
            ("'cast/look/people.js'","'people.js'")]+(
            [("node cast/sac-check.cjs release campus trace ...","node cast/look/trace.cjs live record")]
            if "node cast/sac-check.cjs" in (HERE/'sample-motion.cjs').read_text(encoding='utf8') else [])),
        'key-motion.py':translated('key-motion.py',[("HERE/'cache'/'cast-lod.js'","HERE/'people-data.js'")]),
        'palms.cjs':translated('palms.cjs',[
            ('../../three.min.js','../three.min.js'),('cast/look/cache/scene-actors.json','cast/cache/scene-actors.json'),
            ('cast/look/cache/cast-lod.js','cast/people-data.js'),('cast/look/cache/palms.json','cast/cache/palms.json'),
            ("?'cast/look/people.js':'cast/look/people.js'","?'people.js':'cast/people-dev.js'")]),
        'motion.py':HERE/'motion.py','motion-dev.py':HERE/'motion.py','replay.cjs':HERE/'replay.cjs',
        'people-dev.js':HERE/'people.js','people-data.js':CACHE/'cast-lod.js','motion.npz':HERE/'motion.npz'}
    copies={BASE/name:path for name,path in scripts.items()}
    for name in ['joints.bin','joints.json','scene-actors.json','motion-accuracy.json','palms.json']:
        copies[BASE/'cache'/name]=CACHE/name
    copies[BASE/'samples.json']=CACHE/'samples.json'
    copies[ROOT/'people.js']=HERE/'people.js'
    for dest,src in copies.items():
        assert src.exists() and src.stat().st_size>0,src
        assert dest==ROOT/'people.js' or dest.is_relative_to(BASE)
        assert dest.suffix in ('.py','.npz','.js','.mjs','.cjs','.bin','.json')
    if not apply:
        print('Dry run only. All checks passed.',len(copies),'files ready.')
        return
    old=CACHE/'previous'
    prepared={}
    for dest,src in copies.items():
        if dest.exists() and dest.stat().st_size==src.stat().st_size and digest(src)==digest(dest):continue
        dest.parent.mkdir(parents=True,exist_ok=True)
        if dest.exists() and dest.parent!=BASE/'cache':
            prev=old/dest.relative_to(ROOT)
            if not prev.exists():
                prev.parent.mkdir(parents=True,exist_ok=True)
                shutil.copyfile(dest,prev)
        draft=dest.with_name(dest.name+'.incoming')
        shutil.copyfile(src,draft)
        assert digest(draft)==digest(src)
        prepared[dest]=draft
    for dest,draft in prepared.items():
        draft.replace(dest)
    assert digest(BASE/'people-data.js')==sha
    assert all(digest(dst)==digest(src) for dst,src in copies.items())
    print('Verified',len(copies),'synchronized files, updated',len(prepared))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--apply',action='store_true')
    sync(p.parse_args().apply)
