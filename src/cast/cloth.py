"""Build tangent-space and microsurface data for the clothed character atlas."""
from io import BytesIO
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def finish(tiles,archive,surface_file,build,width,height):
    relief=np.zeros((height//2,width//2,3),'u1')
    relief[:]=[128,128,255]
    rough=np.full((height//4,width//4),169,'u1')
    rng=np.random.default_rng(7311)
    baked=Image.open(build/'atlas.webp').convert('L')
    for key,(u,v,w) in tiles.items():
        if key=='plain':continue
        src=archive(key)
        path=surface_file(key)
        folder=path.rsplit('/',1)[0]
        normal=folder+'/'+key+'_normal.png'
        n=w//2
        def read(name,mode):
            img=Image.open(BytesIO(src.read(name))).convert(mode)
            img=img.resize((n,n),Image.Resampling.LANCZOS)
            return np.asarray(img,dtype='f4')/255
        albedo=read(path,'L')
        hair=key.startswith(('afro','bob','short','long','braid','ponytail','eyebrow','eyelash'))
        skin=key.startswith(('young_','old_'))
        if skin:
            square=baked.crop((u,v,u+w,v+w)).resize((n,n),Image.Resampling.LANCZOS)
            albedo=np.asarray(square,dtype='f4')/255
        shoes=key.startswith('shoes')
        iris=folder=='eyes/materials'
        frames='glasses' in key
        # Published geometry-matched tangent maps take precedence for the tailored outfits.
        if normal in src.namelist():
            vectors=(read(normal,'RGB')-.5)*2
            vectors[:,:,:2]*=.89
            vectors[:,:,2]=np.maximum(vectors[:,:,2],.5)
        else:
            # Character-specific high-pass grain only. Broad illumination belongs to the renderer.
            bump=gaussian_filter(albedo,.55)-gaussian_filter(albedo,2.3)
            if skin:
                bump=.123*bump+rng.normal(0,.018,bump.shape)
            elif hair:bump*=.395
            elif shoes:bump*=.512
            elif iris or frames:bump*=0
            else:bump*=.862
            gy,gx=np.gradient(bump)
            vectors=np.stack([-gx,gy,np.ones_like(gx)],axis=2)
        vectors/=np.clip(np.linalg.norm(vectors,axis=2,keepdims=True),.01,None)
        norm=np.rint((vectors*.5+.5)*255).astype('u1')
        norm[0,:,:]=norm[-1,:,:]=[128,128,255]
        norm[:,0,:]=norm[:,-1,:]=[128,128,255]
        roughness=.178 if iris else .285 if frames else .555 if skin else .628 if hair else .611 if shoes else .782
        if 'sweater' in key:roughness=.884
        delta=(albedo-gaussian_filter(albedo,5.7))*(.07 if skin or iris else .245)
        response=np.clip(roughness-delta,.11,.94)
        y,x=v//2,u//2
        relief[y:y+n,x:x+n]=norm
        y,x=v//4,u//4
        rough[y:y+n//2,x:x+n//2]=np.rint(response.reshape(n//2,2,n//2,2).mean((1,3))*255)
    for name,arr in [('relief',relief),('roughness',rough)]:
        file=build/(name+'.webp')
        Image.fromarray(arr).convert('RGB').save(file,'WEBP',lossless=True,method=4)
        print(name,arr.shape,file.stat().st_size,'bytes',flush=True)
