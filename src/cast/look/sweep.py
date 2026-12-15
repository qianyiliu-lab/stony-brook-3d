"""Side-parted bobs. Root lines follow a cast of each fitted skull.
The lower locks follow gravity to clear the eyes and soften the jaw silhouette.
"""
import numpy as np
from math import pi
from scipy.ndimage import gaussian_filter,map_coordinates
import compile as C
from haircut import smooth,ribbons
from groom import ring_mesh,sample_rays,perturb

def texture(n,rng):
    y,x=np.mgrid[:n,:n].astype('f4')/n
    # A lock combed from its root near Y=0 to the tapered end near Y=1.
    u=x+.014*np.sin(2*np.pi*y+3*x)+.0058*np.sin(11*y+43*x)+.0026*np.cos(31*x-19*y)
    def field(scale):
        g=gaussian_filter(rng.normal(0,1,(n,n)).astype('f4'),scale,mode='wrap')
        v=map_coordinates(g,[y*n,(u%1)*n],order=1,mode='wrap')
        return v/v.std()
    base=167+field((24,2.6))*17.+field((18,.47))*21+field((6,.38))*12.+field((1.2,.39))*7.
    base*=.77+.15*np.sin(pi*y)+.156*y
    edge=.978-y+.018*field((13,1.9))+.021*field((26,.47))
    alpha=np.clip(.49+edge/.041,0,1)
    return np.clip(np.dstack((base,base*.964,base*.922,255*alpha)),0,255).astype('u1')

def sample(s,u,v):
    return np.stack([map_coordinates(s[:,:,i],[v*(s.shape[0]-1),u*(s.shape[1]-1)],order=1,mode='nearest') for i in range(3)],axis=2)

def comb(surface,c,out,index,side,rng):
    # Thin, coherently swept ribbons break up the curved cap and taper freely
    # past the outer edge. Keep the eye area clear even on the swept side.
    for layer,n in enumerate([92,54,79]):
        thin=layer==2; fringe=layer==1
        steps=11 if not thin else 8
        t=np.linspace(0.,1.,steps)[None,:]
        u0=rng.uniform(.038,.988,(n,1)) if not fringe else rng.uniform(.014,.29,(n,1))
        b=rng.uniform(.031,.141,(n,1))
        start=rng.uniform(.009,.327,(n,1))
        end=rng.uniform(.61,1.022,(n,1))
        if thin:
            start=rng.uniform(.17,.764,(n,1))
            end=np.minimum(start+rng.uniform(.287,.573,(n,1)),1.034)
        v=start+(end-start)*t
        curl=rng.uniform(-.031,.026,(n,1))
        u=u0+b*(t-.46)+curl*np.sin(2*pi*t)+.012*np.sin(19*u0-7*t)*np.sin(pi*t)
        u=np.maximum(.004,u)
        p=sample(c,u,v)
        normal=C.unit(sample(out,u,v))
        extra=rng.uniform(.0018,.0073,(n,1)) if not thin else rng.uniform(.002,.011,(n,1))
        lift=-.0037*(1-t)-.00062*t+extra*np.sin(pi*t)**.994
        if fringe:lift+=.00171*np.sin(.21+pi*t)
        lift*=.71+.29*smooth(u/.121)
        p+=normal*lift[:,:,None]
        p[:,:,0]+=np.minimum(0,u)*.116*side*np.sin(pi*v)
        p[:,:,1]-=np.maximum(0,v-1)*.224
        width=rng.uniform(.0027,.0079,(n,1)) if not thin else rng.uniform(.000069,.000206,(n,1))
        width=width*(.139+.772*np.sin(pi*t))*(1-.78*t**5)
        width*=.57+.43*smooth(u/.093)
        gain=rng.uniform(.58,.97,(n,1))*(.773+.143*np.sin(pi*t)+.081*t)
        ribbons(surface,p,normal,width,gain,rng,not thin)

def bob(surface,xyz,coords,index,rng):
    import nape
    original=len(surface.parts)
    warm=index in (4,8)
    eye=coords(.5*(C.landmark(xyz,'eye.L')+C.landmark(xyz,'eye.R')))
    origin=eye-[0.,-.012,.077]
    count=42
    u=np.linspace(0.,1.,count)[None,:]
    t=np.linspace(0.,1.,17)[:,None]
    v=np.linspace(.037,1.,24 if index==10 else 17)[:,None]
    # Root line across the crown, favouring one side. The contour reaches
    # the nape through the centre of the occipital region.
    k=.374+u*(pi-.491-.374)
    x0=np.sin(pi*(.5+.5*u))*{4:.167,6:-.094,8:.257,10:-.068}[index]
    start=C.unit(np.stack([x0,np.sin(k),np.cos(k)],axis=2))
    roots=[];result=[]
    key='bob02' if warm else 'bob01'
    for sign in (-1,1):
        broad=(sign<0)==warm
        wave=.492 if warm else .903
        edge=(.884 if warm else .937)+(.117 if not broad else .0)
        edge+=.198 if index==8 else .031 if index==10 else 0.
        heading=edge+(pi-edge)*(u**.864)
        end=np.stack([sign*np.sin(heading),.006+.079*np.cos(heading),np.cos(heading)],axis=2)
        # Spherical interpolation avoids a flattened crown on the wide side.
        alpha=np.arccos(np.clip((start*C.unit(end)).sum(2),-.999,.999))[:,:,None]
        q=(np.sin(alpha*(1-t[:,:,None]))*start+np.sin(alpha*t[:,:,None])*C.unit(end))/np.sin(alpha)
        q=C.unit(q)
        # A softly rounded front hairline and a lifted section at the part.
        q[:,:,1]-=(.123 if broad else .027)*np.sin(pi*t)*np.exp(-(u/.116)**2)
        q=C.unit(q)
        r=sample_rays(xyz,coords,origin,q)
        r=np.where((r>.042)&(r<.144),r,.083+.022*q[:,:,2]**2)
        r=np.minimum(r,.085+.044*np.abs(q[:,:,2])+.028*smooth(q[:,:,1]/.58))
        r=gaussian_filter(r,(.579,.673),mode='nearest')
        grain=perturb(q,14.27,rng)
        main=perturb(q,6.16,rng)
        rise=.007+.0085*np.sin(t*pi*.896)+.00146*grain+.00197*main
        rise+=.0057*np.exp(-((u-.063)/.122)**2)*np.sin(pi*t)
        rise+=.007*smooth(t)*np.sin(heading)**2
        rise-=.0083*np.exp(-(t/.077)**2)
        rise*=.38+.62*smooth(u/.079)
        rise-=.00886*np.exp(-(u/.023)**2)*np.exp(-(t/.141)**2)
        # At the very front, ensure the widest part of the sweep stays off the eyes.
        cap=origin+q*(r+rise)[:,:,None]
        cap[:,:,0]+=(.00172*np.sin(10*t+47*u)+.0028*np.sin(4*t-21*u))*np.sin(pi*u)
        cap[0]=origin+start[0]*(sample_rays(xyz,coords,origin,start)[0]+.00255)[:,None]
        cap[0,:,0]-=.00146*sign
        cap[0,:,1]+=.00217
        cap[0,0,1]-=.00215
        centre=cap[-1]
        radial=centre-origin;radial[:,1]=0
        radial=C.unit(radial)
        # Hang on both sides, allowing a little curl at the nape. The short
        # cut tucks behind the ears on its narrower side.
        sway=.0042*np.sin(18*u+6*v)+.00296*np.cos(7*u-5*v)
        twist=.0091*np.sin(v*4.29-1.1+17*u)
        tucks=.0095*(not broad)*np.exp(-((u-.178)/.184)**2)*np.sin(pi*v)
        length=(.143 if warm else .122)+(.018 if broad else -.008)*np.exp(-(u/.224)**2)
        length-=.028*(1.-np.sin(heading))+.0037*np.sin(28*u+1.61)+.00191*np.cos(67*u)
        fall=centre[None].copy()+radial[None]*(.005*wave*np.sin(7.2*v+u*4.)+.00159*np.sin(35*u+12*v)-.014*v**2.31+sway-tucks)[:,:,None]*smooth(v/.18)[:,:,None]
        fall[:,:,1]-=v*length
        fall[:,:,2]+=(-.008*v+.0047*np.sin(4.5*v))*np.exp(-(u/.471)**2)
        fall[:,:,0]+=sign*twist*np.sin(heading)*wave*v
        fall[:,:,0]+=sign*(.00481*np.sin(4.57*v)*np.exp(-(u/.13)**2))
        if index==8:fall=nape.gathered(centre,origin,sign,u,v,index)
        if index==10:fall=nape.long(centre,origin,sign,u,v)
        p=np.vstack((cap,fall));h=np.linspace(0,1,len(p))[:,None]
        p=gaussian_filter(p,(.72,.541,0),mode='nearest')
        p[0,0,1]-=.00091
        p[0,:,0]=cap[0,:,0]
        p[:,-1,0]=-sign*.00107*(.34+.66*h[:,0])
        uv=np.stack(np.broadcast_arrays(.009+.982*u,.994-.98*h),axis=2)
        out=C.unit(p-origin)
        out[len(cap):,:,1]*=.085
        out=C.unit(out)
        shade=(.892+.079*np.sin(21*u+3*h)+.051*np.sin(41*u-4.71*h)
               +.034*np.cos(9*u+21*h)-.208*np.exp(-((h-.034)/.089)**2))
        if sign<0:ring_mesh(surface,p,uv,13,key,shade)
        else:ring_mesh(surface,p[:,::-1],uv[:,::-1],13,key,shade[:,::-1])
        # Darken and close the undercut where the ear and the ends are visible.
        inner=p-.0045*out
        inner[:len(cap),:,1]-=.0042
        inner[-1]=p[-1]
        inner[:,0]=p[:,0]
        # A narrow strip around the hairline and hem supplies physical thickness.
        for a,b,coord in [(p[:,0],inner[:,1],uv[:,0]),(p[-1],inner[-2],uv[-1])]:
            arc=np.stack((a,(a+b)*.5,b))
            miduv=np.broadcast_to(coord[None],(3,len(a),2)).copy()
            miduv[:,:,1]=np.minimum(.87,np.maximum(.13,miduv[:,:,1]))
            ring_mesh(surface,arc,miduv,13,key,np.full(arc.shape[:2],.618))
        comb(surface,p,out,index,sign,rng)
        # A thin fan of baby hairs rooted on the forehead, curving back into
        # the part. Their angular noise masks the otherwise sharp leading seam.
        n=76
        h0=rng.uniform(.003,.456,(n,1))
        phase=np.linspace(0,1,6)[None]
        U=np.zeros_like(h0)+phase*rng.uniform(.021,.067,(n,1))
        V=h0+rng.uniform(.018,.119,(n,1))*phase
        root=sample(p,U,V)
        norm=C.unit(root-origin)
        radius=sample_rays(xyz,coords,origin,norm)
        valid=np.all((radius>.049)&(radius<.139),axis=1)
        norm=norm[valid];root=root[valid];radius=radius[valid];n=len(norm)
        ground=origin+norm*(radius+.00078)[:,:,None]
        strand=root+norm*(.00157*np.sin(pi*phase))[:,:,None]-[0,.0011,0]
        strand=ground*(1-smooth(phase/.616))[:,:,None]+strand*smooth(phase/.616)[:,:,None]
        strand[:,:,1]-=rng.uniform(.00089,.00399,(n,1))*(1-phase)**2
        width=rng.uniform(.000101,.00037,(n,1))*(.19+.83*np.sin(.064+pi*phase))
        brightness=rng.uniform(.372,.885,(n,1))*np.ones_like(phase)
        ribbons(surface,strand,norm,width,brightness,rng,False)
        roots.append(p[:8,:2].reshape(-1,3));result.append(p.reshape(-1,3))
    if index==8:nape.knot(surface,origin,rng,index)
    if index==10:nape.hold(surface,original,origin,index)
    surface.roots=np.vstack(roots)
    return np.vstack(result)
