"""Parametric day packs, with sewn panels reconstructed on the fitted clothing."""
import numpy as np
from scipy.interpolate import PchipInterpolator, make_interp_spline
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from fitting import unit,tube,cross_section,loops,cushion
from compile import B,BONES

def oxford(n,rng):
    """A neutral cross-woven shell. Cotton yarn, coarse rib and fine warp lines."""
    from scipy.ndimage import gaussian_filter
    y,x=np.mgrid[:n,:n].astype('f4')
    phase=.19*np.cos(x*.041)+.23*np.sin(y*.087)
    h=np.sin(y*1.803+phase)*np.sin(x*2.907+.09*np.sin(y*.21))
    i=.5*np.sin(y*2.7)+.18*np.sin(x*2.96)
    weave=12.74*h+9.44*i
    rip=(np.cos(x*2*np.pi/17.1)**24+np.cos(y*2*np.pi/17.1)**24)
    pigment=202.+rng.normal(0,8.33,y.shape)+gaussian_filter(rng.normal(0,34.,y.shape),3.47)
    folds=.84*np.cos(x*.157+y*.053)+np.cos(x*.253-y*.133)+np.cos(.089*x+.08*y)
    return np.clip(pigment+weave-rip*7.2+folds*2.,105,245).astype('u1')

def cloth(surface,p,tri,uv,skin='chest',channel=5,shade=None):
    points=np.asarray(p,float).reshape(-1,3)
    faces=np.stack([tri,tri],axis=2)
    w=np.zeros((len(points),len(BONES)))
    if isinstance(skin,str):w[:,B[skin]]=1
    else:w[:]=skin
    surface.add(points,np.asarray(uv).reshape(-1,2),faces,w,'oxford',channel)
    if shade is not None:surface.variate(np.broadcast_to(shade,np.asarray(p).shape[:-1]).ravel())

def seam(surface,points,wide=.0021,rad=.0014,channel=6,basis=(0,0,1),weight='chest',segments=6,power=.728):
    tube(surface,points,wide,rad,bone=weight,channel=channel,basis=basis,segments=segments,power=power)

def clasp(surface,p,turn=1,basis=(0,0,1),size=.034):
    # Small stitched tab with folded tyre-rubber end and contrasting pull.
    sign=1 if turn>0 else -1
    metal=[p,p+[.001*sign,-.005,-.0028],p+[.003*sign,-.011,-.006]]
    tube(surface,metal,.0041,.00256,channel=6,segments=8)
    tip=np.array([metal[-1]+[0,.002,0],metal[-1]+[.002*sign,-.002,-.001],
                  p+[.005*sign,-size,-.010],p+[.0057*sign,-size-.003,-.0092]])
    tube(surface,tip,.005,.00159,channel=7,segments=6,power=.5)
    seam(surface,tip[2:]+[0,0,-.00118],.0022,.00082,6,basis=(1,0,0))

def shell(surface,y0,z0,w,h,d,scale,style):
    # A bias-cut, top-tapered elliptical panel, superelliptic through the middle.
    # Map trims, zipper tracks and patch pocket onto the same analytic surface.
    fractions=np.array([-1,-.99,-.97,-.927,-.86,-.76,-.63,-.48,-.34,-.21,-.09,.03,.15,.29,.43,.57,.69,.793,.875,.94,.979,.996,1])
    profile=np.array([
        [-1,.339,.36],[-.988,.675,.72],[-.955,.874,.91],[-.908,.952,.97],
        [-.803,.986,1.],[-.559,1.014,1.031],[-.205,1,.993],[.186,.99,.991],
        [.456,.962,.948],[.645,.914,.881],[.799,.826,.767],[.91,.673,.593],
        [.965,.493,.43],[.992,.293,.25],[1,.092,.114]])
    section=PchipInterpolator(profile[:,0],profile[:,1:])
    power=.693 if style!=1 else .614
    def point(x,y,z=None):
        x,y=np.broadcast_arrays(x,y)
        shape=section(y)
        dx=np.clip(x,-1.,1.)
        f=dx*w*shape[...,0]
        z=np.maximum(0.,1.-np.abs(dx)**(2/power))**(power/2) if z is None else z
        depth=shape[...,1]*d*z
        bend=.00196*np.sin(15*y+9*dx+style)+.00097*np.cos(6.714*y-13*dx+.154)
        bend+=.0021*np.sin(31*y-5*dx+style)*np.exp(-((y+.506)/.36)**2)*dx**2
        v=.00253*np.cos(6*dx-2*y+style)+.00147*np.cos(13*dx+11*y)
        return np.stack([f*(1+.013*np.sin(7*y+4*dx+style)),y0+y*h+v,
                         z0-depth+y*h*.052+z*bend],axis=-1)
    def at(angle,y):
        a,b=np.cos(angle),np.sin(angle)
        return point(np.sign(a)*abs(a)**power,y,np.sign(b)*abs(b)**power)
    # Extra longitudinal samples avoid a faceted, box-like silhouette.
    r=32
    a=np.linspace(0,np.pi*2,r+1)
    caps=np.vstack((np.arange(r),np.arange(r)+1))
    xyz=at(a[None,:],fractions[:,None])
    face=[]
    for i in range(len(fractions)-1):
        k=np.arange(r)+i*(r+1)
        face.extend(np.stack((k,k+1,k+r+2),axis=1))
        face.extend(np.stack((k,k+r+2,k+r+1),axis=1))
    top=(r+1)*(len(fractions)-1)
    for i in range(1,r-1):
        face.extend([(0,i+1,i),(top,top+i,top+i+1)])
    uv=np.stack(np.broadcast_arrays((a/(2*np.pi))[None,:],.5+fractions[:,None]*.5),axis=-1)
    shade=.896+.073*np.sin(a)[None,:]-.269*np.exp(-((fractions[:,None]+.985)/.074)**2)
    cloth(surface,xyz,face,uv,shade=shade)
    # Padded dark floor panel wraps around both sides.
    v=np.array([-.974,-.927,-.863,-.842,-.831])
    x=at(a[:-1][None,:],v[:,None])
    x=x+(x-[0,y0,z0])*[.009,.002,.014]
    surface.extra(x.reshape(-1,3),loops(len(v),r),'chest',6)
    # A zipper track runs from the flanks over the crown. The measured
    # gradient points away from the shell, keeping the piping barely proud.
    for sign in (-1,1):
        yy=np.array([-.795,-.64,-.46,-.285,-.067,.131,.312,.467,.573,.687,.783,.854,.925,.961,.988,.997,1.])
        dist=np.where(yy<.854,1.,np.maximum(.03,1-7.1*(yy-.854)))
        p=point(sign*np.ones_like(yy),yy)
        p[-1,0]=0.;p[-1,1]=y0+h+.0006
        p+=np.stack([.0011*sign*dist,.00147*(1.-dist),-.0021*np.ones_like(dist)],axis=1)
        seam(surface,p,.0056,.0026,6)
        seam(surface,p+[0.,.0001,.00429],.00144,.00183,5)
        seam(surface,p+[0.,.0001,-.00467],.00129,.00167,5)
        # A shell seam above the gusset.
        p=point(.894*sign,yy)
        p[:,:]+=[sign*.001,.00056,-.001]
        seam(surface,p,.00137,.00121,5,basis=(0,0,1),segments=5)
        if sign>0:
            clasp(surface,p[10]+[0,0,-.0021],turn=-1)
        # Gathered elastic side pocket, turning into a bound edge.
        b=np.linspace(-.746,.726,11)
        if sign<0:b=np.pi-b[::-1]
        v=np.array([-.841,-.795,-.648,-.414,-.243,-.169,-.145,-.106])
        x=at(b[None,:],v[:,None])
        puff=np.sin(np.linspace(0,np.pi,len(b)))[None,:]
        x[:,:,0]+=sign*(.00112+np.array([.00057,.005,.014,.019,.016,.014,.012,.009])[:,None]*puff)
        x[:,:,1]+=np.sin(np.linspace(0,4*np.pi,len(b)))[None,:]*.00126
        x[:,:,2]+=.0023*np.sin(np.linspace(0,5*np.pi,len(b)))[None,:]
        f=[]
        for i in range(len(v)-1):
            for k in range(i*len(b),i*len(b)+len(b)-1):
                f.extend([(k,k+1,k+1+len(b)),(k,k+1+len(b),k+len(b))])
        uv=np.stack(np.meshgrid(np.linspace(.1,.7,len(b)),np.linspace(.08,.712,len(v))),axis=-1)
        cloth(surface,x,f,uv,shade=.681+.083*puff)
        seam(surface,x[-1],.0031,.0023,6,basis=(0,1,0))
        for side in (0,-1):seam(surface,x[:,side],.00148,.00163,5,segments=5)
    # A deliberately asymmetric bulge, falling slightly from the right edge.
    def pocket(u,v):
        k=1-.108*np.abs(v)**5-.036*np.abs(v)**2
        a=.847*k*u
        b=-.371+.417*v+.049*(1.-u*u)*v+.017*u+.044*(style-1)
        p=point(a,b)
        p[...,2]-=.0023+(.0381+.007*style)*scale*np.maximum(0.,(1.-abs(u)**5)*(1.-abs(v)**5))**.337
        p[...,2]+=(.00183*np.cos(8*u+v*2)+.00134*np.sin(7*v-2*u))*np.cos(np.pi*.5*v)
        return p
    u=np.array([-1.,-.989,-.956,-.871,-.773,-.621,-.43,-.21,0,.21,.43,.621,.773,.871,.956,.989,1.])
    v=np.array([-1.,-.987,-.945,-.853,-.745,-.59,-.41,-.23,-.037,.187,.364,.513,.624,.672,.761,.892,.947,.985,1.])
    U,V=np.meshgrid(u,v);xyz=pocket(U,V)
    k=np.arange(U.size).reshape(U.shape)[:-1,:-1].ravel()
    # -Z faces the viewer from behind.
    tri=np.vstack((np.stack((k,k+len(u),k+1),axis=1),np.stack((k+1,k+len(u),k+len(u)+1),axis=1)))
    uv=np.stack([.49+U*.48,.46+V*.407],axis=-1)
    shade=.928+.068*V-.22*abs(V)**6-.083*abs(U)**6
    cloth(surface,xyz,tri,uv,shade=shade)
    # Bonded tape follows the exact edge of the bulging lower panel.
    for row in [0,-1]:seam(surface,xyz[row],.00179,.00191,6,basis=(0,1,0))
    for col in [0,-1]:seam(surface,xyz[:,col],.0018,.00161,6)
    z=pocket(u,.602-.075*u**2)+[0,0,-.00038]
    seam(surface,z,.0043,.00236,6,basis=(0,1,0))
    seam(surface,z+[0.,.0044,-.00064],.00123,.00133,5,basis=(0,1,0),segments=5)
    seam(surface,z+[0.,-.0044,-.00074],.00122,.00137,5,basis=(0,1,0),segments=5)
    clasp(surface,z[6 if style%2==0 else 11]+[0,0,-.0023],turn=1 if style==2 else -1)
    # Woven label with two embossed bars, no brand mark.
    p=point(-.29 if style==2 else 0.,.432 if style==1 else .397)+[0,0,-.00153]
    cushion(surface,p,.022*scale,.0118*scale,.00231,7,curvature=.018,segments=8)
    for y,l in [(.0022,.0128),(-.0021,.0082)]:
        row=np.array([p+[-l,y,-.00367],p+[0.,y,-.00459],p+[l,y,-.00369]])
        seam(surface,row,.00077,.00066,6,basis=(0,1,0),segments=4)
    # Padded lift strap.
    t=np.linspace(0,np.pi,14)
    x=np.column_stack((.049*np.cos(t),y0+h-.014+.040*np.sin(t),z0+.014+.008*np.sin(t)))
    seam(surface,x,.008,.0034,6,segments=8,power=.468)

def harness(surface,j,cloth_vertices,tri,w,h,y0,z0,scale,back,index):
    s0=EmbreeScene()
    ref=TriangleMesh(s0,np.ascontiguousarray(cloth_vertices,dtype=np.float32),np.ascontiguousarray(tri,dtype=np.int32))
    def cast(origins,d):
        origins=np.ascontiguousarray(origins,dtype=np.float32)
        d=np.ascontiguousarray(np.broadcast_to(d,origins.shape),dtype=np.float32)
        target=s0.run(origins,d,output=1)
        ok=target['primID']>=0
        return origins[ok]+d[ok]*target['tfar'][ok,None]
    shoulder=j[14]
    for side in (-1,1):
        x=side*.107*scale
        high=cast(np.column_stack((np.full(53,x),np.full(53,2.),np.linspace(z0+.012,.129,53))),(0,-1,0))
        high=high[high[:,1]>shoulder[1]-.014]
        if not len(high):continue
        peak=high[:,1].max()
        y=np.linspace(shoulder[1]-.248*scale,peak-.028,18)
        xloc=side*np.interp(y,[y.min(),shoulder[1]-.139,shoulder[1],peak],[.143,.123,.107,.107])*scale
        front=cast(np.column_stack((xloc,y,np.full_like(y,.51))),(0,0,-1))
        if len(front)<5:continue
        front[:,2]+=.0118
        if index==7:
            # Lift the inner edge where this jacket's broad lapel overlaps.
            front[:,2]+=.015*np.exp(-((front[:,1]-shoulder[1]+.022)/.084)**2)
        front=front[::-1]
        arc=high[(high[:,2]>=back+.028)&(high[:,2]<=front[0,2]-.021)][::3]
        if len(arc):
            arc[:,1]+=.0121
            # Eliminate a sudden dip at the hood and smooth the shoulder bridge.
            arc[:,1]=np.maximum(arc[:,1],np.interp(arc[:,2],[arc[0,2],arc[len(arc)//2,2],arc[-1,2]],[peak-.013,peak+.002,peak-.014]))
        start=[[x,y0+h-.097*scale,z0+.016],[x,y0+h-.058*scale,z0+.044]]
        pts=np.vstack((start,arc,front))
        length=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
        length+=np.arange(len(length))*.00114
        path=make_interp_spline(length,pts,k=2)(np.linspace(0,length[-1],36))
        follow=np.zeros((len(path),len(BONES)))
        follow[:,1]=np.clip((j[2,1]+.065-path[:,1])/.17,0,.71)
        follow[:,2]=1-follow[:,1]
        tangent=unit(np.gradient(path,axis=0))
        outward=unit(np.cross(tangent,np.broadcast_to([1.,0.,0.],tangent.shape)))
        across=unit(np.cross(outward,tangent))
        t=np.linspace(0,1,len(path))
        width=(.0197+.0043*np.sin(2.754*t)-.00357*t**3)*scale
        a,b=cross_section(10,.41)
        points=path[:,None,:]+across[:,None,:]*(width[:,None]*a[None,:])[:,:,None]+outward[:,None,:]*(.00554*b[None,:,None])
        tex=np.stack(np.meshgrid(.13+.1*a,np.linspace(.02,.98,len(t))),axis=2)
        cloth(surface,points,loops(len(t),10,True),tex,np.repeat(follow,10,axis=0))
        for sign in (-1,1):
            trail=path+across*(width*.965*sign)[:,None]+outward*.0035
            seam(surface,trail,.0013,.00178,6,(1,0,0),follow,segments=4)
        # An adjustable nylon web and flattened loop follow the outer torso.
        low=[[side*.165*scale,front[-1,1]-.029,front[-1,2]-.027],
             [side*.17*scale,y0-.112*scale,z0*.308],
             [side*w*.902,y0-.147*scale,z0+.045]]
        web=make_interp_spline(np.arange(4),np.vstack((front[-1],low)),k=2)(np.linspace(0,3,9))
        blend=np.exp(-np.linspace(0,1,len(web))**2/.12)
        webWeights=follow[-1][None]*blend[:,None]
        webWeights[:,2]+=1.-blend
        # Keep the joint sewn under the yoke on bent and twisting torsos.
        web[0]=path[-1]-tangent[-1]*.0048
        seam(surface,web,.0121,.00293,6,basis=(0,1,0),weight=webWeights,segments=7,power=.52)
        # Webbing adjuster, two stops and a leather pull.
        for k in (-12,-4,-2):
            p=path[k]+outward[k]*.0062
            t=across[k]*width[k]*1.096
            q=np.vstack([p-t,p,p+t])
            seam(surface,q,.0039 if k!=-12 else .006,.0025,6,basis=(0,1,0),weight=np.repeat(follow[k,None],3,axis=0),segments=6,power=.48)
        seam(surface,path[-7:-2]+outward[-7:-2]*.00645,.00991,.00142,6,basis=(1,0,0),weight=follow[-7:-2],segments=6,power=.51)
        seam(surface,path[-15:-12]+outward[-15:-12]*.00608,.0074,.00184,7,basis=(1,0,0),weight=follow[-15:-12],segments=6,power=.408)

def make(surface,j,cloth,tri,skin,index):
    shoulder=j[14]
    scale=np.clip(shoulder[0]/.173,.87,1.12)
    h=(.194+.004*(index%3))*scale
    y0=shoulder[1]+.026*scale-h
    used=cloth[np.unique(tri)]
    visible=used[(np.abs(used[:,0])<.126*scale)&(np.abs(used[:,1]-y0)<.179*scale)]
    back=np.quantile(visible[:,2],.012) if len(visible) else -.125
    d=(.064+.003*(index%2))*scale
    z0=back-d+.012*scale
    w=(.135+.008*(index%3))*scale
    shell(surface,y0,z0,w,h,d,scale,index%3)
    harness(surface,j,cloth,tri,w,h,y0,z0,scale,back,index)
