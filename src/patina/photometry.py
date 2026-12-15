"""Find the lat/long of the solar highlight in a Poly Haven HDRI."""
from catalog import *
import numpy as np
def samples(name):
    with (assets/name).open('rb') as f:
        assert f.readline().startswith(b'#?')
        while f.readline().strip():pass
        h,w=map(int,f.readline().split()[1::2])
        pixels=np.zeros((h,4,w),dtype=np.uint8)
        for row in pixels:
            assert f.read(2)==b'\x02\x02';f.read(2)
            for channel in row:
                x=0
                while x<w:
                    r=f.read(1)[0]
                    if r>128:
                        r-=128;channel[x:x+r]=f.read(1)[0]
                    else:
                        channel[x:x+r]=np.frombuffer(f.read(r),np.uint8)
                    x+=r
    return np.moveaxis(pixels[:,:3,:],1,-1).astype('f')*(2.**(pixels[:,3,:].astype('f')-128)/255.)[:,:,None]
if __name__=='__main__':
 for tag in ['afternoon','late_afternoon']:
    d=samples('qwantani_'+tag+'_puresky-hdri-2k.hdr')
    h,w,_=d.shape
    k=d.mean(-1)
    r,c=np.unravel_index(np.argmax(k),k.shape)
    print(tag,'uv',c/w,1-r/h,'elev',90-180*r/h,'az',360*c/w-180, 'max',k[r,c], 'luminance',np.percentile(k[:h//2],[5,40,60,80,98]))
