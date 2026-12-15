"""Build the detailed campus cast. Write only to cast/look/cache for review."""
from pathlib import Path
from time import perf_counter
import base64,json,os,sys
if os.environ.get('SBU_CAST_THREADS'):
    import psutil
    me=psutil.Process()
    me.cpu_affinity(me.cpu_affinity()[:int(os.environ['SBU_CAST_THREADS'])])
DIR=Path(__file__).resolve().parent
CACHE=DIR/'cache'
CACHE.mkdir(exist_ok=True,parents=True)
sys.path.insert(0,str(DIR.parent))
import compile as C
import face
import surfaces
import anatomy
import numpy as np

AUXILIARY=['kneecap.R','kneecap.L','olecranon.R','olecranon.L']
PIVOTS=[6,12,9,15]
class Surface(C.Surface):
    def __init__(self):super().__init__();self.var={}
    def variate(self,value):
        assert len(value)==len(self.parts[-1][0])
        self.var[len(self.parts)-1]=value
    def rolls(self,rest):
        # Four intermediate rotations preserve the volume at a bent knee and
        # elbow. Unlike a modifier on the whole rig, the two fields differ on
        # the inside and outside of each fold and remain identical in WebGL.
        for index,part in enumerate(self.parts):
            points,normal,uv,weights,tints,tri,rays=part
            w=np.pad(weights,((0,0),(0,4)))
            for h,child in enumerate(PIVOTS):
                parent=child-1
                use=w[:,parent]+w[:,child]
                hit=use>.012
                if not np.any(hit):continue
                origin=rest[child]
                direction=(rest[child+1]-rest[parent])
                direction/=np.linalg.norm(direction)
                along=(points-origin)@direction
                depth=points[:,2]-origin[2]
                elbow=h>=2
                out=np.clip(.5+depth*(-9.8 if elbow else 7.4),0,1)
                width=(.091 if elbow else .137)*(.85+.31*out)
                value=np.clip(.5+.5*along/width,0,1)
                value=value*value*(3-2*value)
                influence=np.exp(-np.abs(along/(width*1.05))**4)
                value=w[:,child]/np.maximum(.000001,use)*(1.-influence)+value*influence
                helper=np.minimum(value,1.-value)*(.74+1.13*out)*influence
                w[hit,parent]=(use*(1.-value-helper*.5))[hit]
                w[hit,child]=(use*(value-helper*.5))[hit]
                w[hit,len(C.BONES)+h]=(helper*use)[hit]
            self.parts[index]=(points,normal,uv,w,tints,tri,rays)
    def bake(self,rays):
        core=super().bake(rays)
        raw=bytearray(base64.b64decode(core['data']))
        n=core['nv'];m=core['nt']
        bias=10*n+6*m+11*n
        vis=np.frombuffer(raw,dtype='u1',count=n,offset=bias)
        tint=np.frombuffer(raw,dtype='u1',count=n,offset=bias+n)
        # Dynamic lighting is evaluated again by Three and Cycles. Let some
        # skylight scatter under the cheekbones and through fibre silhouettes.
        scale=np.ones(n)
        scale[tint==0]=.61
        scale[(tint==11)|(tint==12)|(tint==13)]=.23
        scale[(tint==1)|(tint==2)]=.84
        values=255-(255-vis)*scale
        # Soft pigment beneath the brow guides remains when individual
        # strands are subpixel or removed by an intermediate level of detail.
        from scipy.spatial import cKDTree
        coords=np.frombuffer(raw,dtype='<i2',count=n*3).reshape(n,3)/14000.
        if (tint==11).any():
            k=tint==0
            d=cKDTree(coords[tint==11]).query(coords[k])[0]
            values[k]*=(1-.346*np.exp(-(d/.00617)**2))
        if hasattr(self,'roots'):
            k=tint==0
            d=cKDTree(self.roots).query(coords[k])[0]
            values[k]*=(1-.278*np.exp(-(d/.0068)**2))
        k=0
        for i,part in enumerate(self.parts):
            m=len(part[0])
            if i in self.var:values[k:k+m]*=self.var[i]
            k+=m
        vis[:]=np.clip(np.rint(values),0,255)
        # A second hemispherical integration strips the bag and straps from
        # the occluders for seated indoor students who have set their bag down.
        if rays and np.any(tint==5):
            bag=np.isin(tint,[5,6,7])
            normal=np.concatenate([p[1] for p in self.parts])
            blocks=[]; k=0
            for part in self.parts:
                f=part[5]+k
                if part[6]:blocks.append(f[~bag[f[:,0]]])
                k+=len(part[0])
            nocase=C.occlusion(coords,normal,np.concatenate(blocks),rays)
            delta=np.maximum(0.,255*nocase-np.frombuffer(base64.b64decode(core['data']),dtype='u1',count=n,offset=bias))
            values+=delta*scale
            core['unpackedAO']=C.embed(np.clip(np.rint(values),0,255).astype('u1').tobytes())
        core['data']=C.embed(bytes(raw))
        return core

def build(index,rays):
    name,sex,pigment,physique,head,outfit,shoe,hair,iris,brow,pack,specs=C.CAST[index]
    if index in (1,2):outfit='M02'
    xyz=face.shape(index)
    joints=C.joints_for(xyz)
    apparel=C.clothing(outfit)
    alt_top={0:C.SWEATER,4:C.POLO,5:C.POLO,8:C.SWEATER,11:C.POLO}.get(index)
    alt_legs=index in (3,4,8,11,12)
    if alt_top:apparel='male_casualsuit06'
    clothes=C.fit(apparel,xyz)
    sneakers=C.regular_shoes(C.fit('shoes'+shoe,xyz),joints)
    deleted=(C.fit('male_casualsuit03',xyz)[4] if alt_top==C.SWEATER else clothes[4])|sneakers[4]
    visible=~np.all(deleted[C.FACES[:,:,0]],axis=1)
    body=C.FACES[visible]
    base_y=sneakers[0][:,1].min()
    def coords(p):return .1*(p-[0,base_y,joints[0,2]])
    j=coords(joints)
    surface=Surface()
    relaxed,bases=C.curl(xyz,C.landmark,C.weights)
    skin='old_caucasian_male' if index==12 else C.skin_texture(sex,pigment)
    surface.add(coords(relaxed),C.SKIN_UV.material(skin,body),body,C.SKIN,skin)
    fabrics=[]
    if alt_top:
        p,t,f,w,d=C.fit(alt_top,xyz)
        if alt_top==C.POLO:
            # The supplied shirt has a separate overlapping rib-knit shell.
            # Replace the shell with one continuous bound cuff at the hem.
            f=f[t[f[:,:,1],0].min(1)<.8904]
        coverage=np.clip((joints[0,1]+2.2-p[:,1])/1.8,0,1)
        arm=np.clip((2.15-np.abs(p[:,0]))/.45,0,1)
        ease=(.032+.073*coverage)*arm
        p=p.copy();p[:,0]*=1+ease;p[:,2]+=ease*(p[:,2]-joints[0,2])
        fabrics.append((coords(p),t,f,w,alt_top,np.full(len(p),1)))
    if alt_legs:
        p,t,f,w,d=C.fit(C.TROUSERS,xyz)
        u=np.clip((p[:,1]-joints[0,1]+.35)/.65,0,1)
        p=p.copy();p[:,0]*=1-.05*u;p[:,2]-=.06*u*(p[:,2]-joints[0,2])
        fabrics.append((coords(p),t,f,w,C.TROUSERS,np.full(len(p),2)))
    p,t,f,w,d=clothes
    channel=C.cloth_parts(p,f)
    if alt_top:f=f[channel[f[:,0,0]]!=1]
    if alt_legs:f=f[channel[f[:,0,0]]!=2]
    if len(f):fabrics.append((coords(p),t,f,w,apparel,channel))
    outer=None
    for record in fabrics:
        p,t,f,w,k,ch=record
        if (DIR/'tailor.py').is_file() and '--flat' not in sys.argv:
            from tailor import adapt
            p,t,f,w,ch=adapt(p,t,f,w,ch,j,index,k)
        if '--flat' not in sys.argv:
            from tailor import needlework
            needlework(surface,p,f[:,:,0],w,ch,j,index,k)
            if k==C.POLO:
                from tailor import fasteners
                f=fasteners(surface,p,t,f,w,j)
        if k=='male_casualsuit02':
            upper=ch[f[:,0,0]]==1
            surface.add(p,t,f[upper],w,'jersey',ch)
            surface.add(p,t,f[~upper],w,k,ch)
        else:
            surface.add(p,t,f,w,k,ch)
        if np.any(ch[f[:,0,0]]==1):outer=(p,f[:,:,0],w)
    if (DIR/'tailor.py').is_file() and '--flat' not in sys.argv:
        from tailor import finish
        finish(surface,j,index,*outer)
    lenses=None
    if specs:
        p,t,f,w,d=C.fit(C.GLASSES,xyz)
        use=coords(p)
        eye_y=j[21,1]
        if index in (2,11):
            use[:,1]=eye_y+(use[:,1]-eye_y)*.878+.00112
            use[:,0]*=.971
        else:
            use[:,1]=eye_y+(use[:,1]-eye_y)*.826+.00334
            use[:,0]*=.943
        w[:]=0.;w[:,4]=1.
        surface.add(use,t,f,w,C.GLASSES,9)
        lenses=anatomy.optical((use,f[:,:,0]),j)
    p,t,f,w,d=sneakers
    surface.add(coords(p),t,f,w,'shoes'+shoe,4)
    hairstyle=face.features(surface,xyz,coords,index)
    anatomy.articulate(surface,xyz,coords,j)
    lower=coords(sneakers[0])
    lower=lower[(lower[:,0]>0)&(lower[:,1]<.012)]
    sole=lower[:,2]-j[13,2]
    if pack:
        import satchel
        satchel.make(surface,j,*outer,index)
    surface.rolls(j)
    mesh=surface.bake(rays)
    # Use the structural crown for stature so a looser hairstyle or a hat
    # doesn't rescale the entire rig, invalidate shoes or alter walking cadence.
    prior=coords(C.fit(hair,xyz)[0])[:,1].max()
    if lenses is not None:mesh['lenses']=lenses
    mesh.update(name=name,sex=sex,outfit=outfit,bag=pack,glasses=specs,
                handBases=bases,sole=C.sole_profile(coords(sneakers[0]),j[13]),
                height=round(float(prior),5),hairHeight=round(float(hairstyle[:,1].max()),5),
                bounds=np.array([sole.min(),sole.max()]).round(5).tolist(),joints=np.vstack((j,j[PIVOTS])).round(6).tolist())
    return mesh

def emit(rows):
    texture=lambda key:'data:image/webp;base64,'+C.embed((CACHE/(key+'.webp')).read_bytes())
    def reference(key):
        solution=CACHE/key
        if '--reference' in sys.argv or not solution.exists():
            return DIR/'contacts'/key
        return solution
    hold=reference('grips.json')
    if hold.exists():
        solutions=json.loads(hold.read_text())
        for i,row in enumerate(rows):
            if str(i) in solutions:row['grip']=solutions[str(i)]
    hold=reference('devices.json')
    if hold.exists():
        solutions=json.loads(hold.read_text())
        for i,row in enumerate(rows):
            if str(i) in solutions:row['device']=solutions[str(i)]
    hold=reference('harness.json')
    if hold.exists():
        solutions=json.loads(hold.read_text())
        for i,row in enumerate(rows):
            if str(i) in solutions:row['harness']=solutions[str(i)]
    tree={'version':3,'bones':C.BONES+AUXILIARY,'atlas':texture('atlas'),'relief':texture('relief'),'roughness':texture('roughness'),'characters':rows}
    dst=CACHE/'people-data.js'
    header='// Clothed SBU cast. Adapted from MakeHuman and contributors under CC0. See people.md.\n'
    tmp=dst.with_suffix('.part')
    tmp.write_text(header+'window.SBU_CAST='+json.dumps(tree,separators=(',',':'))+';\n',encoding='utf8')
    tmp.replace(dst)
    print('Payload',dst.stat().st_size,flush=True)

def main():
    start=perf_counter()
    only={int(a) for a in sys.argv[1:] if a.isdigit()}
    rays=0 if '--fast' in sys.argv else 12 if '--quick' in sys.argv else 48
    rows=[]
    for i in range(len(C.CAST)):
        file=CACHE/('body-%02d.json'%i)
        if (only and i not in only) or '--package' in sys.argv:
            m=json.loads(file.read_text())
        else:
            m=build(i,rays)
            file.write_text(json.dumps(m,separators=(',',':')))
            print(m['name'],m['nv'],m['nt'],m['height'],m['hairHeight'],round(perf_counter()-start,2),flush=True)
        rows.append(m)
    if '--atlas' in sys.argv or not (CACHE/'roughness.webp').exists():
        assert not only and '--package' not in sys.argv
        surfaces.atlas(CACHE)
        print('Sheets',[(k,(CACHE/(k+'.webp')).stat().st_size) for k in ('atlas','relief','roughness')],flush=True)
    emit(rows)
    print('Elapsed',round(perf_counter()-start,2),flush=True)
if __name__=='__main__':main()
