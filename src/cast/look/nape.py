"""Long layered locks and wrapped knots over the measured skull cap."""
import numpy as np
from math import pi
import compile as C
from haircut import smooth,ribbons
from groom import ring_mesh

def gathered(c,origin,sign,u,v,index):
    # Interpolate by angle around the temples. Linear motion would cut
    # through the back of the skull. Curl tucked ends behind the ears.
    local=c-origin
    az=np.arctan2(sign*local[:,0],local[:,2])[None,:]% (2*pi)
    az=np.where(az>1.5*pi,pi,np.minimum(az,pi))
    a=smooth(.64*v+.43*np.sqrt(v))
    theta=az+(pi-az)*a+.018*np.sin(17*u+4*v)*np.sin(pi*v)
    r=np.hypot(local[:,0],local[:,2])[None,:]
    base=(.088+.021*np.abs(np.cos(theta))**2-.013*np.sin(pi*v)*np.sin(theta)**2)
    base+=.010*smooth((v-.67)/.33)
    base+=.0017*np.sin(17*u-2*v)+.00141*np.cos(32*u+3*v)
    radius=r+(base-r)*smooth(v/.346)
    fall=(.066 if index==8 else .047)+.039*np.exp(-u/.34)
    fall-=.006*np.exp(-((u-.24)/.115)**2)
    y=local[:,1][None,:]*(1-v)-fall*(1-(1-v)**1.4)
    y+=.0101*np.sin(pi*v)*np.sin(theta)**2+.0071*(1-v)*np.sin(6*v+17*u)*v
    x=sign*radius*np.sin(theta)+sign*.00491*smooth((v-.405)/.595)*(1-u)
    z=radius*np.cos(theta)
    return origin+np.stack((x,y,z),axis=2)

def long(c,origin,sign,u,v):
    local=c-origin
    # A shorter face-framing layer. The main fall drapes outside the jacket.
    wave=.0068*np.sin(16*u+5.21*v)+.00397*np.sin(45*u-11.74*v)+.0021*np.sin(94*u+17.9*v)
    length=.303-.129*np.exp(-(u/.217)**2)+.013*np.sin(7*u+sign)+.008*np.cos(23*u+4.)+.0038*np.sin(61*u)
    length+=.01*sign*np.exp(-u/.32)
    broad=(1-.23*smooth((v-.752)/.235))*(1+.052*np.sin(29*u+5.21*v)+.028*np.sin(42*u-7.84*v))
    spread=(.074+.047*v+.007*np.sin(v*9.13+11*u))*broad
    radius=.116+.043*v+.013*smooth((v-.327)/.576)+wave
    goal_x=sign*spread*np.sin(pi*.5*(1-u))+.0051*sign*np.sin(8.1*v+8*u)
    goal_z=-radius*(1-.213*(1-u)**4)
    y=local[:,1][None,:]-length*v
    a=smooth(v/.839)
    x=(local[:,0]+sign*wave*smooth(v/.214))*(1-a)+goal_x*a
    z=local[:,2][None,:]*(1-a)+goal_z*a
    z-=.0067*np.sin(11.8*v-13*u)*np.sin(pi*v)
    return origin+np.stack((x,y,z),axis=2)

def knot(surface,origin,rng,index):
    # Several lobes wind around one another. Continuous UVs follow the plait.
    count=3
    coil=np.linspace(0,2*pi,63)[:,None]
    section=np.linspace(0,2*pi,12)[None,:]
    z=origin+np.array([-.008,-.066 if index==8 else -.047,-.108])
    def ring(t,u,i):
        theta=t*2+i*(2*pi/count)+.247*np.sin(3*t+.193)
        radius=(.0285+.0096*np.cos(theta))*(1.023+.105*np.sin(3*t+.637)+.157*np.sin(t))
        orbit=.0119*np.sin(theta)+.0076*np.cos(t-.436)-.002
        radius=radius+.012*np.cos(u)
        orbit=orbit+.0129*np.sin(u)
        return z+np.stack((radius*np.sin(t)*1.146,radius*np.cos(t)+.005*np.sin(t),orbit),axis=2)
    for i in range(count):
        p=ring(coil,section,i)
        uv=np.stack(np.broadcast_arrays(.185+.401*section/(2*pi),.951-.872*coil/(2*pi)),axis=2)
        shade=.891+.063*np.sin(coil*3+i)+.098*np.cos(section*3+coil*2)
        ring_mesh(surface,p,uv,13,'bob02',shade)
        n=51;h=np.linspace(0,1,10)[None,:]
        t=rng.uniform(0,2*pi,(n,1))+h*rng.uniform(1.69,2.918,(n,1))
        u=rng.uniform(0,2*pi,(n,1))+h*rng.uniform(.25,2.1,(n,1))
        root=ring(t,u,i)
        norm=C.unit(root-ring(t,u+pi,i))
        lift=.0011+.00247*np.sin(pi*h)
        c=root+norm*(lift-.00255)[:,:,None]
        width=rng.uniform(.000193,.0023,(n,1))*(.127+.821*np.sin(pi*h))
        tone=rng.uniform(.358,.743,(n,1))*(.71+.293*np.sin(pi*h))
        ribbons(surface,c,norm,width,tone,rng,True)
    # The underlying coil closes the silhouette between adjacent braids.
    t=np.linspace(-pi/2,pi/2,14)[:,None]
    th=np.linspace(0,2*pi,28)[None,:]
    p=z+np.stack((np.cos(t)*np.sin(th)*.044,np.cos(t)*np.cos(th)*.034,.019*np.sin(t)+0*th),axis=2)
    uv=np.stack(np.broadcast_arrays(.005+.985*th/(2*pi),.48+.28*t),axis=2)
    ring_mesh(surface,p,uv,13,'bob02',np.full(p.shape[:2],.613))

def hold(surface,start,origin,index):
    # Give the lower lengths a progressively stronger shoulder binding. The
    # transition is wide enough to avoid a kink when a reader tilts her head.
    for part in surface.parts[start:]:
        vert=part[0];w=part[3]
        depth=origin[1]-vert[:,1]
        chest=smooth((depth-.064)/.166)*.896
        neck=.29*np.exp(-((depth-.129)/.061)**2)
        neck=np.minimum(neck,(1.-chest)*.64)
        w[:,2]=chest;w[:,3]=neck;w[:,4]=1-chest-neck
