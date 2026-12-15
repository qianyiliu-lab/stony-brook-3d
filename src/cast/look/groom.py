"""Surface-combed hair. Root caps follow the character's own skull rays."""
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
import compile as C
from haircut import crop,root_texture,groom_locks,edges

def fibres(n,rng,curly):
    Y,X=np.mgrid[:n,:n].astype('f4')
    u=X/n;v=Y/n
    if curly:
        # Varied-direction, small coils; broad modulation of light is generated
        # by the actual locks and by the anisotropic material, not this layer.
        value=np.full((n,n),42.,'f4')
        for size,amount in ((14,4.),(3.2,6.4),(1.,7.1),(.3,4.1)):
            d=gaussian_filter(rng.normal(size=u.shape).astype('f4'),size,mode='wrap')
            value+=d*amount/d.std()
        curl=np.sin(2*np.pi*(8*u+3*v))+.55*np.cos(2*np.pi*(7*u-4*v))
        value+=6.6*np.sin(2*np.pi*(76*u+9*v)+curl*4.62+value*.07)
        out=np.dstack((value,value*.798,value*.693,np.full_like(u,255.)))
    else:
        drift=(.022*np.sin(8*v+6*u)+.031*np.sin(13.6*u+4.08*v))*v
        phi=(u+drift)*2*np.pi
        f=np.sin(63*phi+.55*np.sin(5.*v+23*phi))
        g=np.sin(121*phi-.71*np.cos(4*v+9*phi))
        bright=np.sin(phi*9.38)*.14+np.sin(phi*15.78)*.074
        density=np.clip((f+.54*g+bright)*.515+.664-.64*v**3,0,1)
        value=205+31*g+26*bright+14*np.sin(phi*21.39+v*1.28)
        out=np.dstack((value,value*.989,value*.968,density*255.))
    return np.clip(out,2,255).astype('u1')

def perturb(normals,freq,rng):
    k=C.unit(rng.normal(size=(7,3)))
    phase=rng.uniform(0,2*np.pi,len(k))
    field=np.sin((normals@k.T)*freq+phase).sum(-1)
    return field/np.maximum(field.std(),1.e-8)

def ring_mesh(surface,p,uv,col=3,key='afro01',values=None):
    rows,cols,_=p.shape
    raw=p.reshape(-1,3)
    indices=np.arange(len(raw)).reshape(rows,cols)
    a=indices[:-1,:-1].ravel();b=a+1
    faces=np.vstack((np.stack([a,b,b+cols],axis=1),np.stack([a,b+cols,a+cols],axis=1)))
    f=np.stack([faces,faces],axis=2)
    w=np.zeros((len(raw),len(C.BONES)));w[:,4]=1
    surface.add(raw,uv.reshape(-1,2),f,w,key,col,False)
    if values is not None:surface.variate(values.ravel())
    return raw

def sample_rays(xyz,coords,origin,directions):
    p=coords(xyz)
    scene=EmbreeScene()
    geom=TriangleMesh(scene,np.ascontiguousarray(p,'f4'),np.ascontiguousarray(C.FACES[:,:,0],dtype='i4'))
    direct=np.ascontiguousarray(directions.reshape(-1,3),'f4')
    org=np.ascontiguousarray(np.broadcast_to(origin,direct.shape),'f4')
    hits=scene.run(org,direct,query='DISTANCE').reshape(directions.shape[:-1])
    return hits

def coils(surface,points,radii,index,count,rng,tip=False):
    from face import strips
    choice=rng.integers(0,len(points),count)
    centres=points[choice];out=C.unit(radii[choice])
    steps=8
    t=C.unit(np.cross(rng.normal(size=(count,3)),out))
    b=np.cross(out,t)
    u=np.linspace(0.,1.,steps)[None,:]
    phi=rng.uniform(-.7,.7,(count,1))
    theta=phi+u*rng.uniform(4.85,9.81,(count,1))
    radius=rng.uniform(.0013,.0044,(count,1))*(.59+.41*np.sin(np.pi*u))
    wave=np.sin(u*np.pi)
    h=wave*rng.uniform(.00297,.0103,(count,1))-.0028
    p=centres[:,None]+out[:,None]*h[:,:,None]+t[:,None]*(radius*np.cos(theta))[:,:,None]+b[:,None]*(radius*np.sin(theta))[:,:,None]
    w=np.zeros((count,steps,len(C.BONES)));w[:,:,4]=1.
    widths=rng.uniform(.00021,.00083,(count,1))*(1-.915*u**2)
    strips(surface,p,widths,w,13,out[:,None],rng.uniform(.4,.91,count))

def curly(surface,xyz,coords,index,rng):
    # Cast from a point inside the skull. Boundary angles follow the forehead,
    # short temple, upper ear and nape of each head in its own anatomical basis.
    crown=index==2
    eye=coords(.5*(C.landmark(xyz,'eye.L')+C.landmark(xyz,'eye.R')))
    centre=eye-[0.,-.016,.071 if crown else .078]
    n=87
    lat=np.linspace(0,1,23)[:,None]
    theta=np.linspace(-np.pi,np.pi,n)[None,:]
    line=np.interp(np.abs(theta),[0,.25,.554,.76,.856,.989,1.07,1.229,1.45,1.78,1.9,2.16,2.45,np.pi],
                   [.376,.405,.388,.316,.239,.124,-.249,-.074,-.022,-.061,-.196,-.554,-.788,-.891])
    line+=.0128*np.sin(37*theta)+.019*np.sin(8*theta)+.012*np.cos(3*theta)
    phi=line*(1-lat)+lat*(np.pi*.5-.0006)
    unit=np.stack((np.sin(theta)*np.cos(phi),np.sin(phi),np.cos(theta)*np.cos(phi)),axis=2)
    d=sample_rays(xyz,coords,centre,unit)
    fallback=.084-.009*np.abs(unit[:,:,0])
    d=np.where((d>.042)&(d<.132),d,fallback)
    smoothed=gaussian_filter(d,(.68,.783),mode=('nearest','wrap'))
    d=np.minimum(smoothed+.0022,d)
    grain=perturb(unit,25,rng);macro=perturb(unit,7,rng)
    lift=np.clip(lat*10.,0,1)
    phase=lat**.753
    bulk=(.005+.006*phase if crown else .005+.017*phase)
    offset=lift*(bulk+grain*.00147+macro*.00158)-.00117*(1.-lift)
    cap=centre+unit*(d+offset)[:,:,None]
    cap[-1]=cap[-1].mean(0)
    cap[:,-1]=cap[:,0]
    uv=np.stack(np.broadcast_arrays((theta+np.pi)/(2*np.pi),lat),axis=2)
    brightness=np.clip(.796+.131*grain+.06*macro,.53,1.)
    surface.roots=cap[:3].reshape(-1,3)
    ring_mesh(surface,cap,uv,values=brightness)
    spread=cap[1:-1].reshape(-1,3)
    coils(surface,spread,spread-centre,index,112 if crown else 173,rng)
    edges(surface,xyz,coords,centre,line,index,rng)
    if crown:
        groom_locks(surface,cap,centre,index,rng,True)
        # Tied puff. A separate lobed volume and tight spring ribbons absorb
        # highlights at different frequencies, including around the silhouette.
        anchor=centre+np.array([-.01,.079,-.068])
        az=np.linspace(-np.pi,np.pi,55)[None,:]
        el=np.linspace(-np.pi*.499,np.pi*.499,24)[:,None]
        normals=np.stack((np.sin(az)*np.cos(el),np.broadcast_to(np.sin(el),(len(el),az.size)),np.cos(az)*np.cos(el)),axis=2)
        large=perturb(normals,8.17,rng)
        wave=perturb(normals,23.1,rng)
        mesh=anchor+normals*(np.array([.076,.061,.066])+(.00382*large+.00244*wave)[:,:,None])
        mesh[:,-1]=mesh[:,0]
        uv=np.stack(np.broadcast_arrays((az+np.pi)/(2*np.pi),.5+el/np.pi),axis=2)
        ring_mesh(surface,mesh,uv,values=np.clip(.803+.137*wave+.096*large,.48,1.))
        samples=mesh[2:-2].reshape(-1,3)
        coils(surface,samples,samples-anchor,index,208,rng,True)
        return np.vstack((spread,samples))
    return spread

def waveband(surface,origin,index,rng):
    # Individual tapered locks form an irregular forward fringe and the lifting
    # ridge above the parting. Layered grain is encoded in a tiny alpha chart.
    count=112 if index in (1,9) else 72
    sign=-1. if index in (1,3,11,12) else 1.
    angle=rng.uniform(-.888,.888,count)[:,None]
    level=rng.uniform(0,1,count)[:,None]
    u=np.linspace(0.,1.,7)[None,:]
    sweep=angle+sign*(.29+.318*level)*u
    bend=.56+.324*level-u*(.213+.246*level)+.069*np.sin(angle*4.2)
    mid=(np.pi/2.-.31)*(1-u)+bend*u
    elev=mid+.097*np.sin(np.pi*u)
    d=np.stack((np.sin(sweep)*np.cos(elev),np.sin(elev),np.cos(sweep)*np.cos(elev)),axis=2)
    axis=origin-[0,-.019,.074]
    grain=perturb(d,14.,rng)
    radius=.091+.0067*np.sin(np.pi*u)+.004*level+.0033*grain
    raw=axis+d*radius[:,:,None]
    raw[:,:,2]+=(.006+.004*level)*u
    tu=C.unit(np.cross(d,np.gradient(raw,axis=1)))
    width=rng.uniform(.003,.0087,(count,1))*(.26+.88*np.sin(.4+u*2.82))*np.maximum(.031,1.-u**5)
    points=raw[:,:,None]+tu[:,:,None]*np.array([-1,1])[None,None,:,None]*width[:,:,None,None]
    indices=np.arange(count*7*2).reshape(count,7,2)
    a,b=indices[:,:-1,0].ravel(),indices[:,:-1,1].ravel()
    triangles=np.vstack((np.stack((a,b,b+2),1),np.stack((a,b+2,a+2),1)))
    f=np.stack((triangles,triangles),2)
    uv=np.zeros((count,7,2,2))
    uv[:,:,:,0]=rng.uniform(.015,.836,(count,1,1))+np.array([.0,.142])[None,None,:]
    uv[:,:,:,1]=(1-u.T)[:,0][None,:,None]
    weights=np.zeros((count*14,len(C.BONES)));weights[:,4]=1
    surface.add(points.reshape(-1,3),uv.reshape(-1,2),f,weights,'locks',13,False)
    surface.variate(np.repeat(rng.uniform(.461,.964,count),14))
