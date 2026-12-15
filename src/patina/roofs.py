"""Build metric PBR fields without draping a photographic source onto the model.

The library monitor locations are shared with relief/melville.js. Storey tops, plant
sizes and deck joints have distinct measured and inferred levels, see WEATHER.md.
No site reference images are sampled. Generates maps & a local file:// payload.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import zoom, distance_transform_edt
import base64, json, sys, subprocess
here=Path(__file__).resolve().parent
root=here.parent
sys.path.insert(0,str(root))
from relief.match import points, monitor
out=here/'membranes'
out.mkdir(exist_ok=True)
script=['// Synthetic UV fields in metric units. Rebuild with patina/roofs.py.']
ff=next((root/'.tools/imageio_ffmpeg/binaries').glob('*.exe'),None) or 'ffmpeg'
LAP=3.048
def emit(key,pixels,q):
    size=pixels.shape
    if pixels.ndim==2:pixels=np.repeat(pixels[...,None],3,-1)
    pixels=np.clip(pixels+.5,0,255).astype(np.uint8)
    img=out/(key+'.jpg')
    subprocess.run([str(ff),'-hide_banner','-loglevel','error','-threads','2','-y','-f','rawvideo',
        '-pix_fmt','rgb24','-s','%dx%d'%(size[1],size[0]),'-i','pipe:0','-threads','2','-frames:v','1',
        '-c:v','mjpeg','-q:v',str(q),'-pix_fmt','yuvj444p',str(img)],input=pixels.tobytes(),check=True)
    print(key,size,'lo/mean/hi',pixels.min(),np.round(pixels.mean(axis=(0,1)),2),pixels.max(),img.stat().st_size,flush=True)
    script.append("SCANNED['"+key+"']='data:image/jpeg;base64,"+base64.b64encode(img.read_bytes()).decode()+"';")

def roof(type,U,V,span,N,seed):
    mel=type=='Melville'
    rng=np.random.default_rng(seed)
    a=(np.arange(N,dtype=np.float32)+.5)*span/N
    X,Y=np.meshgrid(U+a,V+a)
    def warp(n,degree=3):
        field=rng.normal(0,.82,(n,n)).astype(np.float32)
        return zoom(field,N/n,order=degree,mode='reflect') if n<N else field
    def band(v,w):return np.maximum(0.,1.-np.abs(v)/w)
    def soft(d,r):
        return np.clip(.5-d/max(r,1.e-5),0,1)
    def field(rectangles,pad=0.):
        # Distance to the curb. Mechanical fasteners give black strips. Silt
        # gathers in a second, much softer ring beyond each base.
        inside=np.zeros((N,N),bool)
        for x,y,w,d in rectangles:
            x0,x1=np.rint((np.array([x-w*.5-pad,x+w*.5+pad])-U)*(N/span)).astype(int).clip(0,N)
            y0,y1=np.rint((np.array([y-d*.5-pad,y+d*.5+pad])-V)*(N/span)).astype(int).clip(0,N)
            inside[y0:y1,x0:x1]=True
        return (distance_transform_edt(~inside)*(span/N)).astype(np.float32)
    grit=warp(N)
    lump=warp(int(span/.26))
    fine=warp(int(span/.145))
    cloud=warp(int(span/.938))*1.08+warp(int(span/3.2))*.87+warp(int(span/6.92))*.826
    aged=warp(int(span/3.765))*.75+lump*.25+fine*.16+grit*.122
    hue=warp(int(span/2.387))
    # Coarse, irregular silvered patches around known wet areas. Steep edge of
    # the stain is broken up by several scales of roof aggregate and wrinkles.
    if mel:
        plant=[(x,z,5.58,5.59) for x,zs,_ in monitor for z in zs]
        plant += [(b+i*7.62,z,3.24,3.25) for b,z in [(-81.4,-34.5),(-96.7,44.01)] for i in ([0,1,2,3,4,6] if z>0 else range(6))]
        plant += [(-94.5,-43.43,2.64,4.56),(-103.49,57.755,.783,.778),(-49.296,-50.14,.47,.48),(-39.37,51.47,.575,.568)]
        plant += [(x,z,1.262,1.214) for x,z in [(-58.96,-39.17),(-65.89,-38.23),(-34.93,-23.48),(-35.41,-20.42),(-61.27,40.51),(-60.23,42.96),(-37.53,59),(-98.34,-43.57),(-36.14,42.54),(-35.84,45.58),(-109.28,34.581)]]
        pool=[(-36.716,-48.15,2.07,.745),(-54.291,-48.06,2.313,.95),(-88.593,-31.129,2.677,.771),(-66.883,42.852,2.26,1.67),(-53.158,42.14,3.622,1.474),(-52.53,58.116,1.06,1.289),(-42.863,41.138,1.012,1.125),(-112.687,18.48,.844,1.717),(-72.71,40.66,.855,.505)]
        outer=[(u,v) for key,u,y,v,px,py in points() if key.startswith('rim')]
        rings=[outer,[(-99.96,-27.18),(-39.13,-27.18),(-39.13,37.05),(-99.96,37.05)]]
    else:
        plant=[(-8.093,9.432,5.31,3.473),(3.636,-5.963,3.325,4.822),(17.892,-10.471,8.602,3.641),(19.175,-6.088,2.77,3.258),(-18.935,31.863,7.163,2.731),(-19.873,27.24,3.197,3.583)]
        pool=[(-12.752,-8.565,.681,.76),(-12.582,-.375,.51,.663),(34.143,-9.55,2.183,1.564),(-4.719,-6.2,1.619,2.217),(-11.072,13.59,.872,.259)]
        q=next(b for b in json.loads((root/'campus.json').read_text(encoding='utf-8'))['b'] if b['id']==55675447)
        c,s=np.cos(.1587192028),np.sin(.1587192028)
        rings=[(np.array(q['p'])-[q['x'],q['z']])@np.array([[c,-s],[s,c]])]
    edge=np.ones((N,N),np.uint8)
    for ring in rings:
        for p,q in zip(ring,(*ring[1:],ring[0])):
            xx,yy=np.linspace(p,q,int(N/span*np.linalg.norm(np.subtract(q,p))*2)+3).T
            row=np.clip(((yy-V)*N/span).astype(int),0,N-1)
            col=np.clip(((xx-U)*N/span).astype(int),0,N-1)
            edge[row,col]=0
    foot=field(plant)
    rim=(distance_transform_edt(edge)*(span/N)).astype(np.float32)
    low=.044*lump+.234*aged+.14*cloud
    for x,y,w,d in pool:
        low+=np.maximum(0,1.64-.685*(((X-x)/w)**2+((Y-y)/d)**2))
    low+=band(foot-.494,.367)*.236
    stain=soft(.815-low,.364)
    wet=soft(1.282-low,.187)*np.clip((foot-.056)*6.,0.,1.)
    # Joints change direction at the west and east wings. Widths are adjusted
    # for coverage after linear filtering at the working texel density.
    cross=(Y>-27.1)&(Y<37.112)&((X<-89.765)|(X>-39.122)) if mel else X<-1.1
    course=np.where(cross,X+115.921 if mel else X+22.84,Y+41.611 if mel else Y+20.21)
    long=np.where(cross,Y,X)
    course+=warp(int(span/4.53))*.017+lump*.006
    row=np.floor((course+LAP*.5)/LAP).astype(int)+80
    phase=rng.uniform(-6,6,160).astype(np.float32)
    slab=rng.normal(0,1.84,160).astype(np.float32)[row]
    joint=(course+LAP*.5)%LAP-LAP*.5
    end=(long+phase[row]+15.24)%30.48-15.24
    weld=band(joint,.096)+band(end,.068)*.72
    tar=band(joint-.099,.061)+band(end+.077,.061)*.7
    # Thin tape repair at some lap intersections and a few dark replacement
    # squares. Independent of the noise that controls runoff.
    repair=np.zeros_like(X)
    for _ in range(39 if mel else 17):
        x,y,w,d=(rng.uniform(U,U+span),rng.uniform(V,V+span),rng.uniform(.27,1.38),rng.uniform(.19,.981))
        repair+=soft(np.maximum(abs(X-x)-w*.5,abs(Y-y)-d*.5),.066)*rng.uniform(.312,1.12)
    aoc=1.-.45*band(foot,.377)-.346*band(rim,.395)-.13*band(rim,.119)
    scale=.963 if mel else 1.042
    value=(83.71+grit*4.38+fine*3.38+lump*2.65+cloud*3.536+hue*1.879+slab+
        (32.47+aged*5.2)*weld-12.665*tar-15.284*repair-12.831*stain-15.361*wet+
        7.228*band(low-.77,.181)+13.171*band(foot-.536,.25)+9.365*band(rim-.477,.251))*aoc*scale
    dirt=hue+aged+stain
    color=np.stack([value-5.42+dirt*2.656,value-2.877+dirt*.503,value+5.381-dirt*1.92],-1)
    micro=(.00074*grit+.00113*fine+.00173*lump+.00362*cloud+.0103*weld-.0047*tar+.0032*repair)*(1-wet*.85)
    dv,du=np.gradient(micro,span/N)
    n=np.stack([-du,dv,np.ones_like(du)],-1)
    n*=1./np.sqrt((n*n).sum(-1))[...,None]
    rough=np.clip(.681+.044*hue+.053*grit+.027*cloud+.114*stain-.421*wet-.063*weld+.038*repair,.27,.911)
    key='Deck'+type+'-'
    emit(key+'Diffuse',color,2)
    emit(key+'Rough',255.*rough,4)
    emit(key+'nor_gl',127.5+127.5*n,2)
    print('fraction of wet patches %.3f%%, rms normal swing %.4f, lap width %.1f px'%
          (100*np.mean(wet),np.sqrt((du**2+dv**2).mean()),.096*N/span))
if __name__=='__main__':
    roof('Melville',-124.,-52.,120.,2048,5095)
    roof('PsychA',-26.,-28.,68.,1280,1994)
    (here/'roof-fields.js').write_text('\n'.join(script)+'\n',encoding='utf-8')
