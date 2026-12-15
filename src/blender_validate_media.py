"""Read-only validation of rendered stills and the continuous 24 fps fountain take."""
from pathlib import Path
import hashlib
import json
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parent

def check(rel,size):
    p=ROOT/rel
    with Image.open(p) as im:
        assert im.format=='PNG' and im.size==size and im.mode=='RGB',rel
        im.verify()
    with Image.open(p) as im:
        # A sparse grid is sufficient for checking discontinuities and dark frames.
        samples=np.asarray(im)[::5,::5].astype(np.float32)
    assert np.std(samples)>10,rel
    return samples,{'file':rel,'width':size[0],'height':size[1],
        'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}

def main():
    files=[]
    for rel,size in [('StonyBrook-Hero.png',(3840,2160))]+[
                     (f'StonyBrook-{cam:02d}.png',(2560,1440)) for cam in (4,7,18)]:
        _,rec=check(rel,size)
        files.append(rec)
    previous=None
    steps=[]
    for i in range(1,61):
        samples,rec=check(f'macro/{i:04d}.png',(1920,1080))
        if previous is not None:
            steps.append(float(np.abs(samples-previous).mean()))
        previous=samples
        files.append(rec)
    assert len({item['sha256'] for item in files})==len(files)
    assert min(steps)>.05 and max(steps)<np.median(steps)*3,steps
    data={'frames':60,'fps':24,'seconds':2.5,
          'mean_absolute_frame_change_rgb8':{
          'min':min(steps),'median':float(np.median(steps)),'max':max(steps)}}
    print(data)
    data['files']=files
    (ROOT/'blender_proofs'/'media_validation.json').write_text(json.dumps(data,indent=2))

if __name__=='__main__':main()
