"""Loose combed cuts with measured hairlines, layered locks and single flyaways."""
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
from math import pi
import compile as C

def smooth(v):
    v=np.clip(v,0,1)
    return v*v*(3-2*v)

def root_texture(n,rng):
    Y,X=np.mgrid[:n,:n].astype('f4')/n
    # Fine strands are stroked around the part. A warped coordinate avoids
    # independent identical stripes in each higher-frequency octave.
    d=Y*.132+.017*np.sin(13*X+4*Y)+.0057*np.cos(86*X+15*Y)
    u=X+d*(.49+.35*np.cos(2*pi*X))
    def field(scale):
        v=gaussian_filter(rng.normal(0,1,(n,n)).astype('f4'),scale,mode='wrap')
        v=map_coordinates(v,[Y*n,(u%1)*n],order=1,mode='wrap')
        return v/v.std()
    shade=171+field((18,1.06))*20+field((24,5))*12+field((4,.43))*17+field((1.04,.49))*7
    shade+=7.*np.sin(2*pi*(151*u+Y))
    shade+=6.*np.cos(2*pi*(35*u+2*Y))
    # Root stippling becomes individual short wisps in the alpha test.
    edge=1-Y-.039-.011*np.sin(61*u)+.008*field((7,2))+.009*field((10,.514))
    opacity=np.clip(.41+edge/.027,0,1)*255.
    return np.clip(np.dstack((shade,shade*.971,shade*.918,opacity)),0,255).astype('u1')

def sample(c,u,v):
    row=np.clip(v,0,1)*(c.shape[0]-1)
    col=((u+pi)/(2*pi)%1)*(c.shape[1]-1)
    return np.stack([map_coordinates(c[:,:,i],[row,col],order=1,mode='nearest') for i in range(3)],axis=2)

def ribbons(surface,centres,out,width,brightness,rng,tuft=True):
    count,steps,_=centres.shape
    tu=C.unit(np.cross(out,np.gradient(centres,axis=1)))
    points=centres[:,:,None]+tu[:,:,None]*np.array([-1,1])[None,None,:,None]*width[:,:,None,None]
    indices=np.arange(count*steps*2).reshape(count,steps,2)
    a,b=indices[:,:-1,0].ravel(),indices[:,:-1,1].ravel()
    tri=np.vstack((np.stack((a,b,b+2),1),np.stack((a,b+2,a+2),1)))
    f=np.stack((tri,tri),2)
    uv=np.zeros((count,steps,2,2))
    span=rng.uniform(.064,.113,(count,1,1))
    uv[:,:,:,0]=rng.uniform(.019,.851,(count,1,1))+np.array([0,1])[None,None,:]*span
    uv[:,:,:,1]=np.linspace(.988,.021,steps)[None,:,None]
    weights=np.zeros((count*steps*2,len(C.BONES)));weights[:,4]=1.
    surface.add(points.reshape(-1,3),uv.reshape(-1,2),f,weights,'locks' if tuft else 'plain',13,False)
    normals=surface.parts[-1][1]
    normals[:]=C.unit(normals*.28-.72*np.repeat(out.reshape(-1,3),2,axis=0))
    surface.variate(np.repeat(brightness.ravel(),2))

def groom_locks(surface,c,origin,index,rng,gathered=False):
    sign=-1 if index in (1,3,11,12) else 1
    short={1:.937,3:.38,7:1.,9:.74,11:.595,12:.62,2:.797}.get(index,1.)
    for layer,count in enumerate([142,103,86] if not gathered else [81,63,85]):
        fr=layer==1
        tiny=layer==2
        steps=6 if tiny else 7
        u=np.linspace(0,1,steps)[None,:]
        sector=rng.uniform(-pi,pi,(count,1)) if not fr else rng.uniform(-.936,.948,(count,1))
        level=rng.uniform(0,1,(count,1))
        finish=rng.uniform(.022,.634,(count,1)) if not fr else rng.uniform(-.024,.224,(count,1))
        height=rng.uniform(.0032,.0095,(count,1))
        height*=short
        if fr:height*=1.137
        if gathered:
            height*=.57
            finish*=.834
        if tiny:
            finish=rng.uniform(-.072,.11,(count,1))
            height*=.671
        front=smooth((1.68-np.abs(sector))/.977)
        length=rng.uniform(.32,.66,(count,1))
        if tiny:length*=.377
        if gathered:length*=.562
        if index==3:length*=.48
        start=np.minimum(.966,finish+length)
        body=(.531+.469*front)
        flow=-np.tanh(1.64*sector)*.262+sign*front*(.541+.249*level)
        if gathered:flow=-np.tanh(1.5*sector)*(.402+.157*level)
        if tiny:flow*=.425
        if index in (3,11):flow*=.61
        twist=rng.uniform(-.091,.091,(count,1))
        curve=np.sin(pi*u)
        sway=(.069+.023*np.cos(9*sector))*np.sin(u*6+3*sector)*curve
        if gathered:sway*=.248
        if tiny:sway*=.426
        theta=sector+flow*(u-1)+twist*(u-.63)+sway
        v=start*(1-u)+finish*u+.036*curve*np.sin(8*sector+2*u)
        raw=sample(c,theta,v)
        radial=C.unit(raw-origin)
        offset=-.0029*(1.-u)+curve*height*body-.0013*u**6
        if tiny:offset+=.0018*u
        # End a few fine hairs below the main hairline along the skin.
        raw[:,:,1]+=np.minimum(0,v)*.071
        raw[:,:,2]+=.126*np.minimum(0,v)*np.clip(radial[:,:,2],0,1)*.293
        strand=raw+offset[:,:,None]*radial
        r=rng.uniform(.0034,.0088,(count,1)) if not tiny else rng.uniform(.00012,.000272,(count,1))
        if gathered and not tiny:r*=.744
        if not tiny:r*=.821
        width=r*(.174+.871*np.sin(.153+u*2.89))*np.maximum(.023,1-u**4)
        strength=rng.uniform(.53,.984,(count,1))*(.717+.225*curve+.094*u)
        if not tiny:strength*=.943
        if gathered:strength*=.802
        ribbons(surface,strand,radial,width,strength,rng,not tiny)

def edges(surface,xyz,coords,origin,line,index,rng):
    # Individual fine hairs rooted on the skin just ahead of the main cap.
    # They cross the edge of the cap where the skin turns into a temple.
    from groom import sample_rays
    n=307
    t=np.array([0,.33,.64,1])[None,:]
    start=rng.uniform(-1.49,1.49,(n,1))
    if index in (2,5):sweep=np.tanh(3*start)*.069
    else:sweep=np.tanh(2.1*start)*.031-.078*(1 if index in (9,7) else -1)
    theta=start+(sweep+rng.normal(0,.043,(n,1)))*t
    basis=np.interp(start.ravel(),np.linspace(-pi,pi,line.size),line.ravel())[:,None]
    phi=basis+rng.uniform(-.031,.041,(n,1))+rng.uniform(.063,.174,(n,1))*t
    direction=np.stack((np.sin(theta)*np.cos(phi),np.sin(phi),np.cos(theta)*np.cos(phi)),axis=2)
    radius=sample_rays(xyz,coords,origin,direction)
    active=np.all((radius>.048)&(radius<.143),axis=1)
    radius=radius[active];direction=direction[active];n=len(direction)
    lift=np.array([.00009,.00138,.00346,.00416])[None,:]*rng.uniform(.666,1.396,(n,1))
    centres=origin+direction*(radius+lift)[:,:,None]
    width=np.array([.000035,.000102,.000143,.000051])[None,:]*rng.uniform(.56,1.13,(n,1))
    brightness=rng.uniform(.398,.832,(n,1))*np.ones((n,4))
    ribbons(surface,centres,direction,width,brightness,rng,False)

def crop(surface,xyz,coords,index,rng):
    from groom import sample_rays,ring_mesh,perturb
    eye=coords(.5*(C.landmark(xyz,'eye.L')+C.landmark(xyz,'eye.R')))
    origin=eye-[0.,-.017,.076]
    n=89;v=np.linspace(0,1,23)[:,None]
    theta=np.linspace(-pi,pi,n)[None,:]
    # Brow, receding temple, ear, mastoid, and neckline have independent
    # elevation profiles. The first row sits just beneath the skin.
    angle=np.abs(theta)
    line=np.interp(angle,[0,.16,.37,.562,.783,.903,.984,1.08,1.19,1.37,1.62,1.856,2.04,2.279,2.64,pi],
                   [.407,.418,.419,.372,.287,.205,.133,-.148,-.114,-.016,.003,-.114,-.386,-.665,-.812,-.849])
    line+=.0097*np.sin(theta*12+.291)+.0095*np.cos(theta*23+.533)+.0071*np.sin(theta*37)
    line+=.028*np.sin(theta*3+.84*index)
    if index==12:line+=.144*smooth((1.08-angle)/.64)
    if index==3:line-=.059*smooth((1.11-angle)/.74)
    if index==11:line+=.048*np.cos(3.44*theta+.16)*smooth((1.16-angle)/.591)
    if index==9:line+=.046*np.sin(theta*3.934)*smooth((1.-angle)/.5)
    phi=line*(1-v)+v*(.5*pi-.0005)
    d=np.stack((np.sin(theta)*np.cos(phi),np.sin(phi),np.cos(theta)*np.cos(phi)),axis=2)
    distance=sample_rays(xyz,coords,origin,d)
    fallback=.086-.013*np.abs(d[:,:,0])
    distance=np.where((distance>.048)&(distance<.141),distance,fallback)
    # Trim the ears where the scalp cast would otherwise rise over cartilage.
    distance=np.minimum(distance,.083+.052*smooth(np.abs(d[:,:,2])/.8)+.026*smooth(d[:,:,1]/.578))
    relief=gaussian_filter(distance,(.682,.813),mode=('nearest','wrap'))
    distance=np.minimum(relief+.0019,distance)
    front=smooth((1.33-angle)/.995)
    partial={1:-.47,3:-.165,7:.529,9:.357,11:-.03,12:-.712}.get(index,-.41)
    part=np.exp(-((theta-partial*(1+v))/.133)**2)*(1-.571*v)
    bias=(-.092 if index==1 else .126)
    main=np.exp(-((theta+bias*2.33)/.916)**2)
    height=.0049+.011*smooth((phi+.263)/1.681)
    height+=main*{1:.0085,3:.004,7:.0158,9:.0097,11:.0093,12:.0028}.get(index,.0082)*np.sin(pi*v)**.84
    height-=.00519*part*np.sin(pi*v)
    height*={1:.78,3:.449,7:1.,9:.821,11:.657,12:.638}.get(index,.88)
    fibre=perturb(d,16.7,rng);wide=perturb(d,6.3,rng)
    height+=.00081*fibre+.00102*wide
    lift=smooth((v+.004)/.117)
    height=height*lift-.0018*(1.-lift)
    surface_points=origin+d*(distance+height)[:,:,None]
    surface_points[:,:,0]+=bias*.053*front*np.sin(pi*v)
    surface_points[:,-1]=surface_points[:,0]
    surface_points[-1]=surface_points[-1].mean(0)
    uv=np.stack(np.broadcast_arrays((theta+pi)/(2*pi),v),axis=2)
    brightness=np.clip(.86+.09*wide+.072*fibre-.19*part-.022*front,.513,.973)
    surface.roots=surface_points[:3].reshape(-1,3)
    ring_mesh(surface,surface_points,uv,col=13,key='crop',values=brightness)
    groom_locks(surface,surface_points,origin,index,rng)
    edges(surface,xyz,coords,origin,line,index,rng)
    return surface_points.reshape(-1,3)
