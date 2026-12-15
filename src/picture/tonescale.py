"""Tabulate Blender's AgX display for the linear WebGL camera.
Uses Blender's actual 4.5 OCIO profile. The log2 shaper maps [0,63.999] to
[0,1] smoothly at black. Table storage is packed half-float RGBA (sRGB).
"""
from pathlib import Path
import sys,hashlib,json
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'.tools'/'cutting'))
import PyOpenColorIO as OCIO
def bake(grid=65):
    project=root/'picture'
    dest=project/'grades'
    dest.mkdir(exist_ok=True)
    config=next(root.glob('blender-4.5*/4.5/datafiles/colormanagement/config.ocio'))
    ctl=OCIO.Config.CreateFromFile(str(config))
    look='AgX - Medium High Contrast'
    op=OCIO.LookTransform(src='Linear Rec.709',dst='AgX Base sRGB',looks=look)
    proc=ctl.getProcessor(op).getDefaultCPUProcessor()
    t=np.exp2(np.linspace(0.,16.,grid,dtype=np.float32))
    ramp=(t-1.)/1024
    z,y,x=np.meshgrid(ramp,ramp,ramp,indexing='ij')
    rgb=np.ascontiguousarray(np.stack([x,y,z],-1).reshape(-1,3))
    proc.applyRGB(rgb)
    assert np.isfinite(rgb).all()
    pack=np.column_stack([rgb,np.ones(len(rgb),dtype=np.float32)]).astype('<f2').reshape(grid,grid,grid,4)
    path=dest/'AgX.bin'
    pack.tofile(path)
    grey=np.repeat(np.array([0.,.018,.18,1.,2.,4.,8.,16.,32.,64.],dtype=np.float32)[:,None],3,axis=1);sample=grey[:,0].copy()
    proc.applyRGB(grey)
    print(look,grey[:,1].round(5))
    # Bound the interpolation error using independent log-exposure samples.
    from scipy.ndimage import map_coordinates
    test=np.random.default_rng(1233).uniform(0,16,(40000,3)).astype(np.float32)
    actual=np.ascontiguousarray((np.exp2(test)-1.)/1024.)
    proc.applyRGB(actual)
    idx=(test[:,::-1].T*(grid-1.))/16.
    inner=pack.astype('f4')
    estimated=np.column_stack([map_coordinates(inner[...,i],idx,order=1,mode='nearest',prefilter=False) for i in range(3)])
    err=np.abs(np.clip(estimated,0,1)-np.clip(actual,0,1))*255
    qt=[round(q,4) for q in np.percentile(err,[50,95,99,99.99,100])]
    print(path.name,path.stat().st_size,qt)
    info=dict(ocio=OCIO.__version__,look=look,grid=grid,
      profile=config.relative_to(root).as_posix(),profile_hash=hashlib.sha256(config.read_bytes()).hexdigest(),
      output_hash=hashlib.sha256(path.read_bytes()).hexdigest(),sample=sample.tolist(),values=grey.tolist(),
      errors_in_255_units={'percentiles':[50,95,99,99.99,100],'values':qt})
    path.with_suffix('.json').write_text(json.dumps(info,indent=1),encoding='utf8')
if __name__=='__main__': bake()
