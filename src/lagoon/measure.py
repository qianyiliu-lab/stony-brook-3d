"""Validate CC0 geometry, UV axes and physical locations for swimming poses."""
from pathlib import Path
import json,base64,numpy as np,io,hashlib
from PIL import Image
import struct
here=Path(__file__).resolve().parent
refs=here.parent/'contextual/refs'
assets=[('mallard-duck','0415b1a016a9198413c677dcc372fa276d8d12dac2bb37dd7147d0d50acbd989'),('canada-goose','fcc412c6f89c6ad4145db5a8b4fdda01ea8c3a2190757302a02e12aebf61bae5')]
def load(tag,sha):
    b=(refs/(tag+'.glb')).read_bytes()
    assert hashlib.sha256(b).hexdigest()==sha
    n=struct.unpack_from('<I',b,12)[0]
    model=json.loads(b[20:20+n]);data=b[n+28:]
    views=[data[p['byteOffset']:p['byteOffset']+p['byteLength']] for p in model['bufferViews']]
    pos,norm,uv,tri=[np.frombuffer(d,'<f4' if j<3 else '<u4').reshape(-1,[3,3,2,3][j]) for j,d in enumerate(views[:4])]
    img=np.asarray(Image.open(io.BytesIO(views[4])))
    colors=img[(uv[:,1]*(img.shape[0]-1)).astype(int),(uv[:,0]*(img.shape[1]-1)).astype(int),:3]
    return b,pos,norm,uv,tri,colors
if __name__=='__main__':
    import matplotlib.pyplot as plt
    fig,aa=plt.subplots(1,2,figsize=(12.5,5.5))
    out=[]
    for (tag,sha),ax in zip(assets,aa):
        b,p,n,u,t,c=load(tag,sha)
        out.append(base64.b64encode(b).decode('ascii'))
        ii=np.argsort(p[:,0])
        ax.scatter(p[ii,2],p[ii,1],c=c[ii]/255.,s=13,edgecolors='none');ax.set_aspect(1)
        ax.set_xticks(np.arange(-1,1.01,.2));ax.set_yticks(np.arange(-1,1.01,.2));ax.grid(alpha=.33)
        ax.set_title(tag);ax.axhline(-.293,color='#156e86',lw=1.25)
    fig.tight_layout();fig.savefig(here/'profiles.png',dpi=85)
    (here/'birds-data.js').write_text('const WILDFOWL='+json.dumps(out)+';\n',encoding='ascii')
