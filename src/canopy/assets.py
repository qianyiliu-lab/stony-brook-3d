"""Read-only consistency checks for the three WebGL canopy fields.

Use from the project root after woodland/pack.py.  With --old <digest>,
compare the prefix excluding only the three new fields against the digest of
the previous asset script (original file bytes, including line endings).
"""
import argparse
import base64
import hashlib
import json
import struct
from pathlib import Path

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--file',type=Path,default=here.parent/'woodland'/'assets.js')
parser.add_argument('--old',help='sha256 of the older script')
args = parser.parse_args()
src = args.file.read_bytes()
prefix, sep, body = src.partition(b'window.SBU_WOODLAND=')
if not sep:
    raise ValueError('Asset script is missing SBU_WOODLAND')
payload, semi, tail = body.rpartition(b';')
if not semi or tail.strip():
    raise ValueError('Unexpected end of script')
tree = json.loads(payload)
for key in ('sprigs','lamina'):
    atlas = tree.pop(key)
    if not atlas.startswith('data:image/png;base64,'):
        raise ValueError('Expected a PNG texture')
    if base64.b64decode(atlas.split(',',1)[1],validate=True)!=(here/(key+'.png')).read_bytes():
        raise ValueError('Wrong WebGL atlas '+key)
hulls = tree.pop('hulls')
if hulls != json.loads((here/'hulls.json').read_bytes()):
    raise ValueError('Wrong WebGL cluster data')
if hulls.keys()!=tree['trees'].keys():
    raise ValueError('Different tree kinds in WebGL and native libraries')
for name,record in hulls.items():
    model = tree['trees'][name]
    previous = {0}
    if list(record['pairs'])!=['near','mid','far','stand','skyline']:
        raise ValueError('Missing tier '+name)
    for level,order in record['pairs'].items():
        ref = dict(stand='far',skyline='proxy').get(level,level)
        count = len(base64.b64decode(model[ref]['cluster' if level=='far' else 'leaf']))//8
        if level=='mid':
            count *= 2
        values = base64.b64decode(record[level],validate=True)
        pairs = base64.b64decode(order,validate=True)
        if len(values) != (1 if level=='near' else 28)*count or len(pairs)!=2*count:
            raise ValueError(f'Wrong sample count for {name} / {level}')
        if set(pairs[::2])!=previous:
            raise ValueError(f'Unmatched transition rank for {name} / {level}')
        previous = set(pairs[1::2])
        if level=='skyline' and previous!={0}:
            raise ValueError(f'Unexpected final rank for {name}')
        if level=='near':
            continue
        for row in struct.iter_unpack('<14h',values):
            diameter,xx,yy,zz,xy,xz,yz,sky = row[3:11]
            det = xx*yy*zz + 2*xy*xz*yz - yy*xz*xz - zz*xy*xy - xx*yz*yz
            if diameter<=0 or xx<=0 or xx*yy<=xy*xy or det<=0 or sky<0:
                raise ValueError(f'Invalid projected ellipsoid for {name} / {level}')
original = prefix + sep + json.dumps(tree,separators=(',',':')).encode('ascii') + semi + tail
digest = hashlib.sha256(original).hexdigest()
print('Current script',len(src),hashlib.sha256(src).hexdigest())
print('Original fields',len(original),digest)
if args.old and args.old.lower()!=digest:
    raise ValueError('An earlier field changed')
print('Added bytes',len(src)-len(original))

