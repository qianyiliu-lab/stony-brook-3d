"""Fitting helpers for standalone campus character assets."""
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.interpolate import make_interp_spline
from scipy.spatial import cKDTree
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

def unit(v):
    return v/np.maximum(1.e-12,np.linalg.norm(v,axis=-1,keepdims=True))

def curl(xyz,landmark,weights):
    """Pose the finger phalanges around their own joints and preserve palm orientation."""
    posed=xyz.copy()
    hand_bases=[]
    for s,side in [(-1,'.R'),(1,'.L')]:
        origin=landmark(xyz,'wrist'+side)
        def finger(i,j):
            return landmark(xyz,'finger%d-%d'%(i,j)+side)
        y=unit(origin-finger(3,1))
        across=finger(2,1)-finger(5,1)
        x=unit(np.cross(y,across)); z=np.cross(x,y)
        axes=np.column_stack((x,y,z))
        hand_bases.append(Rotation.from_matrix(axes.T).as_quat().round(6).tolist())
        for i in range(1,6):
            # Flexion is distributed along all three bones, with the ulnar digits closing more.
            amounts=[.04,.045,.035] if i==1 else [.18+(i-2)*.053,.40+.04*(i-2),.235]
            matrix=np.eye(4)
            for j,angle in enumerate(amounts,1):
                pivot=finger(i,j)
                axis=z if i!=1 else unit(x*.61+z*.47-y*.34)
                rot=Rotation.from_rotvec(-s*axis*angle).as_matrix()
                if j==1:
                    # Adduction decreases the otherwise visibly spread rest-pose fingers.
                    rot=Rotation.from_rotvec(x*[0,.22,.18,-.028,-.21,-.39][i]).as_matrix()@rot
                m=np.eye(4);m[:3,:3]=rot;m[:3,3]=pivot-rot@pivot
                matrix=matrix@m
                ww=np.array(weights['finger%d-%d'%(i,j)+side])
                vi=ww[:,0].astype(int)
                change=xyz[vi]@matrix[:3,:3].T+matrix[:3,3]-xyz[vi]
                posed[vi]+=ww[:,1,None]*change
    return posed,hand_bases

def regular_shoes(record,joints):
    p,t,f,w,d=record
    v=p.copy()
    # The built-in sneakers have tall socks. Taper the covered part inside long jeans.
    for s,i in [(-1,7),(1,13)]:
        heel=joints[i]
        shin=joints[i-1]
        select=np.flatnonzero(s*p[:,0]>0)
        points=p[select]
        u=np.clip((points[:,1]-heel[1])/(shin[1]-heel[1]),0,1)
        centre=heel+(shin-heel)*u[:,None]
        factor=np.clip((points[:,1]-heel[1]-.10)/.49,0,1)
        v[select,0]=points[:,0]+(centre[:,0]-points[:,0])*.39*factor
        v[select,2]=points[:,2]+(centre[:,2]-points[:,2])*.33*factor
    return v,t,f,w,d

def sole_profile(p,ankle):
    """Support distances of a rolling shoe sampled over forefoot and heel pitch."""
    v=p[p[:,0]>.01]-ankle
    phi=np.linspace(-.45,.65,23)
    heights=np.max(-v[:,1,None]*np.cos(phi)+v[:,2,None]*np.sin(phi),axis=0)
    return np.round(heights,6).tolist()

def signpow(v,u):
    return np.sign(v)*np.abs(v)**u

def cross_section(n,power):
    angle=np.arange(n)*2*np.pi/n
    return signpow(np.cos(angle),power),signpow(np.sin(angle),power)

def loops(count,n,ends=False):
    faces=[]
    for i in range(count-1):
        for k in range(n):
            a=i*n+k;b=i*n+(k+1)%n
            faces.extend([(a,b,b+n),(a,b+n,a+n)])
    if ends:
        for k in range(1,n-1):
            a=(count-1)*n
            faces.extend([(0,k+1,k),(a,a+k,a+k+1)])
    return faces

def tube(surface,points,width,thick,bone='chest',channel=6,segments=8,basis=(1,0,0),power=.72):
    points=np.array(points)
    a,b=cross_section(segments,power)
    tangent=unit(np.gradient(points,axis=0))
    z=unit(np.cross(tangent,np.broadcast_to(basis,tangent.shape)))
    x=unit(np.cross(z,tangent))
    ring=points[:,None,:]+x[:,None,:]*width*a[None,:,None]+z[:,None,:]*thick*b[None,:,None]
    if not isinstance(bone,str):bone=np.repeat(bone,segments,axis=0)
    surface.extra(ring.reshape((-1,3)),loops(len(points),segments,True),bone,channel)

def cushion(surface,origin,width,height,depth,channel,curvature=.1,segments=24):
    corners=[(-1,.50,.50),(-.97,.83,.81),(-.89,.965,.96),(-.78,1,1),(.47,1,1),(.74,.953,.94),(.91,.79,.82),(.98,.55,.61),(1,.22,.32)]
    a,b=cross_section(segments,.56)
    xyz=[]
    for fraction,sx,sz in corners:
        for x,z in zip(a,b):
            xyz.append([x*width*sx, fraction*height, -z*depth*sz+fraction*height*curvature+.0022*np.cos(4*x+fraction*6)])
    surface.extra(np.array(origin)+xyz,loops(len(corners),segments,True),'chest',channel)

def backpack(surface,j,body,cloth,tri,skin,pack,specs,index):
    if not pack:return
    shoulder=j[14]
    scale=np.clip(shoulder[0]/.173,.87,1.12)
    # Select the centroid of the back surface, excluding loose cuffs and shirt tails.
    ytop=shoulder[1]+.02*scale
    centreY=ytop-.209*scale
    visible=cloth[(np.abs(cloth[:,0])<.128*scale)&(np.abs(cloth[:,1]-centreY)<.18*scale)]
    back=visible[:,2].min() if len(visible) else -.125
    z=back-.042*scale
    w=(.136+.009*(index%3))*scale
    h=.198*scale
    depth=.063*scale
    cushion(surface,[0,centreY,z],w,h,depth,5)
    cushion(surface,[0,centreY-.090*scale,z-depth-.022*scale],w*.86,h*.47,.026*scale,5)
    # YKK-style seams, rubber pulls, leather tabs and a top handle.
    for x in [-1,1]:
        tube(surface,[[x*(w*fx),centreY+fy*h,z-depth*fz] for fx,fy,fz in
            [(.98,-.71,.35),(.99,-.14,.30),(.99,.45,.25),(.92,.72,.18),(.75,.89,.12),(.45,.976,.09),(.06,1,.03)]],
            .0033,.0021,channel=6,segments=6,basis=(0,0,1))
    for sign in (-1,1):
        trail=np.array([[sign*(w*f),centreY+y*h,z-depth*d] for f,y,d in
                   [(.83,-.46,1.55),(.798,-.18,1.52),(.66,-.08,1.53),(.29,-.02,1.48),(.0,-.012,1.49)]])
        tube(surface,trail,.0025,.0021,channel=6,segments=6,basis=(0,0,1))
    x=.066*scale
    tube(surface,[[x,centreY-.015,z-depth*1.55],[x-.003,centreY-.052,z-depth*1.84]],
         .006,.002,channel=7,segments=6)
    cushion(surface,[0,centreY+.076*scale,z-depth+.003],.021*scale,.014*scale,.004*scale,7,segments=8)
    arc=np.linspace(0,np.pi,9)
    tube(surface,np.column_stack((.048*np.cos(arc),centreY+h+.024*np.sin(arc),np.full_like(arc,z+.024))),.009,.003,
         channel=6,segments=6,basis=(0,0,1))
    # Trace the player's fitted garment with rays. Straps curve over, not through, the shoulders.
    scene=EmbreeScene()
    mesh=TriangleMesh(scene,np.ascontiguousarray(cloth,dtype=np.float32),np.ascontiguousarray(tri,dtype=np.int32))
    def cast(origins,d):
        origins=np.ascontiguousarray(origins,dtype=np.float32)
        d=np.ascontiguousarray(np.broadcast_to(d,origins.shape),dtype=np.float32)
        target=scene.run(origins,d,output=1)
        ok=target['primID']>=0
        return origins[ok]+d[ok]*target['tfar'][ok,None]
    for s in (-1,1):
        x=s*.105*scale
        high=cast(np.column_stack((np.full(35,x),np.full(35,2.),np.linspace(z+.012,.129,35))),(0,-1,0))
        high=high[high[:,1]>shoulder[1]-.014]
        peak=high[:,1].max() if len(high) else shoulder[1]+.071
        y=np.linspace(shoulder[1]-.274*scale,peak-.018,16)
        xloc=s*np.interp(y,[y.min(),shoulder[1]-.139,shoulder[1],peak],[.152,.129,.106,.105])*scale
        front=cast(np.column_stack((xloc,y,np.full_like(y,.51))),(0,0,-1))
        if len(front)<5:continue
        front[:,2]+=.012
        front=front[::-1]
        arc=np.array([[x,centreY+h-.078*scale,z+.017],
                      [x,centreY+h-.02*scale,z+.057],
                      [x,peak-.030,back+.040],
                      [x,peak+.006,(back+front[0,2])*.5],
                      [x,peak-.005,front[0,2]-.022]])
        # Continue around the waist to a low anchor on the bag.
        low=[[s*.171*scale,front[-1,1]-.023,front[-1,2]-.013],
             [s*.171*scale,centreY-.105*scale,z*.33],
             [s*w*.89,centreY-.132*scale,z+.039]]
        pts=np.vstack((arc,front))
        path=make_interp_spline(np.arange(len(pts)),pts,k=2)(np.linspace(0,len(pts)-1,27))
        # Attach the lower strap to thorax/abdomen, the crown to the collar.
        follow=np.zeros((len(path),len(skin[0])))
        follow[:,1]=np.clip((j[2,1]+.065-path[:,1])/.17,0,.77)
        follow[:,2]=1-follow[:,1]
        tube(surface,path,.022*scale,.006*scale,follow,5,8,power=.40)
        for edge in (-1,1):
            path2=path.copy();path2[:,0]+=.019*edge*scale
            tube(surface,path2,.0015,.006*scale,follow,6,4)
        tube(surface,np.vstack((front[-1],low)),.013,.003,channel=6,basis=(0,1,0),segments=6)
        tube(surface,front[-3:]+[0,0,.006],.020,.003,channel=6,power=.40,segments=6)
