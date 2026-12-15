"""Conforming folded wing feathers, guard feathers and curly tail on drakes."""
from measure import *
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
from scipy.ndimage import gaussian_filter
import math
rng=np.random.default_rng(270)
def pack(x,dtype):return base64.b64encode(np.asarray(x,dtype=dtype).tobytes()).decode('ascii')
def lin(color):
    return ((np.array([(color>>16)&255,(color>>8)&255,color&255])+.055*255)/(1.055*255))**2.4
def plumage(kind):
    goose=kind==2;drake=kind==0
    b,p,n,uv,t,colors=load(*assets[int(goose)])
    x,y,z=p.T
    angle=np.arctan2(y+.24,abs(x));radius=np.hypot(y+.24,x)
    mask=(y>-.405)&(y<.25)&(z<.402)&(z>-.826)&(radius>.101)
    # Interpolate each flank in longitudinal/oblique surface coordinates.
    A=np.linspace(-.12,1.72,191);Z=np.linspace(-.84,.399,186)
    zz,aa=np.meshgrid(Z,A)
    keys=np.stack([z[mask],angle[mask]],axis=1)
    r=LinearNDInterpolator(keys,radius[mask])(zz,aa)
    r[np.isnan(r)]=NearestNDInterpolator(keys,radius[mask])(zz[np.isnan(r)],aa[np.isnan(r)])
    r=gaussian_filter(r,.93)
    def point(z,theta,lag,sign):
        s=(z-Z[0])/(Z[1]-Z[0]);t=(theta-A[0])/(A[1]-A[0])
        ii=int(np.clip(math.floor(s),0,len(Z)-2));jj=int(np.clip(math.floor(t),0,len(A)-2))
        ds=min(1.,max(0.,s-ii));dt=min(1.,max(0.,t-jj))
        flat=r[jj,ii]*(1.-ds)+r[jj,ii+1]*ds
        under=r[jj+1,ii]*(1.-ds)+r[jj+1,ii+1]*ds
        radius=flat*(1-dt)+under*dt+lag
        return [sign*radius*math.cos(theta),radius*math.sin(theta)-.24,z]
    po=[];co=[];tri=[];uvs=[]
    def blade(sign,start,end,front,back,half,offset,tone,edge,segments=8,shaft=True):
        init=len(po);ncol=7
        rnd=rng.uniform(.91,1.075)
        for i in range(segments+1):
            along=i/segments;curve=math.sin(math.pi*along)**.62
            taper=(.057+.943*curve)*(.83+along*.32)
            phi=front+(back-front)*along+.048*math.sin(math.pi*along)
            z=start+(end-start)*along
            for j in range(7):
                w=[-1.,-.81,-.069,0,.069,.81,1.][j]
                theta=phi+w*taper*half
                elevation=offset*(.789-.172*abs(w))+.016*curve*(1.-abs(w)**1.32)-.031*(1.-along)**3-.009*along
                elevation+=.0025*curve*math.sin(27.*along+3.*w)
                elevation+=.0021*(j==3)*shaft+.0011*rng.uniform(-1,1)
                po.append(point(z+.012*w*curve,theta,elevation,sign))
                uvs.append([.5+.499*w,along*(.927+.071*rnd)])
                c=lin(tone);e=lin(edge)
                edge_f=(.749 if j in (0,6) else .063)+.23*along**4
                if j==3 and shaft:edge_f=.222
                co.append((c+(e-c)*min(1,edge_f))*rnd*(.74+.27*along))
                if i and j:
                    l=init+i*ncol+j
                    tri.extend([[l-ncol-1,l-1,l],[l-ncol-1,l,l-ncol]] if sign>0 else [[l-ncol-1,l,l-1],[l-ncol-1,l-ncol,l]])
    for sign in [-1,1]:
        # The overlapping bundles are stacked from the outstretched
        # rectrices towards the shoulder. They taper along the body.
        if drake:
            from mantle import folded
            folded(sign,po,co,uvs,tri,lin,p)
        else:
            for j in range(7):
                blade(sign,.018-j*.036,-.722+j*.034,.671+.091*j,.361+.079*j,.152,.018+j*.004,0x463e31 if goose else 0x674b30,0x766958 if goose else 0xd6ba8d,11)
            for row in range(3):
                for j in range(6):
                    start=-.25+.106*j+rng.uniform(-.031,.024)
                    end=start-.287-rng.uniform(0,.13)
                    center=.59+row*.299+.046*j
                    color=int(rng.choice([0x615341,0x75634c,0x544737] if goose else [0x654822,0x583b20,0x523824]))
                    blade(sign,start,end,center,center-.145,.219,.016+row*.006+.001*j,color,0x92816a if goose else 0xdcc292)
            for j in range(8):
                a=.481+.116*j
                blade(sign,.226+rng.uniform(-.042,.041),-.096+rng.uniform(-.098,.071),a,a-.176,.144,.012+.001*j,0x806d53 if goose else 0x805a37,0x998368 if goose else 0xe6cdaa,7)
        if drake:
            # Two curled central rectrices, seen in side profile.
            for k in range(2 if sign>0 else 1):
                oo=len(po)
                for i in range(29):
                    f=i/28;arc=f*(4.893+.31*k)-.761
                    z=-.793-.026*k-(.067+.006*k)*math.sin(arc)
                    y=-.214-.021*k-(.084+.008*k)*math.cos(arc)
                    for j in [-1,1]:
                        w=.0213*(1.-f**1.84*.898)*j
                        po.append([sign*(.019+.012*k+.006*f)+w*.52,y+w*math.cos(arc),z+w*math.sin(arc)])
                        uvs.append([.5+j*.47,f])
                        co.append(lin(0x261e20 if j==1 else 0x121923))
                    l=oo+i*2
                    if i:tri.extend([[l-2,l-1,l],[l,l-1,l+1]])
    P=np.array(po);T=np.array(tri)
    assert len(P)<=65535 and np.isfinite(P).all() and T.max()<len(P)
    norms=np.zeros_like(P)
    for j in range(3):
        a,b,c=P[T[:,j]],P[T[:,(j+1)%3]],P[T[:,(j+2)%3]]
        norm=np.cross(b-a,c-a)
        flip=(norm*np.column_stack((a[:,0],a[:,1]+.24,np.zeros(len(a))))).sum(1)<0
        norm[flip]*=-1
        np.add.at(norms,T[:,j],norm)
    normlen=np.linalg.norm(norms,axis=1)
    norms[normlen<1e-9]=[0.,1.,0.]
    norms/=np.linalg.norm(norms,axis=1,keepdims=True)
    # glTF and Three turn normals around on the inside of a double-sided
    # triangle. Orient the triangles, not only the vertex normals.
    norm=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    bad=(norm*norms[T].mean(axis=1)).sum(axis=1)<0.
    print("Outward winding",int(bad.sum()))
    T[bad]=T[bad,::-1]
    print(kind,len(P),len(T),np.min(P,axis=0),np.max(P,axis=0))
    return {k:pack(v,'<u2' if k=='i' else '<f4') for k,v in zip('pnciu',[P,norms,co,T,uvs])}
out=[plumage(k) for k in range(3)]
# Parametric barb and rachis atlas. Both web and native renders use the UVs.
y,x=np.mgrid[0:1792,0:896];u=x/895.*2.-1.;v=y/1791.;a=abs(u)
h=v+.128*a+.049*a*a+.015*np.sin(v*13+u*4)+.0018*np.sin(v*109+u*6)
fissures=(np.sin(h*261.4)*.5+.5)**15*(np.sin(h*66.04+7)*.5+.5)**3
shade=.906+.059*np.sin(h*1077.9)+.084*np.sin(h*1394.623)+.041*np.cos(h*273.5)
shade+=.054*np.sin(3.4*u)+.033*np.exp(-((u+.03)/.032)**2)-.041*np.exp(-((u-.06)/.044)**2)
phase=u+.0041*np.sin(v*91.+u*6)+.008*np.cos(v*81.+np.sin(u*72.))+.005*np.sin(u*33.+v*12.)+.006*np.cos(v*147.6+u*12.)
shade+=.107*np.sin(phase*507.+2.5*np.sin(h*68.)+.831*np.sin(phase*35.))+.051*np.cos(h*117.3+3.4*phase)
shade+=rng.normal(size=u.shape)*.046-.23*fissures*a+.063*a**6-.157*(1-v)**3
rgb=np.stack((shade,shade,shade),axis=2)
im=Image.fromarray(np.uint8(np.clip(rgb,0,1)*255));buf=io.BytesIO();im.save(buf,'JPEG',quality=94)
atlas='data:image/jpeg;base64,'+base64.b64encode(buf.getvalue()).decode()
f=here/'primaries.js'
f.write_text('const FOLDED_WINGS='+json.dumps(out)+';\nconst BARBS='+json.dumps(atlas)+';\n',encoding='ascii')
