"""Build one packed PBR atlas and a nonlinear, higher-density face chart."""
import json,re
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
from scipy.interpolate import PchipInterpolator
import compile as C

HERE=Path(__file__).parent
SOURCES={q:ZipFile(HERE/'input'/('skins0'+str(q)+'.zip')) for q in (1,2)}
for q,source in SOURCES.items():
    meta=json.loads(source.read('packs/skins0'+str(q)+'.json'))
    assert {item['license'] for item in meta.values()}=={'CC0'}

# The original head UV is rotated ninety degrees and spends much of its area
# under the hair. Preserve cuts and topology but redistribute texels to the
# cheeks, eyes and mouth. Bilinear mark positions are always read from source UVs.
class PortraitUV:
    def __init__(self):
        self.base=C.SKIN_UV.uv
        self.charts=C.SKIN_UV.charts
        self.visible=C.SKIN_UV.visible
        self.uv=self.base.copy()
        idx=self.base[:,0]<.535
        self.warps=[]
        for col,a,b in [
            (0,[.006,.163,.202,.257,.365,.439,.534],[.006,.071,.098,.182,.343,.462,.534]),
            (1,[.006,.29,.36,.438,.562,.64,.71,.994],[.006,.114,.214,.377,.623,.786,.886,.994])
        ]:
            warp=PchipInterpolator(a,b)
            self.warps.append(warp)
            self.uv[idx,col]=warp(self.uv[idx,col])
    def material(self,key,body):
        self.visible[key].append(body[:,:,1]);return self.uv
    @lru_cache(None)
    def mapping(self,n):
        result=[]
        for index,(lo,hi,scale,delta) in enumerate(self.charts):
            tx,ty=delta
            low=lo*scale+delta;high=hi*scale+delta
            if index==0:
                low=[.007,.006];high=[.532,.994]
            x0=max(0,int(low[0]*n)-4);x1=min(n,int(high[0]*n)+5)
            y0=max(0,int((1-high[1])*n)-4);y1=min(n,int((1-low[1])*n)+5)
            Y,X=np.mgrid[y0:y1,x0:x1].astype('f4')
            u=(X+.5)/n;v=1-(Y+.5)/n
            if index==0:
                t=np.linspace(.006,.994,2048)
                u=np.interp(u,self.warps[0](t[t<.534]),t[t<.534])
                v=np.interp(v,self.warps[1](t),t)
            m=np.stack((1.-(v-ty)/scale,(u-tx)/scale)).astype('f4')
            result.append((x0,x1,y0,y1,m))
        return result
    def project(self,tex,n):
        raw=np.asarray(tex,dtype='uint8')
        if raw.ndim==2:raw=raw[:,:,None]
        h,w,k=raw.shape
        out=np.zeros((n,n,k),'f4')
        for x0,x1,y0,y1,uv in self.mapping(n):
            ids=uv*np.array([h,w],dtype='f4')[:,None,None]-.5
            for ch in range(k):
                out[y0:y1,x0:x1,ch]=map_coordinates(raw[:,:,ch],ids,order=1,mode='nearest')
        return out
    def cover(self,key,n):
        ids=np.unique(np.concatenate(self.visible[key]),axis=0)
        tri=np.rint((self.uv[ids]*[1,-1]+[0,1])*(n-1)).astype(int)
        mask=Image.new('L',(n,n),0)
        draw=ImageDraw.Draw(mask)
        for triangle in tri:draw.polygon([tuple(p) for p in triangle],255)
        return maximum_filter(np.asarray(mask),size=11)>0
    def portrait_mask(self,n):
        Y,X=np.mgrid[:n,:n].astype('f4')
        u=(X+.5)/n;v=1-(Y+.5)/n
        x=np.linspace(.006,.534,512);y=np.linspace(.006,.994,512)
        wand=np.interp(u,self.warps[0](x),x,right=1.5).astype('f4')
        lat=np.interp(v,self.warps[1](y),y).astype('f4')
        return wand,lat-.5

C.SKIN_UV=PortraitUV()
C.TILES['male_casualsuit02']=C.TILES.pop('female_casualsuit01')
# An unused fringe tile provides high-resolution brushed cotton for hoods and cuffs.
C.TILES['jersey']=C.TILES.pop('short03')
C.TILES['locks']=(4608,3584,512)
C.TILES['enamel']=(4608,3328,256)
C.TILES['oxford']=(4864,3328,256)
C.TILES['crop']=C.TILES.pop('short02')

def layer(pack,key,kind='diffuseTexture'):
    source=SOURCES[pack];folder='skins/'+key+'/'
    d=source.read(folder+key+'.mhmat').decode()
    path=re.search(r'^'+kind+r'\s+(\S+)',d,re.M)[1]
    return Image.open(BytesIO(source.read(folder+path))).convert('RGB')

def colour_skin(key,n,rng):
    chart=C.SKIN_UV
    albedo=chart.project(Image.open(BytesIO(C.ASSETS.read(C.surface_file(key)))).convert('RGB'),n)
    # New albedo layers affect only skin of the clothed mesh. The face chart
    # retains its original moles, lips, palms and nail pigmentation.
    dark='african' in key
    old='old_' in key
    women='female' in key
    detail={
        'young_caucasian_female':(1,'toigo_light_skin_female_freckles',.655),
        'young_asian_female':(1,'onlytheghosts_young_eurasian_female',.664),
        'young_african_female':(1,'callharvey3d_midtoned_female',.38),
        'young_caucasian_male':(2,'toigo_light_skin_male_freckles',.51),
        'young_asian_male':(2,'toigo_light_skin_male_freckles',.126),
        'young_african_male':(2,'mindfront_skin_male_african_middleage',.27),
        'old_caucasian_male':(2,'toigo_light_skin_male_bronze',.264),
    }
    p,k,blend=detail[key]
    albedo=albedo*(1.-blend)+chart.project(layer(p,k),n)*blend
    if dark:
        # Correct for shadow in legacy skin photos without shifting relative chroma.
        albedo=np.maximum(albedo,1.)**.932*np.array([1.528,1.681,1.708],'f4')
    else:albedo=albedo*np.array([.973,.984,.999],'f4')
    h,v=chart.portrait_mask(n);q=np.abs(v)
    def spot(a,b,c,d):
        return np.exp(-((h-a)/c)**2-((q-b)/d)**2)
    cheek=spot(.343,.079,.029,.033)
    nose=spot(.342,.006,.022,.017)
    lids=spot(.292,.051,.013,.018)
    lips=spot(.389,.008,.011,.031)
    face=spot(.326,.038,.121,.085)
    ears=spot(.312,.184,.05,.029)
    shadows=spot(.306,.055,.014,.028)
    flushed=.97*cheek+.88*nose+.55*ears+.62*lips
    albedo+=flushed[:,:,None]*np.array([7.4,-3.47,-1.4],'f4')
    albedo-=(.53*lids+.87*shadows)[:,:,None]*np.array([10.7,12.6,8.73],'f4')
    # Bands of micro-variation are applied as pigment, independent of key light.
    coarse=gaussian_filter(rng.normal(size=h.shape).astype('f4'),3.3)*11.8
    small=gaussian_filter(rng.normal(size=h.shape).astype('f4'),.64)*2.2
    mottled=(coarse*2.61+small*2.34)*face
    albedo+=mottled[:,:,None]*np.array([.77,1,.92],'f4')
    if not women:
        beard=(spot(.434,.037,.037,.053)+.79*spot(.395,.098,.049,.028)+.52*spot(.372,.017,.009,.027))*(1.-lips)
        stubble=gaussian_filter(np.maximum(rng.normal(0,1,h.shape)-1.31,0).astype('f4'),.41)
        shade=beard*(1.+stubble*2.76)
        albedo-=shade[:,:,None]*np.array([17.4,10.71,6.06],'f4')*(.67 if dark else 1.)
    # Prevent latent body textures outside the outfit's valid coverage.
    cover=chart.cover(key,n)
    albedo[~cover]=np.mean(albedo[cover],axis=0)
    output=np.clip(albedo,0,255).astype('u1')
    return output,cover

def skin_relief(key,n,rng):
    detail='mindfront_skin_male_african_middleage' if 'african' in key else 'mindfront_aksel_skin'
    old=key.startswith('old');women='female' in key
    chart=C.SKIN_UV
    vectors=chart.project(layer(2,detail,'normalmapTexture'),n)/127.5-1
    spec=chart.project(layer(2,detail,'specularTexture').convert('L'),n)[:,:,0]/255
    h,v=chart.portrait_mask(n);q=np.abs(v)
    def spot(a,b,c,d):return np.exp(-((h-a)/c)**2-((q-b)/d)**2)
    face=spot(.324,.031,.098,.102)
    nose=spot(.321,.001,.043,.022)
    lips=spot(.389,.009,.011,.028)
    accent=(.26 if women else .57 if old else .375)
    vectors[:,:,:2]*=accent
    vectors[:,:,2]=np.maximum(vectors[:,:,2],.73)
    noise=rng.normal(0,.037,(n,n,2)).astype('f4')
    vectors[:,:,:2]+=noise*(.32+.79*face)[:,:,None]
    rough=np.clip(.557+.075*(.49-spec)-.078*face-.106*nose-.105*lips,.286,.62)
    cover=chart.cover(key,n)
    vectors[~cover]=[0,0,1];rough[~cover]=.526
    return vectors,rough

def tone_fabric(key,tile,rng):
    # Move dyed fabrics toward an undyed, reflective base. The actor swatches
    # supply individual dyes later. Leave the original highlights and shadowing.
    rgba=np.array(tile,dtype='f4');c=rgba[:,:,:3]
    l=c@np.array([.222,.685,.093],'f4')
    active=np.clip((l-3)/18,0,1)
    d=gaussian_filter(l,3.32)
    fine=l-d
    if key=='toigo_fisherman_sweater':v=35+1.954*l+1.79*fine
    elif key=='male_casualsuit01':v=71+1.398*l+.67*fine
    elif key=='male_casualsuit03':v=128+.825*l+.37*fine
    elif key=='male_casualsuit05':v=95+1.02*l+.915*fine
    elif key=='toigo_wool_pants':v=53+2.15*l+1.24*fine
    elif key=='namuhekam_male_polo_shirt':v=25+1.238*l+1.18*fine
    elif key=='male_casualsuit02':v=160+.302*l+1.02*fine
    else:v=25+.896*l+.71*fine
    n=len(c);y,x=np.mgrid[:n,:n].astype('f4')
    warp=np.sin((x+.14*y)*2.49)*np.sin((y-.07*x)*2.379)
    heather=rng.normal(0,2.32,(n,n))+warp*1.97
    dyed=np.clip(v+heather,3,242)*(.15+.85*active)
    # Distinct woven accent on the lining of the quilted jackets.
    lining=(c[:,:,0]>c[:,:,1]*1.35)&(c[:,:,0]>59)
    c[:]=dyed[:,:,None]+(c-l[:,:,None])*(.17 if key.endswith('03') else .26)
    if key.endswith('05'):c[lining]*=[1.23,.82,.79]
    return Image.fromarray(np.clip(rgba,0,255).astype('u1'))

def atlas(out):
    rng=np.random.default_rng(6417)
    W,H=C.WIDTH,C.HEIGHT
    img=Image.new('RGBA',(W,H),'white')
    relief=np.empty((H//2,W//2,3),'u1');relief[:]=[128,128,255]
    response=np.full((H//4,W//4),167,'u1')
    for key,(x,y,w) in C.TILES.items():
        if key=='plain':continue
        skin=key.startswith(('young_','old_'))
        apparel=key.startswith(('male_','female_','namuhekam_','toigo_'))
        hair=key.startswith(('afro','bob','short','long','braid','ponytail'))
        eye=key in ('green','bluegreen','grey','brown','brownlight')
        brows=key.startswith(('eyebrow','eyelash'))
        if skin:
            tile=Image.fromarray(colour_skin(key,w-4,rng)[0]).convert('RGBA')
        elif key in ('locks','afro01'):
            from groom import fibres
            tile=Image.fromarray(fibres(w-4,rng,key=='afro01'))
        elif key=='enamel':
            ref=Image.open(BytesIO(C.ASSETS.read('teeth/teeth_shape01/teeth.png'))).convert('RGBA')
            tile=ref.resize((w-4,w-4),Image.Resampling.LANCZOS)
        elif key in ('bob01','bob02'):
            from sweep import texture
            tile=Image.fromarray(texture(w-4,rng))
        elif key=='crop':
            from groom import root_texture
            tile=Image.fromarray(root_texture(w-4,rng))
        elif key=='oxford':
            from satchel import oxford
            tile=Image.fromarray(oxford(w-4,rng)).convert('RGBA')
        elif key=='jersey':
            n=w-4;a,b=np.mgrid[:n,:n].astype('f4')
            fleck=gaussian_filter(rng.normal(0,10.4,a.shape),2.01)
            g=rng.normal(0,6.89,a.shape)+1.83*np.sin(a*1.75)*np.cos(b*2.58)+fleck
            g+=2.46*np.sin(.27*b-.073*a)+1.7*np.sin(.188*a+.104*b)+2.33*np.cos(.21*b+.28*a)
            tile=Image.fromarray(np.clip(199+g,99,237).astype('u1')).convert('RGBA')
        else:
            path=C.surface_file(key)
            src=C.archive(key)
            image=Image.open(BytesIO(src.read(path))).convert('RGBA')
            tile=image.resize((w-4,w-4),Image.Resampling.LANCZOS)
            if apparel:tile=tone_fabric(key,tile,rng)
            elif brows:
                pix=np.asarray(tile).copy()
                pix[:,:,:3]=244;pix[:,:,3]=np.rint(pix[:,:,3]*(.518 if key.startswith('eyebrow') else .401)).astype('u1')
                tile=Image.fromarray(pix)
            else:
                tile=C.surface_response(tile,key)
                if eye:
                    pix=np.array(tile,dtype='f4')
                    yy,xx=np.mgrid[:w-4,:w-4].astype('f4')/(w-4)
                    r=np.minimum(np.hypot(xx-.29,yy-.71),np.hypot(xx-.707,yy-.297))
                    iris=np.clip((.117-r)/.011,0,1)
                    center=np.clip((.05-r)/.01,0,1)
                    pupil=np.clip((r-.032)/.014,0,1)
                    m=np.clip(iris*1.1,0,1)[:,:,None]
                    rgb=pix[:,:,:3]
                    k=.53 if key in ('green','grey','bluegreen') else 1.11
                    rgb[:]=rgb*(1.-m)+m*(rgb*k+[11.,9.,5.])
                    rgb[:]*=(1-.84*center[:,:,None])
                    rgb[:]*=(.836+.121*m)
                    # Veins, the warm iris border and a small diffuse reflection
                    # of the sky. The wet clear coat supplies the moving highlight.
                    limb=np.exp(-((r-.108)/.0092)**2)
                    radial=np.exp(-((r-.076)/.026)**2)
                    a=np.arctan2(yy-np.where(xx>.5,.297,.71),xx-np.where(xx>.5,.707,.29))
                    fleck=(np.sin(37*a+12*r)+.52*np.sin(91*a+48*r))*radial
                    rgb[:]+=fleck[:,:,None]*np.array([6.,5.,4.])
                    rgb[:]*=(1-.33*limb[:,:,None])
                    reflection=np.exp(-((xx-np.where(xx>.5,.679,.262))/.0101)**2-((yy-np.where(xx>.5,.268,.681))/.0098)**2)
                    rgb[:]+=reflection[:,:,None]*np.array([81.,86.,92.])
                    tile=Image.fromarray(np.clip(pix,0,255).astype('u1'))
                if hair:
                    pix=np.asarray(tile).copy()
                    col=pix[:,:,:3].astype('f4')
                    lum=col@np.array([.25,.62,.13],'f4')
                    sharp=lum-gaussian_filter(lum,1.52)
                    col+=sharp[:,:,None]*.606
                    if key=='afro01':col=col*1.18+[7,7,8]
                    if key=='short02':col=col*1.25+[2,2,1]
                    pix[:,:,:3]=np.clip(col,3,223).astype('u1')
                    tile=Image.fromarray(pix)
        img.paste(tile,(x+2,y+2))
        # Two-pixel gutters avoid sampling the adjacent swatch in mild minification.
        for j in (0,1):
            img.paste(tile.crop((0,0,1,w-4)),(x+j,y+2))
            img.paste(tile.crop((w-5,0,w-4,w-4)),(x+w-2+j,y+2))
            img.paste(tile.crop((0,0,w-4,1)),(x+2,y+j))
            img.paste(tile.crop((0,w-5,w-4,w-4)),(x+2,y+w-2+j))
        n=w//2
        ref=tile.convert('L').resize((n,n),Image.Resampling.LANCZOS)
        a=np.asarray(ref,dtype='f4')/255
        gloss=.138 if eye else .278 if 'glasses' in key else .536 if hair else .633 if key.startswith('shoes') else .789
        if key in ('jersey',C.SWEATER):gloss=.834
        if key in ('locks','crop','bob01','bob02'):gloss=.613
        if key=='enamel':gloss=.37
        if key=='afro01':gloss=.716
        rough=gloss-.19*(a-gaussian_filter(a,4.36))
        if skin:
            vectors,rough=skin_relief(key,n,rng)
        else:
            direct=None
            if key not in ('bob01','bob02','oxford','jersey','locks','afro01','crop','enamel'):
                folder=path.rsplit('/',1)[0]+'/'
                options={'namuhekam_male_polo_shirt':'Polo_Normal_OpenGL.png',
                         'toigo_fisherman_sweater':'shirt-knit-NORM.png'}
                f=folder+options.get(key,key.replace('_grey','')+'_normal.png')
                if f in src.namelist():
                    normal=Image.open(BytesIO(src.read(f))).convert('RGB').resize((n,n),Image.Resampling.LANCZOS)
                    direct=np.asarray(normal,dtype='f4')/127.5-1.
            m=gaussian_filter(a,.37)-gaussian_filter(a,1.82)
            dy,dx=np.gradient(m)
            factor=0 if eye or brows else 1.47 if hair else .708
            vectors=np.stack([-dx*factor,dy*factor,np.ones_like(dx)],axis=2)
            if direct is not None:
                vectors[:,:,:2]+=direct[:,:,:2]*(.91 if hair else 1.073)
                vectors[:,:,2]=np.clip(direct[:,:,2],.6,1)
            if apparel or key=='jersey':
                vectors[:,:,:2]+=rng.normal(0,.059,(n,n,2))
            if key=='jersey':
                yy,xx=np.mgrid[:n,:n].astype('f4')
                vectors[:,:,0]+=.121*np.sin(2.633*xx+1.71*np.sin(yy*.89))
                vectors[:,:,1]+=.099*np.cos(2.921*yy+.65*np.sin(xx*2.69))
            if key=='oxford':
                yy,xx=np.mgrid[:n,:n].astype('f4')
                vectors[:,:,:2]+=rng.normal(0,.081,(n,n,2))
                vectors[:,:,1]+=.117*np.cos(2.81*yy)
            if key=='afro01':vectors[:,:,:2]*=5.8
        vectors=C.unit(vectors)
        norm=np.rint((vectors*.5+.5)*255).astype('u1')
        norm[:1,:,:]=norm[-1:,:,:]=[128,128,255]
        norm[:,:1,:]=norm[:,-1:,:]=[128,128,255]
        relief[y//2:y//2+n,x//2:x//2+n]=norm
        rough=np.clip(rough,.094,.938).reshape(n//2,2,n//2,2).mean((1,3))
        response[y//4:y//4+n//2,x//4:x//4+n//2]=np.rint(rough*255)
    img.save(out/'atlas.webp','WEBP',quality=94,method=4)
    Image.fromarray(relief).save(out/'relief.webp','WEBP',lossless=True,method=4)
    Image.fromarray(response).convert('RGB').save(out/'roughness.webp','WEBP',lossless=True,method=4)
