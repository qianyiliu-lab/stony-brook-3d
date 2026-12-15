"""Non-destructive Cycles close-up layer for the animated campus cast.

Call activate(scene, root) after cast.motion.activate(). The optional ids are
zero-based roster indices. Existing meshes, skeletons, animation data and the
shared Web assets are never resampled. Curves and accessory meshes reside in a
dedicated collection. The result is native, editable Blender data.
"""
from __future__ import annotations
import json
from pathlib import Path
import math,re,time
import bpy
import numpy as np
from mathutils import Matrix,Vector

LAYER='Campus | Portrait detail'
PRIMARY=(16,17,32,33,34,40,41,67,68,69,70,77,78,81,82,83,*range(115,125),125,126,128,
         134,135,136,137,138,139,140,143,146,147,151,155,156,157,158,159,164,165,166)
# Approximate colour absorbance for the short, tied and shoulder-length cuts.
# Colour and roughness vary from strand to strand in the Cycles hair closure.
MELANIN=(.764,.372,.831,.758,.352,.862,.721,.588,.799,.419,.403,.787,.237)
REDNESS=(.157,.421,.249,.156,.342,.214,.167,.39,.329,.376,.371,.21,.114)
MALE={1,3,5,7,9,11,12}
CROP={1,3,7,9,11,12}
COILS={2,5}
BOB={4,6,8,10}
EPS=1.e-11

def unit(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),EPS)

def smooth(x):
    x=np.clip(x,0.,1.)
    return x*x*(3-2*x)

def v32(a):
    return np.ascontiguousarray(a,dtype=np.float32).ravel()

def _segments(tpl):
    """Recover individual combed ribbon strips from the packed rest mesh.
    Source point numbering is contiguous per lock. A cut between components
    is a point beyond which no open triangle extends. This works for UV seams
    and does not require BMesh or a geometry library.
    """
    tri=tpl['tri']
    keep=np.isin(tpl['tint'][tri[:,0]],[3,11,12,13])
    f=tri[keep].astype(np.int32)
    n=len(tpl['points'])
    extent=np.zeros(n,np.int32)
    np.maximum.at(extent,f.min(1),f.max(1))
    ends=np.r_[0,np.flatnonzero(np.maximum.accumulate(extent)<=np.arange(n))+1]
    a=ends[:-1];size=np.diff(ends);zone=tpl['tint'][a]
    result={}
    for length in np.unique(size[size>1]):
        valid=size==length
        for key in np.unique(zone[valid]):
            start=a[valid&(zone==key)]
            result[int(key),int(length)]=start[:,None]+np.arange(length)
    return result

def _curve_data(title,locks,mat):
    """Batched native Blender Hair Curves with tapered point radii in metres."""
    lengths=np.concatenate([np.full(len(a),a.shape[1],np.int32) for a,r in locks])
    points=np.concatenate([a.reshape(-1,3) for a,r in locks])
    width=np.concatenate([r.ravel() for a,r in locks])
    assert np.isfinite(points).all() and len(points)==len(width)
    assert width.min()>0 and width.max()<.0005
    data=bpy.data.hair_curves.new(title)
    data.add_curves(lengths.tolist())
    data.attributes['position'].data.foreach_set('vector',v32(points))
    data.attributes.new(name='radius',type='FLOAT',domain='POINT').data.foreach_set('value',v32(width))
    data.set_types(type='CATMULL_ROM')
    data.materials.append(mat)
    data.update_tag()
    return data

def _material(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree
    return m,nt,nt.nodes.get('Material Output'),nt.nodes.get('Principled BSDF')

def _hair(k,name,part):
    m,nt,out,p=_material(name)
    nt.nodes.remove(p)
    shader=nt.nodes.new('ShaderNodeBsdfHairPrincipled')
    shader.model='CHIANG';shader.parametrization='MELANIN'
    shader.location=(-365,0)
    shader.label='Pigment and cuticle'
    def setval(slot,value):
        shader.inputs[slot].default_value=value
    setval('Melanin',MELANIN[k] if part=='hair' else min(.932,.223+.831*MELANIN[k]))
    setval('Melanin Redness',REDNESS[k] if part=='hair' else .257)
    setval('Roughness',.385 if part=='hair' else .487)
    setval('Radial Roughness',.417)
    setval('Random Color',.248 if part=='hair' else .12)
    setval('Random Roughness',.173)
    setval('IOR',1.52)
    setval('Coat',.033)
    if part=='hair':
        # Slightly lighter tips and a rougher cuticle at exposed ends.
        info=nt.nodes.new('ShaderNodeHairInfo');info.location=(-851,197)
        root=nt.nodes.new('ShaderNodeMath');root.location=(-610,257)
        root.operation='MULTIPLY_ADD';root.label='Root to tip';root.use_clamp=True
        root.inputs[1].default_value=-.189*MELANIN[k]
        root.inputs[2].default_value=1.149*MELANIN[k]
        nt.links.new(info.outputs['Intercept'],root.inputs[0]);nt.links.new(root.outputs[0],shader.inputs['Melanin'])
        rough=nt.nodes.new('ShaderNodeMath');rough.location=(-610,15)
        rough.operation='MULTIPLY_ADD';rough.label='Cuticle variation'
        rough.inputs[1].default_value=.107;rough.inputs[2].default_value=.352
        nt.links.new(info.outputs['Intercept'],rough.inputs[0]);nt.links.new(rough.outputs[0],shader.inputs['Roughness'])
    if part=='vellus':
        setval('Melanin',.112+.196*MELANIN[k]);setval('Melanin Redness',.289)
        setval('Roughness',.576);setval('Random Color',.325)
    nt.links.new(shader.outputs[0],out.inputs['Surface'])
    m.diffuse_color=(.158,.085,.047,1) if MELANIN[k]<.48 else (.052,.031,.02,1)
    return m

def _link(data,collection,rig,label,bone='head'):
    """Bone parenting uses the rest tail, so animated transforms equal the
    rigid one-bone skin matrix for any current frame. No live callback.
    """
    name=f"{rig['campus_actor']:03} | {label}"
    obj=bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    obj.parent=rig
    if bone:
        obj.parent_type='BONE';obj.parent_bone=bone
        b=rig.data.bones[bone]
        obj.matrix_parent_inverse=(b.matrix_local@Matrix.Translation((0,b.length,0))).inverted()
    obj.matrix_basis=Matrix.Identity(4)
    obj['portrait_actor']=rig['campus_actor']
    obj['portrait_region']=label
    if rig.get('interior'):obj['interior']=rig['interior']
    return obj

def _radius(rng,count,steps,mm,tip=.08):
    profile=np.linspace(0,1,steps)[None,:]
    return rng.uniform(.729,1.188,(count,1))*(.001*mm)*(1-(1-tip)*profile**2.94)

def _locks(tpl,parts,k,rng,density):
    """Grow families of true fibres following the actor's sculpted locks.
    Root hair follows the shorter fringe. Coils use the tangential offset of
    the tight-curl guides. Length, lift and width are decorrelated in each lock.
    """
    xyz=tpl['points']
    pivot=tpl['rest'][21:23].mean(0)+[0,.075,.014]
    result=[]
    for (zone,size),indices in sorted(parts.items()):
        if zone!=13 or size>24 or size<8 or size%2:continue
        n=size//2
        bounds=xyz[indices].reshape(len(indices),n,2,3)
        middle=bounds.mean(2)
        half=bounds[:,:,1]-middle
        wide=np.linalg.norm(half,axis=-1).max(1)
        radial=unit(middle-pivot)
        tangent=unit(np.gradient(middle,axis=1))
        axis=unit(np.cross(half,tangent))
        axis=np.where(np.sum(axis*radial,axis=2,keepdims=True)<0,-axis,axis)
        outward=unit(axis*.573+radial*.427)
        sideways=unit(np.cross(tangent,outward))
        roots=size==8 or (k in BOB and size==12)
        curl=k in COILS and size==16
        full=wide>.001
        copies=np.where(full,np.clip(wide*11100,26,82),21 if curl else 4.8 if roots else 3.6)
        copies=np.maximum(1,np.rint(copies*density)).astype(int)
        choice=np.repeat(np.arange(len(middle)),copies)
        count=len(choice)
        t=np.linspace(0,1,n)[None,:]
        arch=np.sin(np.pi*t)
        offset=rng.uniform(-1.052,1.052,(count,1))
        phase=rng.uniform(0.,2*np.pi,(count,1))
        wobble=np.sin(t*rng.uniform(3.,9.,(count,1))+phase)
        across=half[choice]*(offset+.116*wobble)[:,:,None]
        fuzz=rng.uniform(-.00071,.00071,(count,1))*(.376+.624*t)
        side=(.000277 if roots else .00071 if curl else .000486 if k in CROP else .001027)*wobble
        count_fly=(rng.random((count,1))<(.091 if curl else .048))
        spacing=side*arch+fuzz+count_fly*t*side*2.67
        height=rng.normal(.00067,.000586,(count,1)) if not roots else rng.normal(.00018,.000272,(count,1))
        if curl:height+=.00043
        height=height+count_fly*rng.uniform(.00091,.00344,(count,1))
        vertical=height*(.214+.786*arch)-(.000362 if roots else .00111)*(1-t)**4
        if curl:vertical+=.000964*np.sin(7.1*t+phase)
        tip=(.00069 if roots else .00131 if curl else .0019 if k in CROP else .00246)
        length=tip*(rng.normal(-.11,.861,(count,1))*t**2+.664*count_fly*t)
        centres=(middle[choice]+across+sideways[choice]*spacing[:,:,None]+
                 outward[choice]*vertical[:,:,None]+tangent[choice]*length[:,:,None])
        if not roots:
            # Separate tips late in the strand to break up pointed card corners.
            centres+=sideways[choice]*(tip*.548*offset*t**3)[:,:,None]
        r=_radius(rng,count,n,.038 if roots else .047 if curl else .044)
        result.append((centres,r))
    return result

def _grid_at(p,u,v,wrap=False):
    """Sample a variable length anatomical surface from two hair chart axes."""
    x=(u%1 if wrap else np.clip(u,0,1))*(p.shape[1]-1)
    y=np.clip(v,0,1)*(len(p)-1)
    x0=np.minimum(x.astype(np.int32),p.shape[1]-2)
    y0=np.minimum(y.astype(np.int32),len(p)-2)
    dx=(x-x0)[:,:,None];dy=(y-y0)[:,:,None]
    a=p[y0,x0]*(1-dx)+p[y0,x0+1]*dx
    b=p[y0+1,x0]*(1-dx)+p[y0+1,x0+1]*dx
    return a*(1-dy)+b*dy

def _hairline(tpl,cap,bob,k,rng,density):
    """Plant a loose second edge along the forehead. Locate a nearby skin
    triangle for each root so short wisps do not hang above the brow.
    """
    points=tpl['points'];faces=tpl['tri'];b,w=tpl['weights']
    eyes=tpl['rest'][21:23].mean(0)
    limit=(tpl['tint']==0)&(b[:,0]==4)&(w[:,0]>.96*255)
    limit&=(points[:,2]>eyes[2]-.005)&(points[:,1]<eyes[1]+.078)
    skin=faces[limit[faces].all(1)]
    n=max(8,round((667 if bob else 798)*density))
    steps=7;t=np.linspace(0,1,steps)[None]
    curve=np.sin(t*np.pi)
    phase=rng.uniform(-np.pi,np.pi,(n,1))
    pivot=eyes+[0,.075,.014]
    if bob:
        sign=1 if cap[0,0,1]<cap[0,-1,1] else -1
        a=rng.uniform(.008,.474,(n,1))
        drift=rng.uniform(.026,.146,(n,1))
        v=a+drift*t
        u=(0 if sign>0 else 1)+sign*t*rng.uniform(.012,.053,(n,1))
        u+=.00286*curve*np.sin(phase+2.8*t)
    else:
        a=rng.uniform(.238,.762,(n,1))
        sign=-1 if k in (1,3,11,12) else 1
        turn=.018*np.tanh((a-.5)*7.)-sign*.008
        u=a+turn*t+rng.normal(0,.011,(n,1))*t
        u+=.00163*curve*np.sin(phase+4.4*t)
        v=t*rng.uniform(.051,.164,(n,1))
    p=_grid_at(cap,u,v,not bob)
    direction=unit(p-pivot)
    lift=unit(np.cross(direction[:,0],(1.,0.,0.)))
    lift=np.where(lift[:,2:3]<0,-lift,lift)
    spread=np.where(rng.random((n,1))<.144,rng.uniform(.0041,.0074,(n,1)),rng.uniform(.00047,.00399,(n,1)))
    ahead=p[:,0]-spread*lift
    # Nearest-surface projection in small batches controls setup memory.
    q=np.concatenate([_skin_anchor(tpl,ahead[i:i+90],skin)[0] for i in range(0,n,90)])
    d=np.linalg.norm(q-p[:,0],axis=1)
    good=(d<.01271)&(q[:,2]>eyes[2]-.001)
    bridge=p[:,0]-q
    p-=bridge[:,None]*(1.-smooth(t/.724))[:,:,None]
    h=(rng.uniform(.000521,.00232,(n,1))*curve-.000197*(1-t)**2+.000161*t)
    h+=.000336*curve*np.cos(phase+4.9*t)
    p+=direction*h[:,:,None]
    # A few shorter loops sweep back over the boundary rather than following
    # the comb perfectly. These are especially visible around the side part.
    free=(rng.random((n,1))<.227)
    split=rng.uniform(-.00146,.00127,(n,1))*t*t+.00083*curve*np.sin(phase+4.*t)
    p[:,:,0]+=split+free*.00169*np.cos(phase+4.41*t)*curve
    p[:,:,1]-=free*curve*(.00077+.00072*np.sin(phase+3.71*t))
    p[:,:,2]-=free*rng.uniform(.00083,.00461,(n,1))*t**1.79
    return p[good],_radius(rng,int(good.sum()),steps,.0316,.112)

def _crown(tpl,parts,k,rng,density):
    """Cover partings and the boundary of each interpolated hairstyle.
    Shape follows the measured profile, with independent clump and strand noise.
    """
    result=[]
    xyz=tpl['points']
    pivot=tpl['rest'][21:23].mean(0)+[0,.075,.014]
    slabs=[]
    if k in BOB:
        n=41 if k==10 else 34
        slabs=xyz[parts[13,n*42]].reshape(-1,n,42,3)
    elif k in CROP or k in COILS:
        n=87 if k in COILS else 89
        slabs=xyz[parts[3 if k in COILS else 13,n*23]].reshape(-1,23,n,3)
    for j,cap in enumerate(slabs):
        bob=k in BOB
        if k!=5:
            fringe=_hairline(tpl,cap,bob,k,rng,density)
            if len(fringe[0]):result.append(fringe)
        amount=4741 if bob else 8361 if k in CROP else 5663
        count=max(4,round(amount*density))
        steps=11 if bob else 9
        t=np.linspace(0,1,steps)[None,:]
        s=np.sin(np.pi*t)
        phase=rng.uniform(0,2*math.pi,(count,1))
        axis=(np.arange(count)+rng.random(count))[:,None]/count
        free=rng.random((count,1))<.061
        # Several adjacent strands share the same macro parting but not all
        # their radially projecting tips, especially in the narrow temple zone.
        jitter=rng.normal(0,1,(count,1))
        amplitude=rng.uniform(.000812,.00306,(count,1))
        amplitude+=rng.uniform(.000914,.00422,(count,1))*free
        if bob:
            # Column order is reversed for the right-hand wedge.
            sign=1 if cap[0,0,1]<cap[0,-1,1] else -1
            face=axis if sign>0 else 1-axis
            turn=np.sin(22.96*axis+1.136*j)
            u=axis+sign*t*(.042+.032*turn+.013*jitter)
            u+=s*(.017*np.sin(t*5.+5*face)+.0044*np.sin(phase+7*t))
            stop=rng.uniform(.337,.689,(count,1))
            near=(axis<.237) if sign>0 else (axis>.763)
            front=(rng.random((count,1))<.31)&near
            stop=np.where(front,rng.uniform(.519,1.012,(count,1)),stop)
            # The root row meets the part on the opposite side. Begin under
            # that fold and lift gradually, leaving a narrow natural seam.
            base=rng.uniform(-.006,.051,(count,1))
            v=base*(1-t)+t*stop
            p=_grid_at(cap,u,v)
            amp=s**.717*amplitude
            behind=-(.00094+np.abs(jitter)*.00036)*(1.-t)**6-.000672*t**8
            dh=amp+behind+.00033*np.sin(phase+8.17*t)
            nrm=unit(p-pivot)
            nrm[:,:,2]*=1-smooth((v-.42)*5.18)*.881
            p+=unit(nrm)*dh[:,:,None]
            p[:,:,0]+=sign*free*.00059*s*jitter
            p[:,:,2]+=.00196*s*free
        else:
            front=np.exp(-((axis-.5)/.176)**2)
            sign=-1 if k in (1,3,11,12) else 1
            sweep=.176*np.sin(2*math.pi*axis+.24)+sign*.095*front
            twist=(.011*jitter+.013*np.sin(13*axis))*s
            if k in COILS:sweep=-.097*np.sin(2*np.pi*axis+.63)
            top=rng.uniform(.709,.996,(count,1))
            bottom=rng.uniform(.324,.796,(count,1))
            lower=rng.random((count,1))<.44
            top=np.where(lower,rng.uniform(.269,.616,(count,1)),top)
            bottom=np.where(lower,rng.uniform(-.013,.136,(count,1)),bottom)
            v=top*(1.-t)+bottom*t
            u=axis+(t-.34)*(sweep+.014*jitter)+twist
            u+=.0028*np.cos(phase+t*8.41)*s
            p=_grid_at(cap,u,v,True)
            r=unit(p-pivot)
            # A raised side part sweeps over the flattened crown. It leaves
            # a fine parting instead of a fan ending in a single polar point.
            h=amplitude*s**.818-.00085*(1.-t)**5+.00019*t
            h+=.000511*np.sin(phase+7.42*t)
            h+=smooth((v-.46)*3.56)*(.00184+.00099*np.sin(34.*u))
            p+=r*h[:,:,None]
            p[:,:,0]+=sign*.00639*smooth((v-.761)*4.3)*s
            p[:,:,1]+=.00188*s*np.sin(13*axis+.91)
        result.append((p,_radius(rng,count,steps,.0433)))
        if bob:
            # Root tufts break up the ridge where the two swept sections meet.
            # Grid columns on the opposite side have the reverse orientation.
            count=max(4,round(density*2716))
            t=np.linspace(0,1,7)[None];peak=np.sin(np.pi*t)
            side=1 if cap[0,0,1]<cap[0,-1,1] else -1
            u=rng.uniform(.018,.991,(count,1))
            v=rng.uniform(.122,.361,(count,1))*t
            drift=rng.normal(.019,.018,(count,1))*side
            u=u+t*drift+.0061*peak*np.cos(19*u+3*t)
            root=_grid_at(slabs[1-j],1-u,np.full_like(v,.037))
            p=_grid_at(cap,u,v)
            r=unit(p-pivot)
            b=smooth(t/.527)[:,:,None]
            p=root*(1.-b)+p*b
            p+=r*(rng.uniform(.00219,.00699,(count,1))*np.sin(np.pi*t**.694)
                  +.00042*np.cos(12*t+u*61.)-.0013*(1.-t)**3-.0007*t**4)[:,:,None]
            result.append((p,_radius(rng,count,7,.0432)))
            # Longer, offset locks soften highlights along the temple and
            # keep the ends divided into strands after the part has turned.
            count=max(4,round(3863*density))
            groups=max(16,round(count/32))
            seed=rng.uniform(.003,.994,(groups,1))
            keys=np.arange(count)%groups
            # Allocate extra guides to the observed foremost sections where
            # the shiny ribbon base is exposed to the hair rim light.
            narrow=rng.random((groups,1))<.386
            seed=np.where(narrow,seed*.315,seed)
            if side<0:seed=1.-seed
            t=np.linspace(0,1,13)[None];lift=np.sin(np.pi*t)
            base=seed[keys]+rng.normal(0,.00427,(count,1))
            phase=rng.uniform(-.91,.91,(count,1))+rng.uniform(0,6.283,(groups,1))[keys]
            turn=rng.uniform(.006,.073,(groups,1))[keys]+rng.normal(0,.012,(count,1))
            start=rng.uniform(.056,.334,(count,1))
            stop=np.clip(rng.uniform(.744,1.096,(groups,1))[keys]+rng.normal(0,.042,(count,1)),.682,1.)
            u=base+side*(turn*t+.0101*lift*np.sin(phase+7.71*t))
            u-=side*.0061*t*t*np.cos(phase*1.54+6.1*t)
            v=start*(1.-t)+t*stop
            p=_grid_at(cap,u,v)
            radial=p-pivot
            radial[:,:,2]*=1.-.952*smooth((v-.372)*4.1)
            r=unit(radial)
            stray=(rng.random((count,1))<.042)
            h=rng.uniform(.00114,.00391,(count,1))*lift**.714
            h+=.00079*np.sin(phase+10.31*t)+.00051*np.cos(9.99*t+u*79.)-.000972*(1.-t)**4
            h+=stray*lift*rng.uniform(.00171,.00529,(count,1))
            p+=r*h[:,:,None]
            p[:,:,2]-=rng.uniform(-.0036,.0081,(count,1))*t**4
            result.append((p,_radius(rng,count,13,.0422)))
        if k in CROP:
            # Comb over the pole instead of converging all strands on the
            # mathematically singular top point of the scalp chart.
            count=max(4,round(2463*density))
            crest=cap[-1].mean(0)
            d=cap[-10:].reshape(-1,3)-crest
            def terms(x,y):
                return np.stack([np.ones_like(x),x,y,x*x,x*y,y*y],axis=-1)
            fit=np.linalg.lstsq(terms(d[:,0],d[:,1]),d[:,2],rcond=None)[0]
            t=np.linspace(0,1,8)[None];rise=np.sin(np.pi*t)
            top=rng.normal(0,.0192,(count,1)).clip(-.037,.037)
            phase=rng.uniform(0,2*np.pi,(count,1))
            x=sign*(t-rng.uniform(.32,.614,(count,1)))*rng.uniform(.029,.075,(count,1))
            y=top+(.0039+.0065*np.sin(top*146))*rise-.011*t
            twist=sign*(.474+.349*rise)+.328*np.sin(103.*top+1.05)
            twist+=rng.normal(0,.235,(count,1))+.086*np.sin(7.6*t+phase)
            X=x*np.cos(twist)-y*np.sin(twist)
            Y=x*np.sin(twist)+y*np.cos(twist)
            Z=terms(X,Y)@fit
            Z+=rng.uniform(.00318,.00714,(count,1))*rise**.753-.00184
            Z+=.000727*np.sin(8.*t+phase)
            crown=crest+np.stack([X,Y,Z],axis=2)
            result.append((crown,_radius(rng,count,8,.0437)))
        if not bob:
            # Hairline, temples and nape. Before the crest forms, individual
            # wisps start just outside the otherwise conspicuous cap edge.
            count=max(4,round(2781*density))
            t=np.linspace(0.,1.,6)[None];peak=np.sin(np.pi*t)
            angle=rng.uniform(-2.682,2.682,(count,1))
            start=.5+angle/(2*math.pi)
            sector=np.tanh(2.45*angle)
            fringe=np.exp(-(angle/.927)**2)
            delta=(sign*fringe*.018-.017*sector+rng.normal(0,.0073,(count,1)))
            phase=rng.uniform(0,2*np.pi,(count,1))
            u=start+delta*t+.000827*np.sin(phase+2.71*t)*peak
            top=rng.uniform(.066,.219,(count,1))
            v=top*t
            p=_grid_at(cap,u,v,True)
            # Extrapolate along the slope, projecting the tips back toward
            # skin for a softly irregular edge instead of a detached curtain.
            rise=_grid_at(cap,u,np.full_like(v,.0741),True)-_grid_at(cap,u,np.zeros_like(v),True)
            radial=unit(p-pivot)
            tang=unit(rise-radial*np.sum(rise*radial,axis=2,keepdims=True))
            length=rng.uniform(.00071,.00571,(count,1))*(1-t)**2
            p-=tang*length[:,:,None]
            out=.001541*(1.-t)**2+rng.uniform(.00084,.00303,(count,1))*peak-.00033*t
            p+=radial*out[:,:,None]
            result.append((p,_radius(rng,count,6,.0346)))
    if k==2:
        # Small loops along the swept bun break up its polygonal outline.
        cap=xyz[parts[3,1320][0]].reshape(24,55,3)
        centre=cap.mean((0,1));count=max(4,round(4257*density));steps=11
        axis=rng.uniform(0,1,(count,1));altitude=rng.uniform(.038,.964,(count,1))
        t=np.linspace(0,1,steps)[None];curve=np.sin(np.pi*t)
        phase=rng.uniform(0,2*np.pi,(count,1))+t*rng.uniform(5.71,11.19,(count,1))
        u=axis+.0148*np.sin(phase)+.029*t
        v=altitude+.0171*np.cos(phase)-.066*t
        p=_grid_at(cap,u,v,True)
        h=-.001134+curve*rng.uniform(.0037,.00845,(count,1))
        h+=.00168*np.sin(phase)+rng.normal(0,.00092,(count,1))
        p+=unit(p-centre)*h[:,:,None]
        result.append((p,_radius(rng,count,steps,.043)))
    return result

def _parting_locks(tpl,cap,k,rng,density):
    """Sparse flyaways below the edge of a combed part. Several near-parallel
    fibres share the first few millimetres, then their ends curl independently.
    """
    bob=k in BOB
    count=32 if bob else 41
    step=9
    t=np.linspace(0.,1.,step)[None]
    arch=np.sin(np.pi*t)
    phase=rng.uniform(-math.pi,math.pi,(count,1))
    pivot=tpl['rest'][21:23].mean(0)+[0,.075,.014]
    if bob:
        sign=1 if cap[0,0,1]<cap[0,-1,1] else -1
        start=rng.uniform(.017,.382,(count,1))
        length=rng.uniform(.083,.199,(count,1))
        u=(0. if sign>0 else 1.)+sign*.032*(1.-t)**2
        u=np.repeat(u,count,axis=0)
        v=start+t*length
        p=_grid_at(cap,u,v)
        # A few longer wisps turn beneath the edge above the temple.
        drop=rng.uniform(.00262,.00631,(count,1))
        drop*=np.where(rng.random((count,1))<.165,1.534,1.)
        p[:,:,2]-=drop*arch**.861+.00066*t
        p[:,:,1]-=rng.uniform(.00093,.00374,(count,1))*arch
        p[:,:,0]+=sign*.00146*arch*np.cos(5.17*t+phase)
    else:
        sign=-1 if k in (1,3,11,12) else 1
        base=rng.uniform(.314,.692,(count,1))
        choice=rng.uniform(.018,.049,(count,1))*(sign+.377*np.sign(.5-base))
        u=base+choice*t+.00371*arch*np.sin(phase+5.12*t)
        v=.078*(1.-t)**2+.0043*t
        p=_grid_at(cap,u,np.repeat(v,count,axis=0),True)
        p[:,:,2]-=rng.uniform(.00222,.00683,(count,1))*arch**.897+.00064*t
        p[:,:,1]-=.001337*arch
    out=unit(p-pivot)
    depth=rng.uniform(.000351,.00187,(count,1))*arch-.00116*(1.-t)**5
    p+=out*depth[:,:,None]
    tangent=unit(np.gradient(p,axis=1))
    across=unit(np.cross(tangent,out))
    group=np.repeat(np.arange(count),np.maximum(1,np.rint(rng.uniform(7.,16.,count)*density)).astype(int))
    n=len(group)
    curl=rng.uniform(0,2*math.pi,(n,1))+t*rng.uniform(3.1,8.51,(n,1))
    loose=rng.uniform(.00016,.00078,(n,1))*(.477+.67*t)
    co=p[group]+across[group]*(loose*np.sin(curl))[:,:,None]
    co+=out[group]*(loose*.383*np.cos(curl))[:,:,None]
    co+=tangent[group]*(rng.normal(0,.00117,(n,1))*t**2)[:,:,None]
    co[:,:,2]+=rng.normal(0,.00061,(n,1))*t
    return co,_radius(rng,n,step,.0349,.092)

def _tufts(tpl,parts,k,rng,density):
    """A light, irregular layer of lifted clumps and split ends. Each clump
    shares a guide, then its peripheral hairs lift and shorten independently.
    This preserves streaks of light and shadow at film sampling distances.
    """
    result=[]
    pivot=tpl['rest'][21:23].mean(0)+[0,.075,.014]
    bob=k in BOB
    short=k in CROP
    curl=k in COILS
    if k==0:return _textured_cut(tpl,parts,k,rng,density)
    xyz=tpl['points']
    if bob:
        n=41 if k==10 else 34
        slabs=xyz[parts[13,n*42]].reshape(-1,n,42,3)
    elif short or curl:
        n=87 if curl else 89
        slabs=xyz[parts[3 if curl else 13,n*23]].reshape(-1,23,n,3)
    else:return []
    for cap in slabs:
        groups=112 if bob else 198 if short else 166
        steps=12 if bob else 9 if short else 10
        t=np.linspace(0.,1.,steps)[None]
        arch=np.sin(np.pi*t)
        phase=rng.uniform(0.,2.*math.pi,(groups,1))
        pick=(np.arange(groups)+rng.random(groups))[:,None]/groups
        if bob:
            sign=1 if cap[0,0,1]<cap[0,-1,1] else -1
            # Front fringe, full temple locks and the long lower ends.
            region=np.arange(groups)[:,None]%7
            fringe=region<=1
            hem=region>=5
            axis=np.where(fringe,pick*.291,pick)
            axis=np.where(hem,.039+.894*axis,axis)
            axis=axis if sign>0 else 1.-axis
            start=rng.uniform(.004,.163,(groups,1))
            start=np.where(hem,rng.uniform(.235,.594,(groups,1)),start)
            stop=np.where(hem,rng.uniform(.956,1.042,(groups,1)),rng.uniform(.511,.969,(groups,1)))
            end=np.where(fringe,rng.uniform(.311,.693,(groups,1)),stop)
            move=sign*rng.uniform(.017,.131,(groups,1))
            u=axis+move*t+.017*arch*np.sin(phase+6.3*t)
            u+=.0094*arch*np.sin(t*10.31+axis*51.)
            v=start+(end-start)*t
            p=_grid_at(cap,u,v)
            direct=p-pivot;direct[:,:,2]*=1.-.953*smooth((v-.291)*4.61)
            direct=unit(direct)
            height=rng.uniform(.00381,.00941,(groups,1))*(1.+.177*fringe)
            lift=height*np.sin(np.pi*t**.806)**.816-.00183*(1.-t)**5
            lift+=.000921*np.sin(t*8.77+phase)+.00138*t
            p+=direct*lift[:,:,None]
            p[:,:,2]-=t**4*np.where(hem,rng.uniform(-.0031,.01289,(groups,1)),0.)
            p[:,:,1]-=np.where(fringe,.00274*arch,0.)
            p[:,:,0]+=sign*.00149*np.sin(7.3*t+phase)*arch
        else:
            sign=-1 if k in (1,3,11,12) else 1
            centre=.5+sign*.023
            sector=np.arange(groups)[:,None]%5
            fringe=sector<=1
            high=sector==2
            axis=np.where(fringe,.328+.344*pick,pick)
            axis=np.where(high,.164+.672*pick,axis)
            start=np.where(high,rng.uniform(.804,.978,(groups,1)),rng.uniform(.251,.826,(groups,1)))
            stop=np.maximum(.004,start-rng.uniform(.244,.599,(groups,1)))
            stop=np.where(fringe,rng.uniform(.01,.147,(groups,1)),stop)
            v=start*(1.-t)+stop*t
            flow=sign*(.088+.064*np.sin(4.3*axis-.871)) if short else -.043
            side=np.tanh((axis-centre)*6.2)
            u=axis+(flow+.051*side)*(t-.591)
            u+=.0157*arch*np.sin(t*4.47+phase)
            p=_grid_at(cap,u,v,True)
            direct=unit(p-pivot)
            lift=rng.uniform(.0047,.01036,(groups,1))*arch**.74
            lift*=.874 if k in (3,11,12) else 1.094 if k==9 else 1.
            lift+=.00237*t-.00168*(1.-t)**3+.000854*np.sin(t*7.97+phase)
            p+=direct*lift[:,:,None]
            p[:,:,0]+=sign*.00468*arch*(.21+.79*fringe)
            p[:,:,1]-=.00319*fringe*t*(1.-.476*t)
            if curl:
                side=unit(np.cross(direct,np.array([0.,0.,1.])))
                phi=phase+rng.uniform(5.9,11.1,(groups,1))*t
                p+=side*(.00242*np.sin(phi))[:,:,None]
                p+=direct*(.00139*np.cos(phi))[:,:,None]
        tangent=unit(np.gradient(p,axis=1))
        lateral=unit(np.cross(tangent,direct))
        outward=unit(np.cross(lateral,tangent))
        counts=np.rint(rng.uniform(17.,38.,groups)*density).astype(int).clip(1)
        index=np.repeat(np.arange(groups),counts)
        count=len(index)
        tuff=rng.uniform(.000612,.00262,(groups,1))[index]
        variance=rng.normal(0.,1.,(count,1))
        angle=rng.uniform(-math.pi,math.pi,(count,1))
        flow=rng.uniform(3.81,8.36,(count,1))*t+angle
        tip=np.clip(.753+variance*.146,.332,1.128)
        wild=(rng.random((count,1))<.044)
        thick=tuff*(.551+.541*arch)
        h=thick*(.417*np.cos(flow)+.188*variance)
        h+=.000581*np.sin(flow*1.43)+wild*arch*rng.uniform(.00133,.00661,(count,1))
        w=thick*(.637*np.sin(flow)+.494*variance)
        w+=.00055*np.sin(flow*1.52)+wild*arch*rng.uniform(-.0043,.0043,(count,1))
        along=(.0141 if bob else .0068)*(tip-.813)*t**2
        co=p[index]+outward[index]*h[:,:,None]+lateral[index]*w[:,:,None]+tangent[index]*along[:,:,None]
        result.append((co,_radius(rng,count,steps,.0387 if bob else .0396,.067)))
        if not curl:result.append(_parting_locks(tpl,cap,k,rng,density))
    return result

def _textured_cut(tpl,parts,k,rng,density):
    """Comb the pulled-back upper layers on the ponytail profile. The long,
    neck-weighted tail retains its original two-bone deformation.
    """
    f=tpl['tri'];p=tpl['points'];eyes=tpl['rest'][21:23].mean(0)
    mask=((tpl['tint']==3)&(tpl['weights'][0,:,0]==4)&(p[:,1]<eyes[1]+.176)
          &(p[:,2]>eyes[2]-.045))
    f=f[mask[f].all(1)]
    triangle=p[f]
    area=np.linalg.norm(np.cross(triangle[:,1]-triangle[:,0],triangle[:,2]-triangle[:,0]),axis=1)
    n=max(1,round(10014*density))
    idx=rng.choice(len(f),n,p=area/area.sum())
    w=rng.exponential(1.,(n,3,1));w/=w.sum(1,keepdims=True)
    centre=(triangle[idx]*w).sum(1)
    radial=unit(centre-(eyes+[0.,.072,.017]))
    tangent=unit(eyes+[0.,.168,.045]-centre)
    across=unit(np.cross(tangent,radial))
    tangent=unit(np.cross(radial,across))
    t=np.linspace(0.,1.,8)[None]
    arch=np.sin(np.pi*t)
    length=rng.uniform(.0156,.0493,(n,1))
    along=t*length
    phase=rng.uniform(-np.pi,np.pi,(n,1))
    side=(rng.normal(0,.000843,(n,1))*t+.00094*arch*np.cos(3.74*t+phase))
    height=-.00127+arch*rng.uniform(.00235,.00638,(n,1))-along**2/.197
    height+=.000483*np.sin(5.9*t+phase)
    co=(centre[:,None]+along[:,:,None]*tangent[:,None]+side[:,:,None]*across[:,None]+
        height[:,:,None]*radial[:,None])
    return [(co,_radius(rng,n,8,.0417,.097))]

def _brows(tpl,parts,k,rng,density):
    raw=tpl['points'][parts[11,6]].reshape(-1,3,2,3).mean(2)
    t=np.linspace(0,1,5)[None,:,None]
    choice=np.repeat(np.arange(len(raw)),max(1,round(3.73*density)))
    count=len(choice)
    guide=raw[choice]
    # Elevate the middle control to pass through each measured arc.
    p0=guide[:,:1]
    p2=guide[:,2:]
    p1=2*guide[:,1:2]-.5*(p0+p2)
    centre=p0*(1-t)**2+2*t*(1-t)*p1+p2*t*t
    centre+=rng.normal(0,[.000457,.000103,.000346],(count,1,3))
    centre+=rng.normal(0,[.000719,.000184,.000416],(count,1,3))*t**2
    centre[:,:,1]-=.000324*np.sin(t[:,:,0]*np.pi)+.000074
    return [(centre,_radius(rng,count,5,.038 if k in MALE else .034))]

def _mesh(title,positions,triangles,mat):
    vertices=np.asarray(positions,np.float32).reshape(-1,3)
    faces=np.ascontiguousarray(triangles,np.int32).reshape(-1,3)
    if not len(faces) or not np.isfinite(vertices).all():raise ValueError('Degenerate '+title)
    d=bpy.data.meshes.new(title)
    d.vertices.add(len(vertices));d.vertices.foreach_set('co',vertices.ravel())
    d.loops.add(faces.size);d.loops.foreach_set('vertex_index',faces.ravel())
    d.polygons.add(len(faces))
    d.polygons.foreach_set('loop_start',np.arange(0,faces.size,3,dtype=np.int32))
    d.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
    d.update();d.materials.append(mat)
    return d

def _deform(obj,rig,names,weights):
    """Instance the same immutable rest patch under another campus rig."""
    groups=list(obj.vertex_groups)
    if not groups:groups=[obj.vertex_groups.new(name=n) for n in names]
    if [g.name for g in groups]!=list(names):raise ValueError('Mismatched bone order on '+obj.name)
    if obj.data.users==1:
        levels=np.rint(weights*255).astype(np.int32)
        for i in np.flatnonzero(levels.max(axis=0)):
            row=levels[:,i]
            for level in np.unique(row):
                if level:
                    ids=np.flatnonzero(row==level).tolist()
                    groups[i].add(ids,float(level)/255,'REPLACE')
    m=obj.modifiers.new('Follow existing campus bones','ARMATURE')
    m.object=rig;m.use_vertex_groups=True;m.use_bone_envelopes=False

def _dense_weights(tpl,ids):
    bones,w=tpl['weights'][:,ids]
    result=np.zeros((len(ids),len(tpl['rest'])),np.float32)
    np.add.at(result,(np.arange(len(ids))[:,None],bones),w/255.)
    return result

def _skin_anchor(tpl,points,triangles):
    """Tuck new lash roots onto nearby lid triangles and inherit their weights."""
    xyz=tpl['points']
    triangles=np.asarray(triangles,int)
    a,b,c=np.moveaxis(xyz[triangles],1,0)
    e=b-a;f=c-a
    dot=lambda a,b:np.sum(a*b,axis=-1)
    aa=dot(e,e);bb=dot(f,f);ab=dot(e,f)
    det=np.maximum(aa*bb-ab*ab,1.e-18)
    rel=points[:,None]-a[None]
    h=dot(rel,e);j=dot(rel,f)
    u=(bb*h-ab*j)/det;v=(aa*j-ab*h)/det
    basis=np.stack([1-u-v,u,v],axis=2).clip(0.,1.)
    basis/=np.maximum(EPS,basis.sum(2,keepdims=True))
    output=np.einsum('cxp,xpd->cxd',basis,xyz[triangles])
    d=output-points[:,None]
    i=np.argmin(dot(d,d),axis=1);j=np.arange(len(i))
    picked=triangles[i]
    weights=_dense_weights(tpl,picked.ravel()).reshape(len(points),3,-1)
    return output[j,i],(weights*basis[j,i,:,None]).sum(1)

# Rest-space relief for the upper fold. At maximum blink the weighted front
# and back folds otherwise overlap. Apply this to both the lid and its lashes.
_LID_RELIEF=np.array((0.,-.00113,.00042))
def _lashes(tpl,parts,k,name,relief=False):
    rng=np.random.default_rng(3300+k)
    ids=parts[12,6]
    raw=tpl['points'][ids].reshape(-1,3,2,3).mean(2)
    wt=_dense_weights(tpl,ids.ravel()).reshape(len(ids),3,2,-1).mean(2)
    upper=wt[:,:,17:19].sum((1,2))>wt[:,:,19:21].sum((1,2))
    xyz=tpl['points']
    tri=tpl['tri']
    skin=tri[(tpl['tint'][tri[:,0]]==0)&(np.abs(xyz[tri[:,0],2]-tpl['rest'][21,2])<.019)&
             (xyz[tri[:,0],1]<tpl['rest'][21,1])]
    anchors,contact=_skin_anchor(tpl,raw[:,0],skin)
    # Rigid lash shafts grow out of deforming lids. One set of measured
    # anchor weights along each shaft preserves their arc through the blink.
    choice=np.repeat(np.arange(len(ids)),np.where(upper,2,1))
    upper=upper[choice]
    positive=np.where(upper,1.,-1.)[:,None]
    root=anchors[choice]
    if relief:root=root+contact[choice,17:19].sum(1,keepdims=True)*_LID_RELIEF
    fan=np.sign(root[:,0])[:,None]
    delta=raw[choice,2]-raw[choice,0]
    length=np.linalg.norm(delta,axis=1,keepdims=True)
    left_right=delta[:,0:1]/np.maximum(length,.001)
    n=len(choice);t=np.linspace(0,1,7)[None]
    scale=np.where(upper[:,None],.00553,.00291)*(.964 if k in MALE else 1.068)
    length=(.52*scale+.48*np.minimum(length,.00876))*rng.uniform(.871,1.19,(n,1))
    side=fan*(.239+rng.uniform(-.114,.094,(n,1)))+.39*left_right
    base=length*t
    out=base*(.811-.071*t)+.00014*t-.000138
    if k in MALE:out*=.917
    arch=positive*base*(.027+.55*t)+rng.normal(0,.00044,(n,1))*t
    p=root[:,None]+np.stack((base*side,-out,arch),axis=2)
    direction=unit(np.gradient(p,axis=1))
    east=unit(np.cross(direction,[1.,0.,0.]))
    north=unit(np.cross(direction,east))
    phi=np.arange(4)*math.pi*.5
    ring=east[:,:,None]*np.cos(phi)[None,None,:,None]+north[:,:,None]*np.sin(phi)[None,None,:,None]
    radius=_radius(rng,n,7,.053)*np.where(upper,.995,.673)[:,None]
    coords=p[:,:,None]+ring*radius[:,:,None,None]
    a=np.arange(coords.size//3).reshape(n,7,4)[:,:-1]
    b=np.roll(a,-1,axis=2);a=a.ravel();b=b.ravel()
    f=np.concatenate((np.stack([a,b,b+4],axis=1),np.stack([a,b+4,a+4],axis=1)))
    mat,nt,o,node=_material('Silk brown | '+name)
    node.inputs['Base Color'].default_value=(.027,.012,.007,1.)
    node.inputs['Specular IOR Level'].default_value=.23
    node.inputs['Roughness'].default_value=.502
    data=_mesh('Lid lashes | '+name,coords,f,mat)
    return data,np.repeat(contact[choice],7*4,axis=0)

def _follicles(tpl,rng,k,count,beard):
    """Sample triangle interiors, including the changing interpolation of the
    jaw near the chin. No regular grids or projected hair stamps.
    """
    xyz=tpl['points'];tri=tpl['tri'];sw=tpl['weights']
    eye=tpl['rest'][21:23].mean(0)
    scale=.0585/np.linalg.norm(tpl['rest'][21]-tpl['rest'][22])
    mm=(xyz-eye)*scale*1000
    skin=tpl['tint']==0
    if beard:
        keep=skin&np.isin(sw[0,:,0],(4,23))&(mm[:,2]<-8)&(mm[:,1]<82)
    else:
        keep=skin&(sw[0,:,0]==4)&(sw[1,:,0]>247)&(mm[:,2]<79)&(mm[:,1]<75)
    f=tri[keep[tri].all(1)]
    a,b,c=np.moveaxis(xyz[f],1,0)
    area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
    ix=rng.choice(len(area),size=count*8,p=area/area.sum())
    faces=f[ix]
    bary=rng.random((len(ix),2))
    bary=np.where(bary.sum(1,keepdims=True)>1.,1.-bary,bary)
    bary=np.column_stack([bary,1-bary.sum(1)])
    def sample(p):return np.sum(p[faces]*bary[:,:,None],axis=1)
    x,y,z=sample(mm).T;x=np.abs(x)
    n=unit(sample(tpl['normals']))
    if beard:
        # Leave space for the nostrils, vermilion border and mouth corners.
        guard=((x/27.9)**2+((z+73.1)/13.2)**2>1.)&((x>22.)|(z<-51.6))
        jaw=smooth((x-15.)/17.)*smooth((-z-23.+.16*x)/28.)
        chin=smooth((-z-82.)/11.)*1.14
        sideburn=smooth((x-48.)/12.)*smooth((-z-2.)/24.)
        upper=smooth((-z-51.)/3.1)*smooth((62.+z)/4.)*smooth((31.-x)/5.)
        density=np.maximum.reduce([jaw,chin,sideburn,upper])
        # Sideburns feather out naturally just before the ear.
        density*=smooth((64.-y)/18.)*smooth((70.-x)/9.)
        density*=guard*(n[:,1]<.494)
        density*=.882+.118*np.sin(.235*x-.175*z+.396*y)
    else:
        ocular=((x-31.)/26.7)**2+((z+1.5)/20.)**2
        lunar=(x/34.)**2+((z+64.)/22.)**2
        density=(.34+.66*smooth(x/49.))*smooth((68.-y)/21.)*smooth((65.-z)/12.)
        density*=smooth((z+72.)/10.)*(ocular>1.)*(lunar>1.)
        density*=((x>16.)|(z>5.))&(n[:,1]<.518)
    idx=np.flatnonzero(rng.random(len(ix))<density)[:count]
    roots=sample(xyz)[idx]
    return roots,n[idx],faces[idx],bary[idx]

def _vellus(tpl,parts,k,rng,density):
    count=max(1,round(7913*density))
    roots,normal,_,_=_follicles(tpl,rng,k,count,False)
    count=len(roots)
    # A slight downward lay and a lifted tip pick up rim light on the
    # cheeks and temples. The mature hairs below the jaw use a separate mesh.
    t=np.linspace(0,1,4)[None,:]
    side=rng.normal(0,.391,(count,3))
    side[:,2]-=.941
    side[:,0]+=.471*np.sign(roots[:,0])
    side=unit(side-normal*(side*normal).sum(1,keepdims=True))
    length=rng.lognormal(-.144,.46,(count,1)).clip(.319,1.943)*.001
    length*=np.where(roots[:,2:3]<tpl['rest'][21,2],1.156,.817)
    along=length*t*(.681+.248*t)
    up=length*t*(rng.uniform(.433,.797,(count,1))-.247*t)-.000105
    p=roots[:,None]+side[:,None]*along[:,:,None]+normal[:,None]*up[:,:,None]
    return [(p,_radius(rng,count,4,.0176,.141))]

def _stubble(tpl,k,name,density):
    """Short three-sided hairs retain the sampled facial bone weights. Each
    shaft bends with the same motion as the skin underneath its follicle.
    """
    rng=np.random.default_rng(k+14822)
    amount={1:1886,3:1337,5:2214,7:1582,9:2137,11:3264,12:1348}
    roots,n,skin,bary=_follicles(tpl,rng,k,round(amount[k]*density),True)
    count=len(roots)
    side=rng.normal(0,.282,(count,3))
    side[:,2]-=.839;side[:,1]+=.351
    side[:,0]+=.264*np.sign(roots[:,0])
    side=unit(side-n*(side*n).sum(1,keepdims=True))
    length=rng.uniform(.00029,.00103,(count,1))*(1.41 if k==11 else 1.)
    t=np.array([[0.,.562,1.]])
    h=length*t*(.941-.288*t)-.000149
    along=length*t*(rng.uniform(.126,.57,(count,1))+.427*t)
    line=roots[:,None]+side[:,None]*along[:,:,None]+n[:,None]*h[:,:,None]
    delta=unit(np.gradient(line,axis=1))
    a=unit(np.cross(delta,side[:,None]))
    b=unit(np.cross(delta,a))
    phase=np.arange(3)[None,None,:]*2.*math.pi/3.+rng.uniform(0,math.pi,(count,1,1))
    edge=a[:,:,None]*np.cos(phase)[:,:,:,None]+b[:,:,None]*np.sin(phase)[:,:,:,None]
    r=rng.uniform(.000032,.000054,(count,1))*(1.-.541*t*t)
    p=line[:,:,None]+edge*r[:,:,None,None]
    m,nt,o,node=_material('Short beard | '+name)
    root_colour=np.array([.047,.021,.011])*(1.66 if k in (1,9,12) else .715)
    node.inputs['Base Color'].default_value=(*root_colour,1.)
    node.inputs['Roughness'].default_value=.579
    node.inputs['Specular IOR Level'].default_value=.297
    a=np.arange(p.size//3).reshape(count,3,3)
    tip=a[:,2].copy()
    a=a[:,:-1];b=np.roll(a,-1,2).ravel();a=a.ravel()
    faces=np.concatenate([np.stack((a,b,b+3),1),np.stack((a,b+3,a+3),1),tip])
    d=_mesh('Jaw stubble | '+name,p,faces,m)
    sw=_dense_weights(tpl,skin.ravel()).reshape(count,3,-1)
    return d,np.repeat((sw*bary[:,:,None]).sum(1),9,axis=0)

# Atlas-aligned x and z coordinates in millimetres. The in-house fabric
# inspection script recovers these from the photographic weave at rest.
_PLACKETS={
    3:[(5.8,973),(5.6,1043),(3.9,1104),(5.1,1157),(2.4,1206),(5.9,1256)],
    6:[(-4.8,947),(-.7,1025),(.4,1096),(2.4,1181)],
    7:[(5.8,1068),(5.6,1123),(3.8,1177),(5.,1231),(2.3,1281),(5.8,1337)],
    9:[(4.6,984),(-4.6,1060),(-1.4,1142),(.8,1224),(3.,1305)],
    10:[(5.1,974),(5.2,1033),(3.5,1083),(4.1,1132),(2.6,1177),(5.4,1249)],
    12:[(5.7,1062),(5.5,1112),(3.8,1156),(4.9,1204),(2.2,1251),(5.7,1306)]
}

def _garment(tpl,query,zone=1):
    """Return frontmost triangle hits, normals and interpolated skin weights."""
    p=tpl['points'];f=tpl['tri']
    keep=(tpl['tint']==zone)&(p[:,1]<0.)&(np.abs(p[:,0])<.115)
    f=f[keep[f].all(1)]
    a,b,c=np.moveaxis(p[f][:,:,[0,2]],1,0)
    x=b-a;y=c-a
    cross=lambda a,b:a[...,0]*b[...,1]-a[...,1]*b[...,0]
    det=cross(x,y)
    det[np.abs(det)<1.e-13]=np.nan
    q=np.asarray(query).reshape(-1,2)
    pick=[];mix=[];ok=[]
    for start in range(0,len(q),384):
        z=q[start:start+384,None]-a
        u=cross(z,y)/det;v=cross(x,z)/det
        bary=np.stack([1.-u-v,u,v],axis=2)
        hit=(bary>=-1.e-6).all(2)
        depth=np.where(hit,np.sum(p[f,1]*bary,axis=2),1.e5)
        idx=depth.argmin(1)
        pick.append(f[idx]);mix.append(bary[np.arange(len(idx)),idx]);ok.append(hit.any(1))
    ix=np.concatenate(pick);bary=np.concatenate(mix);ok=np.concatenate(ok)
    bary[~ok]=[1.,0.,0.]
    point=np.einsum('ij,ijk->ik',bary,p[ix])
    n=unit(np.einsum('ij,ijk->ik',bary,tpl['normals'][ix]))
    n=np.where(n[:,1:2]>0,-n,n)
    w=_dense_weights(tpl,ix.ravel()).reshape(len(q),3,-1)
    return point,n,np.einsum('ij,ijk->ik',bary,w),ok

class _Notions:
    """Batched coloured patches with object-space weights."""
    def __init__(self):
        self.p=[];self.f=[];self.col=[];self.w=[];self.n=0
    def add(self,p,f,colour,weights):
        p=p.reshape(-1,3)
        self.p.append(p);self.f.append(np.asarray(f).reshape(-1,3)+self.n)
        self.col.append(np.broadcast_to(colour,(len(p),3)))
        self.w.append(np.broadcast_to(weights,(len(p),weights.shape[-1])))
        self.n+=len(p)
    def tube(self,lines,width,colour,weights,sides=5):
        """Render circular threads, stitching and piped hems as a single mesh."""
        n,m,_=lines.shape
        direction=unit(np.gradient(lines,axis=1))
        normal=np.array([0.,-1.,0.])
        parallel=np.abs(direction[:,:,1:2])>.934
        a=unit(np.cross(direction,np.where(parallel,np.array([1.,0.,0.]),normal)))
        b=unit(np.cross(direction,a))
        phi=(np.arange(sides)*2.*math.pi/sides)[None,None,:,None]
        ring=a[:,:,None]*np.cos(phi)+b[:,:,None]*np.sin(phi)
        p=lines[:,:,None]+ring*np.broadcast_to(width,(n,m))[:,:,None,None]
        ii=np.arange(n*m*sides).reshape(n,m,sides)
        start=ii[:,:-1]
        nextp=np.roll(start,-1,axis=2).ravel();start=start.ravel()
        f=np.concatenate([np.stack([start,nextp,nextp+sides],axis=1),
                          np.stack([start,nextp+sides,start+sides],axis=1)])
        w=np.broadcast_to(weights,(n,m,weights.shape[-1])).reshape(n*m,-1)
        tint=np.broadcast_to(colour,(n,m,3)).reshape(n*m,3)
        self.add(p,f,np.repeat(tint,sides,axis=0),np.repeat(w,sides,axis=0))
    def finish(self,label,roughness=.39,attribute='Surface dye'):
        m,nt,o,p=_material(label)
        palette=nt.nodes.new('ShaderNodeVertexColor')
        palette.layer_name=attribute;palette.location=(-470,231)
        nt.links.new(palette.outputs['Color'],p.inputs['Base Color'])
        p.inputs['Roughness'].default_value=roughness
        p.inputs['Specular IOR Level'].default_value=.377
        p.inputs['Coat Weight'].default_value=.103
        p.inputs['Coat Roughness'].default_value=.224
        data=_mesh(label,np.concatenate(self.p),np.concatenate(self.f),m)
        attr=data.color_attributes.new(name=attribute,type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',v32(np.c_[np.concatenate(self.col),np.ones(self.n)]))
        return data,np.concatenate(self.w)

def _button_blank():
    """Mother-of-pearl shirt button. Turn the profile around four genuinely
    drilled thread holes. Share the sector vertices to avoid radial seams.
    """
    points=[];tri=[];lookup={}
    def ring(xy,z):
        out=[]
        for xy0 in xy:
            value=(*xy0,z);key=tuple(np.round(value,7))
            if key not in lookup:
                lookup[key]=len(points);points.append(value)
            out.append(lookup[key])
        return np.array(out)
    def join(a,b,flip=False):
        # Counterclockwise inner ring followed by outer ring faces upwards.
        c=np.roll(b,-1);d=np.roll(a,-1)
        q=np.concatenate((np.stack((a,b,c),1),np.stack((a,c,d),1)))
        tri.append(q[:,::-1] if flip else q)
    count=12
    outer=.715
    for index in range(4):
        phi=math.pi*(index*.5+.25)
        vector=np.array((math.cos(phi),math.sin(phi)))
        theta=np.linspace(phi-math.pi*.25,phi+math.pi*.25,count+1)
        arc=np.column_stack((np.cos(theta),np.sin(theta)))*outer
        lead=np.arange(4)[:,None]*.25*arc[0]
        rim=np.concatenate((lead,arc,np.array([.75,.5,.25])[:,None]*arc[-1]))
        centre=.325*vector
        unit_dir=unit(rim-centre)
        inner=ring(centre+unit_dir*.113,.267)
        bevel=ring(centre+unit_dir*.133,.294)
        join(inner,bevel);join(bevel,ring(rim,.294))
        bottom=ring(centre+unit_dir*.113,.036)
        join(bottom,inner);join(bottom,ring(rim,.036),True)
    theta=np.arange(count*4)*math.pi/(count*2.)
    loop=np.column_stack([np.cos(theta),np.sin(theta)])
    previous=ring(loop*outer,.294)
    for size,z in [(.777,.319),(.825,.393),(.874,.425),(.956,.392),
                   (1.,.317),(1.,.111),(.953,.054),(.855,.036),(.715,.036)]:
        current=ring(loop*size,z)
        join(previous,current)
        previous=current
    return np.asarray(points),np.concatenate(tri)

def _buttons(tpl,k,name):
    holder=_Notions()
    piece,faces=_button_blank()
    rng=np.random.default_rng(12894+k)
    spots=np.asarray(_PLACKETS[k])*.001
    anchors,normals,w,valid=_garment(tpl,spots)
    if not valid.all():raise ValueError('Button chart does not meet shirt on '+name)
    t=np.linspace(0,math.pi,13)
    for i,(p,n,sw) in enumerate(zip(anchors,normals,w)):
        radius=(.00544 if k in (6,10) else .00589)*rng.uniform(.986,1.022)
        # Shirt plackets lean a little as they cross the abdomen.
        a=np.cross([0.,0.,1.],n)
        b=unit(np.cross(n,a))
        a=unit(a)
        theta=rng.normal(0,.177)
        basis=np.stack((a*math.cos(theta)+b*math.sin(theta),b*math.cos(theta)-a*math.sin(theta),n))
        origin=p+n*.000061
        coords=origin+(piece*radius)@basis
        ripple=.93+.051*np.sin(3.1*piece[:,0]+5.7*piece[:,1]-.5*i)
        depth=np.where(piece[:,2]>.265,1.,.768)
        tint=np.array([.673,.706,.71])[None,:]*(ripple*depth)[:,None]
        holder.add(coords,faces,tint,sw)
        # Sewn through, with several cotton filaments in each cross.
        cross=[]
        for turn in (-1.,1.):
            for shift in (-.163,0.,.163):
                x=.2283*np.cos(t)
                y=turn*x+shift*.177
                z=.219+(.132+.021*turn)*np.sin(t)**.431
                cross.append(origin+(np.stack([x,y,z],1)*radius)@basis)
        colour=np.array((.268,.28,.267)) if k in (6,9) else np.array((.219,.224,.235))
        holder.tube(np.stack(cross),.000104,colour,sw,sides=5)
    # Machine stitching follows the measured placket. Each penetration is a
    # separate arch, tied to the neighbouring garment triangles, not a stripe.
    top=spots[-1,1]+.022
    bottom=spots[0,1]-.024
    y=np.arange(bottom,top,.00377)
    y=y[:,None]+np.array([0.,.00057,.00166,.00264,.00312])
    mid=np.interp(y,spots[:,1],spots[:,0])
    for side in (-1.,1.):
        omega=.0121 if k in (6,9) else .01144
        if k==9:mid=np.where(y<1.046,np.interp(y,[.96,1.046],[-.0054,-.0046]),mid)
        q=np.stack((mid+side*omega,y),axis=2)
        points,n,w,valid=_garment(tpl,q)
        keep=valid.reshape(len(y),-1).all(1)
        p=points.reshape(len(y),-1,3)
        keep&=np.linalg.norm(np.diff(p,axis=1),axis=2).max(1)<.0031
        rise=np.array([-.00007,.000119,.00014,.000119,-.00007])
        p+=n.reshape(p.shape)*rise[None,:,None]
        weights=w.reshape(len(p),-1,w.shape[1])
        dye=np.array([.301,.343,.391]) if k in (6,9) else np.array([.227,.24,.249])
        variation=rng.uniform(.86,1.16,(keep.sum(),1,1))*dye
        holder.tube(p[keep],.000124,variation,weights[keep],sides=4)
    return holder.finish('Placket stitching | '+name,.356)

def _nail(tpl,b):
    side,digit=divmod(b-24,5)
    anchor=np.flatnonzero((tpl['tint']==0)&(tpl['weights'][0,:,0]==25+side*5))[0]
    offset=anchor-1569
    base=(2597,1776,2007,2238,2451)[digit]+offset
    q=np.asarray([[7,0,4],[6,10,5],[2,11,3],[8,1,9]],int)+base
    if digit==0:return q
    a=np.asarray([1,2,0])+2655+offset+39*(digit-1)
    c=np.asarray([0,2,1])+2813+offset+41*(digit-1)
    return np.stack([q[0],a,q[1],q[2],c,q[3]])

def _nails(tpl,k,name):
    """Nail landmarks come from both mirrored hand charts. An existing narrow
    nail bed on each of the ten articulated digits is still skinned to the
    corresponding finger bone. The new keratin surface has a curved free tip,
    a half moon and a folded perimeter tucked into this bed.
    """
    xyz=[];faces=[];tones=[];bone=[]
    rng=np.random.default_rng(19071+k)
    # A thin pink matrix over the vascular bed. Ivory free edges and lunulae
    # have a little less red. Darker hands still have translucent pale nails.
    strength=(.90,.972,.617,.815,.988,.563,.833,.783,.81,.97,.944,.832,1.)[k]
    layers=np.array([[.534,.277,.215],[.737,.609,.471],[.786,.688,.554]])*strength
    tint=np.array([1.,.948,.994] if k in (4,6,10) else [1.,1.,1.])
    cols,rows=13,21
    y,x=np.meshgrid(np.linspace(0,1,rows),np.linspace(-1,1,cols),indexing='ij')
    grid=np.arange(rows*cols).reshape(rows,cols)
    a=grid[:-1,:-1].ravel()
    triangles=np.vstack((np.stack([a,a+1,a+cols+1],1),np.stack([a,a+cols+1,a+cols],1)))
    for b in range(24,34):
        marks=_nail(tpl,b)
        if not np.all((tpl['weights'][0,marks,0]==b)&(tpl['weights'][1,marks,0]==255)):
            raise ValueError('Unexpected hand chart for '+name)
        raw=tpl['points'][marks]
        nrm=unit(tpl['normals'][marks].mean((0,1)))
        # Interpolate sections along their actual length and use parabolic
        # cross-sections to remove the two-facet appearance of each nail.
        seq=np.r_[0,np.cumsum(np.linalg.norm(np.diff(raw[:,1],axis=0),axis=1))]
        dist=np.interp(y,seq/seq[-1],np.arange(len(seq)))
        i=np.minimum(dist.astype(int),len(raw)-2)
        t=(dist-i)[:,:,None,None]
        e=np.r_[2*raw[:1]-raw[1:2],raw,2*raw[-1:]-raw[-2:-1]]
        s0,s1,s2,s3=(e[i+j] for j in range(4))
        sections=s1+.5*t*((s2-s0)+t*(2*s0-5*s1+4*s2-s3+t*(3*(s1-s2)-s0+s3)))
        u=x[:,:,None]*(1.064-.071*(1.-y[:,:,None])**3-.041*y[:,:,None]**9)
        a,c,d=(sections[:,:,j] for j in range(3))
        p=c+.5*u*((d-a)+u*(a+d-2.*c))
        down=unit(raw[-1,1]-raw[0,1])
        satin=.000246*(1.-x*x)+.000156*np.sin(y*np.pi)
        ridge=.000020*np.sin(33.*x+y*rng.uniform(.473,1.78))*(1.-x*x)
        fold=-.000249*(x**20+(1.-y)**16)
        free=.000327*smooth((y-.784)/.187)*(1.-.472*x*x)
        p+=nrm*(satin+ridge+fold+free)[:,:,None]
        p+=down*(y**5*(.000306+.000239*(1-x*x))-.000093)[:,:,None]
        # Taper the edge into the fingertip so it never reads as a floating
        # flat decal in profile. The final row folds into the skin.
        p[-1]-=nrm*.000607+down*.000198
        half=smooth((.127-y-x*x*.126)*17.4)
        edge=smooth((y-rng.uniform(.823,.871)-x*x*.037)*17.)
        matrix=layers[0]*rng.uniform(.94,1.016)*tint
        colour=matrix+(layers[1]-matrix)*half[:,:,None]*.374+(layers[2]-matrix)*edge[:,:,None]*.696
        colour*=1.-.193*x[:,:,None]**12
        colour*=1.-.147*(1-y[:,:,None])**6
        xyz.append(p);tones.append(colour);bone.extend([b]*grid.size)
        f=triangles.copy() if b<29 else triangles[:,::-1].copy()
        faces.append(f+grid.size*(b-24))
    mat,nt,out,p=_material('Keratin | '+name)
    palette=nt.nodes.new('ShaderNodeVertexColor')
    palette.layer_name='Nail matrix';palette.location=(-480,237)
    nt.links.new(palette.outputs['Color'],p.inputs['Base Color'])
    p.inputs['Subsurface Weight'].default_value=.193
    p.inputs['Subsurface Scale'].default_value=.00053
    p.inputs['Roughness'].default_value=.317
    p.inputs['Specular IOR Level'].default_value=.39
    p.inputs['Coat Weight'].default_value=.226
    p.inputs['Coat Roughness'].default_value=.157
    data=_mesh('Keratin | '+name,xyz,faces,mat)
    attr=data.color_attributes.new(name='Nail matrix',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',v32(np.c_[np.asarray(tones).reshape(-1,3),np.ones(len(bone))]))
    return data,np.eye(len(tpl['rest']),dtype=np.float32)[bone]

def _assign(obj,mat,actor):
    # Material overrides are object-local. Keep the underlying mesh and the
    # glTF importer's material slot untouched for switching off and inspection.
    slot=obj.material_slots[0]
    obj['portrait_source_link']=slot.link
    if slot.link=='OBJECT':obj['portrait_source_material']=slot.material
    obj['portrait_material']=mat
    obj['portrait_owner']=actor+1
    slot.link='OBJECT'
    slot.material=mat

def _glasses():
    """Coated optical crown glass, modelled as a thin surface."""
    m,nt,out,p=_material('Portrait | optical crown')
    nt.nodes.remove(p)
    pass_through=nt.nodes.new('ShaderNodeBsdfTransparent')
    pass_through.location=(-186,258)
    pass_through.inputs['Color'].default_value=(.992,.998,.999,1)
    ar=nt.nodes.new('ShaderNodeBsdfAnisotropic')
    ar.location=(-181,-20)
    ar.inputs['Roughness'].default_value=.049
    ar.inputs['Color'].default_value=(.63,.803,.856,1.)
    fresnel=nt.nodes.new('ShaderNodeFresnel')
    fresnel.inputs[0].default_value=1.493
    fresnel.location=(-730,147)
    factor=nt.nodes.new('ShaderNodeMath');factor.operation='MULTIPLY'
    factor.inputs[1].default_value=.118
    factor.location=(-469,168)
    mix=nt.nodes.new('ShaderNodeMixShader')
    mix.location=(68,163);out.location=(315,122)
    link=nt.links.new
    link(fresnel.outputs['Fac'],factor.inputs[0]);link(factor.outputs[0],mix.inputs[0])
    link(pass_through.outputs[0],mix.inputs[1]);link(ar.outputs[0],mix.inputs[2])
    link(mix.outputs[0],out.inputs['Surface'])
    return m

def _meniscus(tpl,name):
    """A narrow wet line where the lower lid meets the globe. The two
    contours use the actual lid and head influences, including blink frames.
    """
    q=tpl['points'];j=tpl['rest'];skin=tpl['tint']==0
    last=np.flatnonzero(skin)[-1]
    outer=last-np.array([14,1,12,11,9,7,6,5,13,0,4])
    opposite=np.flatnonzero(skin&(q[:,0]<0)&(q[:,1]<j[21,1])&(np.abs(q[:,2]-j[21,2])<.015))
    mirror=(q[outer]-j[22])*[-1.,1.,1.]+j[21]
    nearest=np.linalg.norm(q[opposite][None]-mirror[:,None],axis=2)
    inner=opposite[nearest.argmin(1)]
    if nearest.min(1).max()>.00073:raise ValueError('Lid landmarks differ on '+name)
    shape=[];faces=[];influence=[]
    for i,ids in enumerate((inner,outer)):
        pts=q[ids];w=_dense_weights(tpl,ids)
        d=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
        u=np.linspace(.015,.973,55)
        idx=np.interp(u,d/d[-1],np.arange(len(d)))
        a=np.minimum(idx.astype(int),len(ids)-2)
        t=(idx-a)[:,None]
        ext=np.r_[2*pts[:1]-pts[1:2],pts,2*pts[-1:]-pts[-2:-1]]
        p0,p1,p2,p3=(ext[a+s] for s in range(4))
        ref=p1+.5*t*((p2-p0)+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)-p0+p3)))
        direction=unit(np.gradient(ref,axis=0))
        rise=unit(np.cross(direction,ref-j[21+i]))
        normal=unit(np.cross(rise,direction))
        centre=ref+normal*.000086+[0.,-.000064,.000014]
        thickness=(.000127+.000036*np.cos(u*6.37))*smooth(u/.106)*smooth((1.-u)/.088)
        phi=(np.arange(8)[None,:]+.15)*2*np.pi/8.
        ring=(normal[:,None]*np.cos(phi)[:,:,None]+rise[:,None]*np.sin(phi)[:,:,None])
        p=centre[:,None]+ring*thickness[:,None,None]
        g=np.arange(len(u)*8).reshape(-1,8)[:-1]+i*len(u)*8
        h=np.roll(g,-1,axis=1).ravel();g=g.ravel()
        face=np.concatenate((np.stack([g,h,h+8],1),np.stack([g,h+8,g+8],1)))
        shape.append(p);faces.append(face)
        influence.append(np.repeat(w[a]*(1.-t)+w[a+1]*t,8,axis=0))
    mat,nt,output,node=_material('Lower lid moisture | '+name)
    node.inputs['Base Color'].default_value=(.407,.149,.112,1.)
    node.inputs['Roughness'].default_value=.126
    node.inputs['Coat Weight'].default_value=.682
    node.inputs['Coat Roughness'].default_value=.048
    node.inputs['IOR'].default_value=1.337
    node.inputs['Alpha'].default_value=.486
    return _mesh('Tear meniscus | '+name,shape,faces,mat),np.concatenate(influence)

def _pins(tpl,k,name):
    """Find the outer acetate blocks on fitted eyewear and seat the small
    hinge rivets on the frontmost surface, following the head transform.
    """
    frame=tpl['points'][tpl['tint']==9]
    if not len(frame):return None
    eyes=tpl['rest'][21:23].mean(0)
    front=frame[frame[:,1]<eyes[1]-.009]
    anchors=[]
    for sign in (-1.,1.):
        side=front[:,0]*sign
        width=side.max()
        tip=front[side>width-.000692]
        z=.5*(tip[:,2].max()+tip[:,2].min())
        for offset in (-.00111,.00111):
            anchors.append((sign*(width-.00212),z+offset))
    p,n,_,hit=_garment(tpl,anchors,9)
    if not hit.all():return None
    c=[];tri=[]
    for i,(pt,v) in enumerate(zip(p,n)):
        a=unit(np.cross((0.,0.,1.),v));b=unit(np.cross(v,a))
        phi=np.arange(24)[None,:]*(2.*math.pi/24)
        ring=a*np.cos(phi)[:,:,None]+b*np.sin(phi)[:,:,None]
        r=np.array([.000479,.000597,.000577,.00042,.000253,.000015])
        z=np.array([-.000174,-.000015,.00012,.000211,.00025,.000271])
        shell=pt+ring*r[:,None,None]+v*z[:,None,None]
        start=np.arange(len(r)*24).reshape(-1,24)[:-1]+i*len(r)*24
        end=np.roll(start,-1,1).ravel();start=start.ravel()
        f=np.concatenate((np.stack([start,end,end+24],1),np.stack([start,end+24,start+24],1)))
        c.append(shell);tri.append(f)
    mat,nt,output,node=_material('Hinge rivets | '+name)
    node.inputs['Base Color'].default_value=(.511,.481,.43,1.) if k!=11 else (.428,.28,.094,1.)
    node.inputs['Roughness'].default_value=.257
    node.inputs['Metallic'].default_value=.893
    return _mesh('Hinge rivets | '+name,c,tri,mat)

def _enamel(tpl,k,name):
    """Continue only the visible incisal surfaces from the existing CC0
    upper-tooth chart. Retain the main teeth, palate and jaw articulation.
    """
    f=tpl['tri'];p=tpl['points'];bone=tpl['weights'][0,:,0]
    teeth=(tpl['tint']==23)&(bone==4)
    limit=p[teeth,2].min()
    choose=(p[:,2]<limit+.0067)
    use=f[np.all(teeth[f],axis=1)&np.any(choose[f],axis=1)]
    ix,inv=np.unique(use.ravel(),return_inverse=True)
    raw=p[ix].copy()
    d=smooth((limit+.0072-raw[:,2])/.0062)
    arch=1.-.751*smooth((np.abs(raw[:,0])-.00916)/.00516)
    raw[:,1]-=.000041+.00257*d*arch
    raw[:,2]-=.00269*d*arch
    m,nt,o,n=_material('Enamel | '+name)
    n.inputs['Base Color'].default_value=(.573,.507,.407,1.)
    n.inputs['Roughness'].default_value=.402
    n.inputs['Specular IOR Level'].default_value=.442
    n.inputs['Subsurface Weight'].default_value=.31
    n.inputs['Subsurface Radius'].default_value=(1.,.789,.511)
    n.inputs['Subsurface Scale'].default_value=.000936
    n.inputs['Coat Weight'].default_value=.206
    n.inputs['Coat Roughness'].default_value=.101
    return _mesh('Incisal edges | '+name,raw,inv.reshape(-1,3),m)

def _ocular(tpl,k,name):
    """Continuous tear film on the front of each globe. Tangential Fresnel
    reflections belong to the actual eye bones and moving camera, not a drawn
    white highlight. Fit depth from the original iris triangles on each eye.
    """
    m,nt,out,p=_material('Portrait | tear film '+name)
    nt.nodes.remove(p)
    clear=nt.nodes.new('ShaderNodeBsdfTransparent')
    clear.inputs['Color'].default_value=(.997,.998,1.,1)
    clear.location=(-248,229)
    spec=nt.nodes.new('ShaderNodeBsdfAnisotropic')
    spec.inputs['Color'].default_value=(.927,.982,1.,1.)
    spec.inputs['Roughness'].default_value=.046
    spec.location=(-248,36)
    f=nt.nodes.new('ShaderNodeFresnel');f.location=(-470,371)
    f.inputs['IOR'].default_value=1.337
    mix=nt.nodes.new('ShaderNodeMixShader');mix.location=(20,189)
    out.location=(216,180)
    nt.links.new(f.outputs['Fac'],mix.inputs[0]);nt.links.new(clear.outputs[0],mix.inputs[1])
    nt.links.new(spec.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],out.inputs['Surface'])
    corneas=[]
    theta=(np.arange(58)+.5)*(2*math.pi/58)
    rho=np.linspace(.000024,.00854,13)[:,None]
    grid=np.arange(theta.size*len(rho)).reshape(len(rho),len(theta))
    a=grid[:-1].ravel();b=np.roll(grid[:-1],-1,axis=1).ravel()
    tri=np.concatenate((np.stack([a,a+len(theta),b],axis=1),np.stack([b,a+len(theta),b+len(theta)],axis=1)))
    # The central pole is under the projected subpixel diameter.
    for side in (21,22):
        centre=tpl['rest'][side]
        mask=(tpl['tint']==10)&(tpl['weights'][0,:,0]==side)
        xyz=tpl['points'][mask]-centre
        visible=xyz[:,1]<-.004
        xz=xyz[visible][:,[0,2]]
        depth=-xyz[visible,1]
        # A smooth conic avoids faceted reflections along the corneal bulge.
        r=np.linalg.norm(xz,axis=1)
        inner=r<.008
        vertex=np.quantile(depth[inner]+.0105-np.sqrt(np.maximum(.000001,.0105**2-r[inner]**2)),.91)
        z=vertex+.000238-.0105+np.sqrt(.0105**2-rho**2)
        points=np.stack(np.broadcast_arrays(rho*np.cos(theta),-z,rho*np.sin(theta)),axis=2)+centre
        patch=_mesh('Ocular film | '+name,points,tri,m)
        corneas.append(patch)
    return corneas

class _Paint:
    """Minimal, named operations for editable native shader groups."""
    def __init__(self,tree):
        self.tree=tree
        self._slots={}
        self._lane=0
        self._title=None
    def area(self,title,row):
        self._lane=row;self._slots={}
        self._title=self.tree.nodes.new('NodeFrame')
        self._title.label=title
        self._title.label_size=25
        self._title.location=(-2470,-1010*row)
    def node(self,t,name,col):
        n=self.tree.nodes.new('ShaderNode'+t)
        n.label=name
        n.parent=self._title
        row=self._slots.get(col,0)
        n.location=(237*col,-row)
        self._slots[col]=row+(384 if t.startswith('Tex') else 215)
        return n
    def put(self,socket,value):
        if isinstance(value,bpy.types.NodeSocket):
            self.tree.links.new(value,socket)
        else:
            socket.default_value=value
    def math(self,operation,l,r,title,col,cap=False):
        n=self.node('Math',title,col);n.operation=operation
        n.use_clamp=cap
        self.put(n.inputs[0],l);self.put(n.inputs[1],r)
        return n.outputs[0]
    def mul(self,l,r,title,col,cap=False):return self.math('MULTIPLY',l,r,title,col,cap)
    def add(self,l,r,title,col,cap=False):return self.math('ADD',l,r,title,col,cap)
    def sub(self,l,r,title,col,cap=False):return self.math('SUBTRACT',l,r,title,col,cap)
    def mix(self,t,a,b,title,col,op='MIX'):
        n=self.node('MixRGB',title,col);n.blend_type=op
        self.put(n.inputs[0],t);self.put(n.inputs[1],a);self.put(n.inputs[2],b)
        return n.outputs[0]
    def vec(self,operation,a,b,title,col):
        n=self.node('VectorMath',title,col);n.operation=operation
        self.put(n.inputs[0],a)
        if b is not None:self.put(n.inputs[1],b)
        return n.outputs['Value' if operation in {'LENGTH','DOT_PRODUCT'} else 'Vector']
    def noise(self,coord,hz,detail,title,col):
        n=self.node('TexNoise',title,col)
        self.put(n.inputs['Vector'],coord)
        n.inputs['Scale'].default_value=hz
        n.inputs['Detail'].default_value=detail
        n.inputs['Roughness'].default_value=.627
        return n.outputs['Fac']
    def region(self,coord,centre,radius,title,col):
        v=self.vec('SUBTRACT',coord,centre,title+' centre',col)
        v=self.vec('MULTIPLY',v,[1/k for k in radius],title+' radius',col+1)
        length=self.vec('DOT_PRODUCT',v,v,title+' falloff',col+2)
        return self.sub(1.,length,title,col+3,True)

def _response():
    """Shading detail at real-world scales. Generated coordinates are tied
    to the rest mesh, so the weave and complexion do not slide with a nod.
    """
    t=bpy.data.node_groups.new('Portrait | complexion and weave','ShaderNodeTree')
    ports={'RGB':'NodeSocketColor','XYZ':'NodeSocketVector','V':'NodeSocketFloat'}
    ins={'Colour':'RGB','Normal':'XYZ','Roughness':'V','Skin':'V','Cloth':'V',
         'Hair':'V','Cornea':'V','Rest':'XYZ','Beard':'V','Mouth':'V'}
    outs={'Colour':'RGB','Normal':'XYZ','Roughness':'V','Scatter':'V','Sheen':'V',
          'Specular':'V','Clear coat':'V','Ear':'V'}
    for direction,fields in [('INPUT',ins),('OUTPUT',outs)]:
        for title,port in fields.items():
            t.interface.new_socket(name=title,in_out=direction,socket_type=ports[port])
    source=t.nodes.new('NodeGroupInput');source.location=(-2830,-2150)
    result=t.nodes.new('NodeGroupOutput');result.location=(1110,-2410)
    q=_Paint(t);s=source.outputs;skin,cloth,hair,eye=s['Skin'],s['Cloth'],s['Hair'],s['Cornea']
    pos=s['Rest']
    q.area('01   Circulation and lip colour',0)
    # |x| folds bilateral variation without mirroring the actual pigment noise.
    sep=q.node('SeparateXYZ','Distance from bridge',0)
    q.put(sep.inputs[0],pos)
    fx=q.math('ABSOLUTE',sep.outputs[0],0.,'Cheek symmetry',1)
    mix=q.node('CombineXYZ','Anatomical position',2)
    for i,value in enumerate([fx,sep.outputs[1],sep.outputs[2]]):q.put(mix.inputs[i],value)
    rel=mix.outputs[0]
    cheek=q.region(rel,(.043,-.002,-.033),(.031,.047,.037),'Cheek',3)
    nose=q.region(rel,(.004,-.018,-.023),(.017,.038,.042),'Nose',3)
    height=q.node('CombineXYZ','Lip alignment',2)
    q.put(height.inputs[2],s['Mouth'])
    mouth=q.vec('ADD',rel,height.outputs[0],'Mouth level',3)
    lip=q.region(mouth,(.003,-.026,0.),(.027,.028,.0127),'Lips',4)
    shadow=q.region(rel,(.032,-.002,-.003),(.027,.022,.018),'Eye socket',3)
    helix=q.region(rel,(.076,.073,-.016),(.019,.037,.039),'Ear cartilage',3)
    helix=q.mul(q.mul(helix,skin,'Ear skin only',7),1.72,'Thin rim',8,True)
    face=q.add(cheek,q.mul(nose,.716,'Nose flush',7),'Cheek flush',8,True)
    warmth=q.add(q.mul(face,.314,'Blush',9),q.mul(lip,.411,'Lip pigment',9),'Circulation',10)
    warm=q.mix(warmth,(.879,.848,.817,1.),(.981,.568,.551,1.),'Red undertone',11)
    warm=q.mix(shadow,warm,(.756,.672,.684,1.),'Under-eye depth',12)
    q.area('02   Pores, freckles and beard shadow',1)
    local=q.noise(pos,36.,3.64,'Deeper pigment',0)
    grain=q.noise(pos,463.,2.5,'Skin grain',0)
    pore=q.node('TexVoronoi','Pore spacing',1)
    pore.feature='F1';pore.distance='EUCLIDEAN'
    pore.inputs['Scale'].default_value=1135.
    q.put(pore.inputs['Vector'],pos)
    recess=q.mul(pore.outputs['Distance'],3.173,'Pore radius',2,True)
    poreHeight=q.add(q.mul(recess,.608,'Cuticle',3),q.mul(grain,.392,'Ridges',3),'Surface height',4)
    stria=q.vec('MULTIPLY',pos,(1.23,.167,.187),'Long lip folds',1)
    crease=q.noise(stria,563.,1.48,'Lip lines',2)
    trough=q.mul(q.sub(.544,crease,'Crease bias',4),6.65,'Fine cracks',5,True)
    furrows=q.mul(lip,trough,'Vermilion texture',6)
    poreHeight=q.sub(poreHeight,q.mul(furrows,.921,'Lip relief',7),'Skin height',8)
    freckle=q.node('TexVoronoi','Pigment spacing',1)
    freckle.inputs['Scale'].default_value=227.
    q.put(freckle.inputs['Vector'],pos)
    dot=q.sub(1.,q.mul(freckle.outputs['Distance'],6.34,'Spot size',2),'Freckle',3,True)
    scatter=q.mul(q.sub(local,.423,'Colour threshold',3),5.91,'Colour variation',4,True)
    melanin=q.mul(q.mul(dot,scatter,'Varied spots',5),face,'Across cheek',6)
    value=q.add(.794,q.add(q.mul(local,.233,'Mottling',4),q.mul(grain,.152,'Fine shade',4),'Pigment',5),'Complexion',6)
    value=q.sub(value,q.mul(furrows,.18,'Lip shade',7),'Lip pigment',8)
    value=q.sub(value,q.mul(melanin,.796,'Dark flecks',7),'Skin reflectance',8)
    beard=q.region(rel,(.03,.011,-.086),(.057,.041,.038),'Stubble',3)
    beard=q.mul(q.mul(beard,s['Beard'],'Maturity',7),q.sub(1.,lip,'Avoid mouth',7),'Shaved zone',8)
    warm=q.mix(beard,warm,(.752,.774,.797,1.),'Cool beard shadow',9)
    shade=q.mix(1.,warm,value,'Pigment modulation',10,'MULTIPLY')
    tint=q.mix(skin,s['Colour'],shade,'Preserve source albedo',11,'MULTIPLY')
    q.area('03   Cotton warp and weft',2)
    cam=q.node('CameraData','Suppress subpixel moiré',0)
    weight=q.sub(1.46,q.mul(cam.outputs['View Distance'],.629,'Distance in metres',1),'Texture detail',2,True)
    loom=q.node('VectorRotate','Bias grain',0)
    loom.rotation_type='AXIS_ANGLE'
    loom.inputs['Axis'].default_value=(0,-1,0)
    loom.inputs['Angle'].default_value=.325
    q.put(loom.inputs['Vector'],pos)
    waves=[]
    for axis,hz in [('X',166.),('Z',189.)]:
        n=q.node('TexWave','Warp' if axis=='X' else 'Weft',1)
        n.bands_direction=axis
        q.put(n.inputs[0],loom.outputs[0]);n.inputs['Scale'].default_value=hz
        n.inputs['Distortion'].default_value=1.963
        n.inputs['Detail'].default_value=1.83
        n.inputs['Detail Scale'].default_value=21.
        waves.append(n.outputs['Fac'])
    knit=q.mul(*waves,'Thread crossings',3)
    pockets=q.noise(pos,287.,2.4,'Cotton slubs',2)
    coarse=q.add(q.mul(pockets,.28,'Wool grain',4),q.mul(knit,.72,'Interlaced threads',4),'Woven height',5)
    level=q.add(.879,q.mul(coarse,.266,'Yarn contrast',6),'Dye value',7)
    tint=q.mix(q.mul(cloth,weight,'Near-field cloth',8),tint,level,'Yarn dye',9,'MULTIPLY')
    pigment=q.math('GREATER_THAN',hair,.79,'Scalp mask',3)
    tint=q.mix(pigment,tint,(.596,.632,.683,1.),'Root pigment',10,'MULTIPLY')
    # Fine, warped capillaries are limited to the sclera. The iris and
    # actual reflected highlights retain the original eye texture.
    q.area('04   Sclera and conjunctiva',3)
    globe=q.math('GREATER_THAN',eye,.849,'Eyeball only',0)
    centre=q.region(rel,(.02925,-.0144,-.0016),(.00935,.013,.00941),'Corneal zone',0)
    white=q.mul(globe,q.sub(1.,q.mul(centre,2.31,'Clear iris',4,True),'Sclera mask',5),'White of eye',6)
    warp=q.node('TexNoise','Vein curvature',0)
    warp.inputs['Scale'].default_value=375.;warp.inputs['Detail'].default_value=1.87
    q.put(warp.inputs['Vector'],pos)
    shift=q.vec('MULTIPLY',warp.outputs['Color'],(.00147,.00182,.00167),'Warp extent',1)
    warped=q.vec('ADD',shift,pos,'Fine paths',2)
    lines=q.node('TexVoronoi','Conjunctiva',3);lines.feature='DISTANCE_TO_EDGE'
    lines.inputs['Scale'].default_value=357.
    q.put(lines.inputs['Vector'],warped)
    thin=q.sub(1.,q.mul(lines.outputs['Distance'],37.42,'Vessel width',4),'Tiny vessels',5,True)
    vein=q.mul(white,q.add(.083,q.mul(thin,.52,'Redness',6),'Wet margin',7),'Peripheral tint',8)
    tint=q.mix(vein,tint,(1.018,.551,.464,1.),'Conjunctival colour',9,'MULTIPLY')
    q.area('05   Local relief and optical response',4)
    h1=q.mul(skin,poreHeight,'Pores',0)
    h2=q.mul(cloth,coarse,'Fibre',0)
    relief=q.mul(q.add(h1,h2,'Combined height',1),weight,'Resolve detail',2)
    bump=q.node('Bump','Relief in metres',3)
    q.put(bump.inputs['Height'],relief);q.put(bump.inputs['Normal'],s['Normal'])
    bump.inputs['Strength'].default_value=.527
    bump.inputs['Distance'].default_value=.000209
    rough=q.mul(grain,.217,'Dry patches',0)
    oil=q.add(q.mul(nose,-.072,'T-zone',1),q.mul(lip,-.131,'Lip oil',1),'Satin areas',2)
    poreRough=q.add(q.add(rough,-.083,'Soft specular',1),oil,'Regional variation',3)
    surface=q.add(s['Roughness'],q.mul(skin,poreRough,'Sebum',4),'Physical roughness',5)
    wet=q.math('GREATER_THAN',eye,.841,'Wet globe',4)
    sheen=q.add(q.mul(cloth,.214,'Cotton edge',4),q.mul(hair,.046,'Hair rim',4),'Fibre sheen',5)
    scatter=q.mul(skin,.286,'Dermal scatter',6)
    reflectivity=q.sub(.374,q.mul(hair,.283,'Undercoat attenuation',5),'Specular',6)
    response=q.add(q.mul(local,-.089,'Soft patches',4),-.044,'Dermal attenuation',5)
    response=q.add(response,q.add(q.mul(lip,.082,'Lip highlights',4),q.mul(nose,.053,'Nose highlights',4),'Dew',5),'Skin reflection',6)
    reflectivity=q.add(reflectivity,q.mul(skin,response,'Skin only',7),'Region-specific reflection',8)
    alpha=q.add(q.mul(eye,.376,'Brushed finish',5),q.mul(wet,.26,'Cornea',5),'Clear coat',6)
    for name,a in [('Colour',tint),('Normal',bump.outputs['Normal']),('Roughness',surface),('Sheen',sheen),
                   ('Scatter',scatter),('Specular',reflectivity),('Clear coat',alpha),('Ear',helix)]:
        q.put(result.inputs[name],a)
    return t

def _wardrobe(original,tpl,k,title,group,box,replace_brows):
    """Wrap the importer's regional material, preserving its atlas UVs."""
    mat=original.copy();mat.name='Portrait | '+title
    nt=mat.node_tree
    m=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    def get(slot):
        s=m.inputs[slot]
        return s.links[0].from_socket if s.is_linked else s.default_value
    mask=next(n for n in nt.nodes if n.type=='ATTRIBUTE' and n.attribute_name=='Dressed portrait zones')
    region=next(link.to_node for link in mask.outputs[0].links if link.to_node.type=='SEPARATE_COLOR')
    if not m.inputs['Normal'].is_linked:
        normal=nt.nodes.new('ShaderNodeNewGeometry')
        nt.links.new(normal.outputs['Normal'],m.inputs['Normal'])
    frame=nt.nodes.new('NodeFrame');frame.label='Close-up | stable coordinates and masks'
    frame.location=(-734,-2483)
    coord=nt.nodes.new('ShaderNodeTexCoord');coord.parent=frame;coord.location=(0,0)
    position=nt.nodes.new('ShaderNodeVectorMath')
    position.operation='MULTIPLY_ADD';position.label='Rest space in metres'
    position.parent=frame;position.location=(225,14)
    nt.links.new(coord.outputs['Generated'],position.inputs[0])
    origin=tpl['rest'][[21,22]].mean(0)
    scale=np.clip(.0585/np.linalg.norm(tpl['rest'][22]-tpl['rest'][21]),.913,1.11)
    position.inputs[1].default_value=(box[1]-box[0])*scale
    position.inputs[2].default_value=(box[0]-origin)*scale
    n=nt.nodes.new('ShaderNodeGroup');n.node_tree=group;n.label='Skin and wardrobe'
    n.location=(-31,-715);n.width=250
    for key,source in [('Skin',region.outputs[0]),('Cloth',region.outputs[1]),('Hair',region.outputs[2]),
                       ('Cornea',mask.outputs['Alpha']),('Rest',position.outputs[0]),('Colour',get('Base Color')),
                       ('Normal',get('Normal')),('Roughness',get('Roughness'))]:
        q=n.inputs[key]
        if isinstance(source,bpy.types.NodeSocket):nt.links.new(source,q)
        else:q.default_value=source
    if replace_brows:
        # Thin ribbons are still part of the Web mesh. In a Cycles close-up
        # let the curved fibres dominate, keeping the cards as a light wash.
        tone=nt.nodes.new('ShaderNodeMath');tone.operation='COMPARE'
        tone.label='Fine brow cards';tone.parent=frame;tone.location=(234,-321)
        tone.inputs[1].default_value=.52;tone.inputs[2].default_value=.028
        nt.links.new(region.outputs[2],tone.inputs[0])
        alpha=nt.nodes.new('ShaderNodeMath');alpha.operation='MULTIPLY_ADD'
        alpha.label='Card undercoat';alpha.parent=frame;alpha.location=(464,-321)
        nt.links.new(tone.outputs[0],alpha.inputs[0])
        alpha.inputs[1].default_value=-.812;alpha.inputs[2].default_value=1.
        level=nt.nodes.new('ShaderNodeMath');level.operation='MULTIPLY'
        level.label='Retain atlas openings';level.parent=frame;level.location=(694,-321)
        nt.links.new(alpha.outputs[0],level.inputs[0])
        if m.inputs['Alpha'].is_linked:nt.links.new(get('Alpha'),level.inputs[1])
        else:level.inputs[1].default_value=m.inputs['Alpha'].default_value
        nt.links.new(level.outputs[0],m.inputs['Alpha'])
    n.inputs['Beard'].default_value=.842 if k in MALE else 0.
    n.inputs['Mouth'].default_value=(.069,.073,.062,.073,.062,.074,.067,.075,.064,.072,.062,.075,.075)[k]
    for output,slot in [('Colour','Base Color'),('Normal','Normal'),('Roughness','Roughness'),
                        ('Scatter','Subsurface Weight'),('Sheen','Sheen Weight'),
                        ('Specular','Specular IOR Level'),('Clear coat','Coat Weight')]:
        nt.links.new(n.outputs[output],m.inputs[slot])
    m.inputs['Coat Roughness'].default_value=.072
    m.inputs['Sheen Roughness'].default_value=.642
    # Thin ear cartilage transmits a small amount of warm light only
    # under genuine back-light. No painted rim or emission.
    m.inputs['Subsurface Scale'].default_value=.00115
    patch=nt.nodes.new('NodeFrame');patch.label='Ear cartilage | transmitted light'
    patch.location=(284,-1207)
    red=nt.nodes.new('ShaderNodeMixRGB');red.blend_type='MULTIPLY'
    red.inputs[0].default_value=1.;red.inputs[2].default_value=(1.,.254,.139,1.)
    red.label='Blood filtration';red.parent=patch;red.location=(0,0)
    nt.links.new(n.outputs['Colour'],red.inputs[1])
    shell=nt.nodes.new('ShaderNodeBsdfTranslucent');shell.label='Thin tissue'
    shell.parent=patch;shell.location=(213,0)
    nt.links.new(red.outputs[0],shell.inputs[0]);nt.links.new(n.outputs['Normal'],shell.inputs['Normal'])
    gain=nt.nodes.new('ShaderNodeMath');gain.operation='MULTIPLY'
    gain.label='Transmission';gain.parent=patch;gain.location=(218,211)
    gain.inputs[1].default_value=.137;nt.links.new(n.outputs['Ear'],gain.inputs[0])
    for idx,(title,port,base,increment) in enumerate([
            ('Cartilage thickness','Subsurface Scale',.00115,.00531),
            ('Red light diffusion','Subsurface Weight',.286,.472)]):
        response=nt.nodes.new('ShaderNodeMath');response.operation='MULTIPLY_ADD'
        response.label=title;response.parent=patch;response.location=(-220,-278*idx)
        nt.links.new(n.outputs['Ear'],response.inputs[0])
        response.inputs[1].default_value=increment
        if port=='Subsurface Weight':nt.links.new(n.outputs['Scatter'],response.inputs[2])
        else:response.inputs[2].default_value=base
        nt.links.new(response.outputs[0],m.inputs[port])
    mix=nt.nodes.new('ShaderNodeMixShader');mix.parent=patch;mix.location=(438,173)
    ends=[link.to_socket for link in m.outputs[0].links]
    nt.links.new(gain.outputs[0],mix.inputs[0])
    nt.links.new(m.outputs[0],mix.inputs[1]);nt.links.new(shell.outputs[0],mix.inputs[2])
    for socket in ends:nt.links.new(mix.outputs[0],socket)
    return mat

FOLD='Portrait | lid relief'
def _fold():
    """Keep the upper lash line outside the lower fold at the closed pose.
    This modifier is first in the stack so the same delta can be used for
    the lash anchors in bind space. Neither driver nor extra bone required.
    """
    nt=bpy.data.node_groups.new(FOLD,'GeometryNodeTree')
    nt.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    nt.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    def node(kind,label,x,y):
        n=nt.nodes.new(kind);n.label=label;n.location=(x,y);return n
    pre=node('NodeGroupInput','Bind pose',-320,160)
    post=node('NodeGroupOutput','Fit for blink',730,160)
    amount=node('ShaderNodeMath','Upper eyelids',-20,-172)
    amount.operation='ADD'
    for i,side in enumerate(('R','L')):
        name='orbicularis03.'+side
        weight=node('GeometryNodeInputNamedAttribute',name,-320,-142-i*219)
        weight.data_type='FLOAT';weight.inputs['Name'].default_value=name
        nt.links.new(weight.outputs[0],amount.inputs[i])
    rise=node('ShaderNodeVectorMath','Fold relief',194,-145)
    rise.operation='SCALE';rise.inputs[0].default_value=_LID_RELIEF
    nt.links.new(amount.outputs[0],rise.inputs['Scale'])
    shape=node('GeometryNodeSetPosition','Before skinning',461,160)
    nt.links.new(pre.outputs[0],shape.inputs[0])
    nt.links.new(rise.outputs[0],shape.inputs['Offset'])
    nt.links.new(shape.outputs[0],post.inputs[0])
    return nt

ROUNDING='Portrait | local contour'
def _contour(replace_cards=False,cloth=False):
    """A reversible post-skin modifier. The original vertices and animation
    remain untouched. Operate on visible skin and eyewear only, using the
    existing material mask. Stitch doubled UV chart boundaries, interpolate
    the surface and limit the rounding distance near the lash roots.
    """
    nt=bpy.data.node_groups.new(ROUNDING,'GeometryNodeTree')
    nt.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    nt.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    def node(kind,title,i,y):
        n=nt.nodes.new(kind);n.label=title;n.location=(i*208,y)
        return n
    def link(a,b):nt.links.new(a,b)
    source=node('NodeGroupInput','Dressed body',-2,370)
    target=node('NodeGroupOutput','Smoothed contour',9,370)
    mask=node('GeometryNodeInputNamedAttribute','Packed portrait zones',-3,64)
    mask.data_type='FLOAT_COLOR';mask.inputs['Name'].default_value='Dressed portrait zones'
    split=node('FunctionNodeSeparateColor','Regions',-2,64)
    link(mask.outputs[0],split.inputs[0])
    frame=node('ShaderNodeMath','Spectacle frames',-1,8)
    frame.operation='COMPARE';frame.inputs[1].default_value=.34;frame.inputs[2].default_value=.024
    link(split.outputs[3],frame.inputs[0])
    eyewear=node('GeometryNodeSeparateGeometry','Eyewear and small fittings',0,717)
    eyewear.domain='FACE'
    link(source.outputs[0],eyewear.inputs[0]);link(frame.outputs[0],eyewear.inputs['Selection'])
    fuse=node('GeometryNodeMergeByDistance','Weld acetate rim',2,744)
    fuse.inputs['Distance'].default_value=.000019
    link(eyewear.outputs[0],fuse.inputs[0])
    turn=node('GeometryNodeSubdivisionSurface','Polished acetate and fittings',4,761)
    turn.inputs['Level'].default_value=2
    turn.inputs['Limit Surface'].default_value=True
    link(fuse.outputs[0],turn.inputs[0])
    gloss=node('GeometryNodeSetShadeSmooth','Continuous eyewire',6,772)
    gloss.domain='FACE';gloss.inputs['Shade Smooth'].default_value=True
    link(turn.outputs[0],gloss.inputs[0])
    select=node('GeometryNodeSeparateGeometry','Retain original hair and clothing',1,367)
    select.domain='FACE'
    link(eyewear.outputs[1],select.inputs[0]);link(split.outputs[0],select.inputs['Selection'])
    merge=node('GeometryNodeMergeByDistance','Join duplicated seam points',2,370)
    merge.inputs['Distance'].default_value=.000019
    link(select.outputs[0],merge.inputs[0])
    sub=node('GeometryNodeSubdivideMesh','Subdivide once',3,369)
    sub.inputs['Level'].default_value=1
    link(merge.outputs[0],sub.inputs[0])
    position=node('GeometryNodeInputPosition','Posed surface',0,-412)
    blur=node('GeometryNodeBlurAttribute','Mean of adjacent vertices',1,-411)
    blur.data_type='FLOAT_VECTOR';blur.inputs['Iterations'].default_value=1
    link(position.outputs[0],blur.inputs[0])
    change=node('ShaderNodeVectorMath','Corner relief',2,-336);change.operation='SUBTRACT'
    link(blur.outputs[0],change.inputs[0]);link(position.outputs[0],change.inputs[1])
    length=node('ShaderNodeVectorMath','Distance',3,-391);length.operation='LENGTH'
    direction=node('ShaderNodeVectorMath','Direction',3,-98);direction.operation='NORMALIZE'
    link(change.outputs[0],length.inputs[0]);link(change.outputs[0],direction.inputs[0])
    size=node('ShaderNodeMath','Partial smoothing',4,-347);size.operation='MULTIPLY'
    size.inputs[1].default_value=.643
    link(length.outputs['Value'],size.inputs[0])
    limit=node('ShaderNodeMath','Limit offset',5,-317);limit.operation='MINIMUM'
    link(size.outputs[0],limit.inputs[0]);limit.inputs[1].default_value=.000139
    move=node('ShaderNodeVectorMath','Bounded rounding',5,-91);move.operation='SCALE'
    link(direction.outputs[0],move.inputs[0]);link(limit.outputs[0],move.inputs['Scale'])
    apply=node('GeometryNodeSetPosition','Smooth silhouette',6,370)
    link(sub.outputs[0],apply.inputs[0]);link(move.outputs[0],apply.inputs['Offset'])
    shade=node('GeometryNodeSetShadeSmooth','Surface normals',7,365)
    shade.domain='FACE';shade.inputs['Shade Smooth'].default_value=True
    link(apply.outputs[0],shade.inputs[0])
    join=node('GeometryNodeJoinGeometry','Rejoin unchanged regions',8,367)
    link(shade.outputs[0],join.inputs[0]);link(gloss.outputs[0],join.inputs[0])
    # Keep the opaque volume of each haircut. In the native curves option,
    # skip only those separate, narrow ribbon islands now represented by
    # fibres. Tests verify that switching off the node restores every face.
    remainder=select.outputs[1]
    if replace_cards:
        island=node('GeometryNodeInputMeshIsland','Lock component',1,-992)
        lock_size=node('GeometryNodeAccumulateField','Points in lock',2,-992)
        lock_size.data_type='INT';lock_size.domain='POINT';lock_size.inputs['Value'].default_value=1
        link(island.outputs['Island Index'],lock_size.inputs['Group ID'])
        small=node('ShaderNodeMath','Only narrow locks',3,-980)
        small.operation='LESS_THAN';small.inputs[1].default_value=25.
        link(lock_size.outputs['Total'],small.inputs[0])
        hair=node('ShaderNodeMath','Scalp zone only',3,-1221)
        hair.operation='GREATER_THAN';hair.inputs[1].default_value=.879
        link(split.outputs[2],hair.inputs[0])
        cards=node('ShaderNodeMath','Matched hair ribbons',4,-971)
        cards.operation='MULTIPLY';link(small.outputs[0],cards.inputs[0]);link(hair.outputs[0],cards.inputs[1])
        skip=node('GeometryNodeDeleteGeometry','Retain cap under the fibres',6,-953)
        skip.domain='POINT';skip.mode='ALL'
        link(cards.outputs[0],skip.inputs['Selection']);link(remainder,skip.inputs[0])
        remainder=skip.outputs[0]
    if cloth:
        # Round the garment panels. A tighter displacement bound on
        # front-facing plackets preserves the fit of the hand-sewn details.
        textile=node('ShaderNodeMath','Textile zone',0,-1749)
        textile.operation='GREATER_THAN';textile.inputs[1].default_value=.505
        link(split.outputs[1],textile.inputs[0])
        divided=node('GeometryNodeSeparateGeometry','Cloth panels',1,-1589)
        divided.domain='FACE';link(remainder,divided.inputs[0])
        link(textile.outputs[0],divided.inputs['Selection'])
        merge=node('GeometryNodeMergeByDistance','Fabric seams',2,-1589)
        merge.inputs['Distance'].default_value=.000018
        link(divided.outputs[0],merge.inputs[0])
        sub=node('GeometryNodeSubdivisionSurface','Silhouette resolution',3,-1589)
        sub.inputs['Level'].default_value=1
        sub.inputs['Limit Surface'].default_value=True
        # Smooth the silhouettes of sleeves and trousers without moving the
        # placket. Use the original deformation weights for a soft boundary.
        local=[]
        for i,joint in enumerate(('fore','olecranon','upper','thigh','shin','kneecap')):
            for j,side in enumerate(('R','L')):
                name=joint+'.'+side
                g=node('GeometryNodeInputNamedAttribute',name,-7+2*j,-1650-i*197)
                g.data_type='FLOAT';g.inputs['Name'].default_value=name
                local.append(g.outputs[0])
        tier=0
        while len(local)>1:
            reduced=[]
            for j in range(0,len(local),2):
                if j+1==len(local):reduced.append(local[j]);continue
                total=node('ShaderNodeMath','Limb weights',tier-3,-1650-j*110)
                total.operation='ADD'
                link(local[j],total.inputs[0]);link(local[j+1],total.inputs[1]);reduced.append(total.outputs[0])
            local=reduced;tier+=1
        crease=node('ShaderNodeMath','Preserve placket and collar',1,-2130)
        crease.operation='SUBTRACT';crease.inputs[0].default_value=1.;crease.use_clamp=True
        link(local[0],crease.inputs[1]);link(crease.outputs[0],sub.inputs['Edge Crease'])
        if sub.inputs.get('Vertex Crease'):link(crease.outputs[0],sub.inputs['Vertex Crease'])
        radius=node('ShaderNodeMath','Relax garment folds',1,-2460)
        radius.operation='MULTIPLY';radius.inputs[1].default_value=.00052
        link(local[0],radius.inputs[0])
        relaxed=node('ShaderNodeMath','Limit tucks',2,-2430)
        relaxed.operation='MINIMUM';link(size.outputs[0],relaxed.inputs[0]);link(radius.outputs[0],relaxed.inputs[1])
        tuck=node('ShaderNodeVectorMath','Sleeve and trouser rounding',3,-2400);tuck.operation='SCALE'
        link(direction.outputs[0],tuck.inputs[0]);link(relaxed.outputs[0],tuck.inputs['Scale'])
        shape=node('GeometryNodeSetPosition','Draped outline',2,-1390)
        link(merge.outputs[0],shape.inputs[0]);link(tuck.outputs[0],shape.inputs['Offset'])
        link(shape.outputs[0],sub.inputs[0])
        normal=node('GeometryNodeInputNormal','Drape orientation',1,-1961)
        angles=node('ShaderNodeSeparateXYZ','Forward component',2,-1961)
        link(normal.outputs[0],angles.inputs[0])
        side=node('ShaderNodeMath','Facing',3,-1961);side.operation='ABSOLUTE'
        link(angles.outputs[1],side.inputs[0])
        width=node('ShaderNodeMath','Placket tolerance',4,-1934)
        width.operation='MULTIPLY_ADD'
        link(side.outputs[0],width.inputs[0])
        width.inputs[1].default_value=-.000247;width.inputs[2].default_value=.000323
        stop=node('ShaderNodeMath','Bounded cloth offset',5,-1951)
        stop.operation='MINIMUM';link(size.outputs[0],stop.inputs[0]);link(width.outputs[0],stop.inputs[1])
        shift=node('ShaderNodeVectorMath','Panel rounding',6,-1935);shift.operation='SCALE'
        link(direction.outputs[0],shift.inputs[0]);link(stop.outputs[0],shift.inputs['Scale'])
        setpos=node('GeometryNodeSetPosition','Follow current pose',6,-1552)
        link(sub.outputs[0],setpos.inputs[0]);link(shift.outputs[0],setpos.inputs['Offset'])
        smooth=node('GeometryNodeSetShadeSmooth','Garment normals',7,-1610)
        smooth.domain='FACE';smooth.inputs['Shade Smooth'].default_value=True
        link(setpos.outputs[0],smooth.inputs[0])
        link(smooth.outputs[0],join.inputs[0]);remainder=divided.outputs[1]
    link(remainder,join.inputs[0])
    link(join.outputs[0],target.inputs[0])
    return nt

def _collection(scene):
    return bpy.data.collections.get(scene.get('campus_portrait_layer',''))

def _switch(obj,enabled):
    if not obj or not len(obj.material_slots) or 'portrait_material' not in obj:return
    slot=obj.material_slots[0]
    if enabled and slot.material!=obj['portrait_material']:
        slot.link='OBJECT';slot.material=obj['portrait_material']
    elif not enabled and slot.material==obj['portrait_material']:
        slot.link=obj['portrait_source_link']
        if slot.link=='OBJECT':slot.material=obj['portrait_source_material']

def sync_visibility(scene,ids=None):
    """Call once after per-shot masking. Hair curves and fine meshes follow
    their actor's render visibility, including excluded layer collections.
    The optional IDs further restrict the visible detail to a shot list.
    """
    layer=_collection(scene)
    if not layer:return 0
    names=json.loads(layer['subjects'])
    selected=None if ids is None else set(ids)
    available=set()
    def walk(node):
        if node.exclude or node.collection.hide_render:return
        available.add(node.collection.name)
        for child in node.children:walk(child)
    walk(scene.view_layers[0].layer_collection)
    hidden={}
    for key,name in names.items():
        obj=bpy.data.objects.get(name)
        visible=(obj is not None and not obj.hide_render and (selected is None or int(key)-1 in selected))
        if visible:visible=any(c.name in available for c in obj.users_collection)
        hidden[int(key)]=not visible
        if obj:
            # A shot may deliberately isolate only some of the performers.
            # Return their original cards and shaders if the fibres are hidden.
            enabled=not layer.hide_render and (selected is None or int(key)-1 in selected)
            for tag in (ROUNDING,FOLD):
                mod=obj.modifiers.get(tag)
                if mod and mod.show_render!=enabled:mod.show_render=enabled
    for name in json.loads(layer['shaders']):
        obj=bpy.data.objects.get(name)
        if obj:_switch(obj,not layer.hide_render and (selected is None or int(obj['portrait_owner'])-1 in selected))
    for child in layer.objects:
        if 'portrait_actor' not in child:continue
        value=hidden.get(int(child['portrait_actor']),True)
        if child.hide_render!=value:child.hide_render=value
    return sum(not h for h in hidden.values())

def set_enabled(scene,enabled=True):
    """Switch the portrait overlay and object-local material overrides.
    No modifier is applied, and no callback is needed to open the result.
    """
    layer=_collection(scene)
    if not layer:return False
    for name in json.loads(layer['shaders']):
        obj=bpy.data.objects.get(name)
        _switch(obj,enabled)
    for name in json.loads(layer['subjects']).values():
        obj=bpy.data.objects.get(name)
        if not obj:continue
        for tag in (ROUNDING,FOLD):
            mod=obj.modifiers.get(tag)
            if mod:mod.show_viewport=mod.show_render=bool(enabled)
    layer.hide_render=layer.hide_viewport=not enabled
    if enabled:sync_visibility(scene)
    return True

def _features(value):
    allowed={'hair','brows','lashes','complexion','optics','nails','vellus','tailoring','enamel',
             'contour','tufts','combs','cloth'}
    if value=='all':return allowed
    use={v.strip() for v in value.split(',')} if isinstance(value,str) else set(value)
    if use-allowed:raise ValueError('Unknown portrait features '+str(sorted(use-allowed)))
    return use

def activate(scene,root,ids=None,*,density=1.,features='all'):
    """Build a native close-up collection. IDs are zero-based."""
    from cast import motion
    start=time.monotonic()
    if 'campus_portraits' in scene:return json.loads(scene['campus_portraits'])
    if not .1<=density<=2.5:raise ValueError('Use density from 0.1 to 2.5')
    selected=set(PRIMARY if ids is None else ids)
    bodies={int(ob.parent['campus_actor'])-1:ob for ob in scene.objects
            if ob.type=='MESH' and motion.ACTOR.match(ob.name) and ob.parent and 'campus_actor' in ob.parent}
    wanted=sorted(selected.intersection(bodies))
    if not wanted:raise ValueError('Bind the campus cast before adding the portrait layer.')
    features=_features(features)
    with np.load(Path(root)/'cast'/'motion.npz',allow_pickle=False) as src:
        meta=json.loads(src['header'].tobytes())
        codes={i:meta['actors'][i]['profile'] for i in wanted}
        templates=motion._profiles(src,meta,set(codes.values()))
    collection=bpy.data.collections.new(LAYER)
    scene.collection.children.link(collection)
    count=points=0
    glasses=_glasses() if 'optics' in features else None
    response=_response() if 'complexion' in features else None
    rounding=_contour({'combs','hair'}<=features,'cloth' in features) if 'contour' in features else None
    fold=_fold() if rounding and 'lashes' in features else None
    dyed={};assigned=[]
    for k,tpl in sorted(templates.items()):
        profile=meta['profiles'][k]
        actors=[i for i in wanted if codes[i]==k]
        parts=_segments(tpl)
        curves=[]
        for part,label,make in [('hair','Combed hair',_locks),('brows','Eyebrow fibres',_brows),
                                ('vellus','Fine facial hair',_vellus)]:
            if part not in features:continue
            rng=np.random.default_rng(k+1038+(981 if part=='brows' else 0))
            strands=make(tpl,parts,k,rng,density)
            if part=='hair':
                strands.extend(_crown(tpl,parts,k,rng,density))
                if 'tufts' in features:strands.extend(_tufts(tpl,parts,k,np.random.default_rng(9214+k),density))
            if not strands:continue
            name=label+' | '+profile
            data=_curve_data(name,strands,_hair(k,name,part))
            curves.append((label,data))
            count+=len(data.curves);points+=len(data.points)
        if 'optics' in features:
            ocular=_ocular(tpl,k,profile)
            wetline,eye_weights=_meniscus(tpl,profile)
            pins=_pins(tpl,k,profile)
        if 'enamel' in features:enamel=_enamel(tpl,k,profile)
        if 'lashes' in features:lashes,lash_weights=_lashes(tpl,parts,k,profile,fold is not None)
        if 'nails' in features:nails,nail_weights=_nails(tpl,k,profile)
        if 'tailoring' in features and k in _PLACKETS:buttons,dye_weights=_buttons(tpl,k,profile)
        if 'vellus' in features and k in MALE:stubble,root_weights=_stubble(tpl,k,profile,density)
        for i in actors:
            body=bodies[i];rig=body.parent
            if response:
                original=body.material_slots[0].material
                # Generated positions come from the unposed data, not the
                # current animation bounds of the armature modifier.
                if body.data.use_auto_texspace:
                    extent=tpl['points']
                    if len(body.data.vertices)!=len(extent):
                        extent=np.empty(3*len(body.data.vertices),np.float32)
                        body.data.vertices.foreach_get('co',extent)
                        extent=extent.reshape(-1,3)
                    box=(extent.min(0),extent.max(0))
                else:
                    c=np.asarray(body.data.texspace_location);r=np.asarray(body.data.texspace_size)
                    box=(c-r,c+r)
                key=(k,original,tuple(box[0]),tuple(box[1]))
                if key not in dyed:dyed[key]=_wardrobe(original,tpl,k,profile,response,box,{'brows','lashes'}<=features)
                _assign(body,dyed[key],i);assigned.append(body.name)
            if fold:
                relief=body.modifiers.new(FOLD,'NODES');relief.node_group=fold
                body.modifiers.move(len(body.modifiers)-1,0)
            if rounding:
                modifier=body.modifiers.new(ROUNDING,'NODES')
                modifier.node_group=rounding
            for label,data in curves:_link(data,collection,rig,label)
            if 'enamel' in features:_link(enamel,collection,rig,'Incisal edges')
            if 'vellus' in features and k in MALE:
                obj=_link(stubble,collection,rig,'Jaw stubble',None)
                _deform(obj,rig,meta['bones'],root_weights)
            if 'tailoring' in features and k in _PLACKETS:
                obj=_link(buttons,collection,rig,'Placket stitching',None)
                _deform(obj,rig,meta['bones'],dye_weights)
            if 'nails' in features:
                obj=_link(nails,collection,rig,'Nail plates',None)
                _deform(obj,rig,meta['bones'],nail_weights)
            if 'lashes' in features:
                obj=_link(lashes,collection,rig,'Lid lashes',None)
                _deform(obj,rig,meta['bones'],lash_weights)
            if 'optics' in features:
                edge=_link(wetline,collection,rig,'Tear meniscus',None)
                edge.visible_shadow=False
                _deform(edge,rig,meta['bones'],eye_weights)
                if pins is not None:_link(pins,collection,rig,'Hinge rivets')
                for child in body.children:
                    if child.name.startswith('Fitted spectacle lenses') and child.type=='MESH':
                        _assign(child,glasses,i);assigned.append(child.name)
                for j,data in enumerate(ocular):
                    obj=_link(data,collection,rig,'Tear film '+('R' if not j else 'L'),meta['bones'][21+j])
                    obj.visible_shadow=False
    unique={obj.data for obj in collection.objects if obj.type=='MESH'}
    live_strands=sum(len(obj.data.curves) for obj in collection.objects if obj.type=='CURVES')
    report={'actors':wanted,'profiles':len(templates),'objects':len(collection.objects),
            'density':float(density),'strands':count,'points':points,
            'strandInstances':live_strands,'meshes':len(unique),
            'meshVertices':sum(len(d.vertices) for d in unique),
            'meshFaces':sum(len(d.polygons) for d in unique)}
    scene['campus_portrait_layer']=collection.name
    collection['subjects']=json.dumps({i+1:bodies[i].name for i in wanted})
    collection['shaders']=json.dumps(assigned)
    report['features']=sorted(features)
    scene['campus_portraits']=json.dumps(report)
    sync_visibility(scene)
    bpy.context.view_layer.update()
    print('Portrait detail |',report,round(time.monotonic()-start,2),'seconds',flush=True)
    return report
