"""Cache Poly Haven CC0 art assets used in the Cycles scene, no authentication required."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,json,requests

folder=Path(__file__).resolve().parent/'blender_proofs'/'assets'
folder.mkdir(exist_ok=True,parents=True)
base='https://dl.polyhaven.org/file/ph-assets/'
manifest=folder/'sources.json'
pinned=json.loads(manifest.read_text())if manifest.exists()else {}
files=[
    'HDRIs/hdr/2k/autumn_park_2k.hdr',
    'HDRIs/hdr/2k/autumn_hill_view_2k.hdr',
    'Models/gltf/1k/tree_small_02/tree_small_02_1k.gltf',
    'Models/gltf/1k/shrub_02/shrub_02_1k.gltf',
    'Models/gltf/1k/tree_small_02/tree_small_02.bin',
    'Models/gltf/1k/shrub_02/shrub_02.bin',
    'Models/jpg/1k/shrub_02/shrub_02_alpha_1k.jpg',
]
for asset in ['tree_small_02','shrub_02']:
    for kind in (['','branch_','leaves_'] if asset=='tree_small_02' else ['']):
        for field in ['diff','nor_gl','arm']:
            files.append(f'Models/jpg/1k/{asset}/{asset}_{kind}{field}_1k.jpg')
for asset in ['jolcham_oak_bark_01','concrete_pavement_02','leafy_grass']:
    for field in ['diff','nor_gl','rough']:
        files.append(f'Textures/jpg/1k/{asset}/{asset}_{field}_1k.jpg')

def get(asset):
    assert '..' not in asset and '\\' not in asset and '?' not in asset and ':' not in asset
    path=folder/asset.split('/')[-1]
    if not path.exists():
        try:
            r=requests.get(base+asset,timeout=75,headers={'User-Agent':'SBU-campus-art/1.0'})
            if r.status_code!=200:
                print(r.status_code,asset,flush=True)
                return
            assert not r.content.lstrip().startswith(b'<')
            path.write_bytes(r.content)
        except Exception as e:
            print(e,flush=True)
            return
    size=path.stat().st_size
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    if base+asset in pinned and pinned[base+asset]!=digest:
        raise ValueError('Asset differs from recorded SHA-256. Check source and cached file: '+asset)
    print(size,asset,flush=True)
    return (asset,digest)

if __name__=='__main__':
    with ThreadPoolExecutor(4)as pool:
        data=dict(x for x in pool.map(get,files)if x)
    assert len(data)==len(files), 'Some assets are missing, retry the download.'
    resolved={base+k:v for k,v in data.items()}
    if resolved!=pinned:
        manifest.write_text(json.dumps(resolved,indent=2))
