"""Secondary motion at the fountain and seven granite weirs. Requires Blender 4.5.

All geometry is metric. Water time runs at 0.42x playback. No Mantaflow cache,
animated maps from disk, or scripted frame callback is required. This is a
procedural jet/sheet model, not a pressure or flood simulation.
"""
import bpy, math
from math import sin, cos, pi, tau, sqrt
import numpy as np

FLOWS=[
   (32.275,.650,-.295,-.521,31.106,48.464,.940),
   (48.464,.937,-.520,-.971,48.464,56.491,.933),
   (56.491,.930,-.953,-1.437,56.491,64.450,.960),
   (64.450,.957,-1.419,-1.889,64.450,72.181,.940),
   (72.181,.937,-1.871,-2.357,72.181,85.18,.940),
   (85.180,.937,-2.339,-2.875,85.180,88.224,1.430),
   (88.224,1.427,-2.857,-3.485,88.224,90.44,1.490)]
DT=.42/24

class Flow:
    """Small wiring helper. Nodes are sorted by signal depth on completion."""
    def __init__(self,m):
        m.use_nodes=True
        self.m=m
        self.nt=m.node_tree
        self.nt.nodes.clear()
        self.nt.animation_data_clear()
        self.types={}
        self.b=self.node('BsdfPrincipled', 'Water · η 1.333')
        self.b.inputs['IOR'].default_value=1.333
        self.b.inputs['Specular IOR Level'].default_value=.547
        self.m.cycles.emission_sampling='NONE'
    def node(self,kind,label='',**kw):
        a=self.nt.nodes.new('ShaderNode'+kind)
        if label:a.label=label
        for k,v in kw.items():setattr(a,k,v)
        self.types[a]=kind
        return a
    def pin(self,v,p):
        if hasattr(v,'is_output'):self.nt.links.new(v,p)
        else:p.default_value=v
    def set(self,**kw):
        for pin,v in kw.items():self.pin(v,self.b.inputs[pin.replace('_',' ')])
    def time(self,scale=1):
        d=self.node('Value','Water · clock (s)').outputs[0]
        for f in [1,1441]:
            d.default_value=f*DT*scale;d.keyframe_insert('default_value',frame=f)
        return d
    def finish(self,signal=None):
        out=self.node('OutputMaterial')
        self.pin(signal if signal is not None else self.b.outputs[0],out.inputs[0])
        ranks={}
        def mark(n,k):
            if ranks.get(n,-1)>=k:return
            ranks[n]=k
            for pin in n.inputs:
                for l in pin.links:mark(l.from_node,k+1)
        mark(out,0)
        heights={}
        for n,k in ranks.items():
            n.location=(490-285*k,520-heights.get(k,0))
            heights[k]=heights.get(k,0)+{'BsdfPrincipled':980,'TexNoise':505,'TexVoronoi':570,
                 'TexCoord':301,'MapRange':295,'Math':172,'Value':130,'Attribute':241,
                 'SeparateXYZ':189,'CombineXYZ':169,'NewGeometry':351,'MixRGB':220,'VectorMath':241}.get(self.types[n],240)
        if self.nt.animation_data and self.nt.animation_data.action:
            for l in self.nt.animation_data.action.fcurves:
                for k in l.keyframe_points:k.interpolation='LINEAR'
                l.extrapolation='LINEAR'
    def op(self,op,a,b=0,c=None,tag='',clamp=False):
        n=self.node('Math',tag,operation=op)
        n.use_clamp=clamp
        self.pin(a,n.inputs[0]);self.pin(b,n.inputs[1])
        if c is not None:self.pin(c,n.inputs[2])
        return n.outputs[0]
    def add(self,a,b,tag=''):return self.op('ADD',a,b,tag=tag)
    def mul(self,a,b,tag=''):return self.op('MULTIPLY',a,b,tag=tag)
    def mad(self,a,b,c,tag='',clamp=False):return self.op('MULTIPLY_ADD',a,b,c,tag=tag,clamp=clamp)
    def remap(self,a,lo,hi,A=0.,B=1.,tag=''):
        n=self.node('MapRange',tag)
        for p,v in zip(n.inputs,[a,lo,hi,A,B]):self.pin(v,p)
        return n.outputs[0]
    def vec(self,x,y,z):
        n=self.node('CombineXYZ')
        for pin,v in zip(n.inputs,[x,y,z]):self.pin(v,pin)
        return n.outputs[0]
    def parts(self,v):
        n=self.node('SeparateXYZ');self.pin(v,n.inputs[0]);return tuple(n.outputs)
    def uv(self):
        return self.parts(self.node('TexCoord').outputs['UV'])[:2]
    def mix(self,t,a,b):
        n=self.node('MixRGB')
        for p,v in zip(n.inputs,[t,a,b]):self.pin(v,p)
        return n.outputs[0]
    def noise(self,xyz,k=1.,detail=2.71,r=.584,tag='',distort=None):
        n=self.node('TexNoise',tag)
        for v,f in zip((xyz,k,detail,r),('Vector','Scale','Detail','Roughness')):self.pin(v,n.inputs[f])
        if distort:n.inputs['Distortion'].default_value=distort
        return n.outputs['Fac']
    def bump(self,h,dist,strength=.45,norm=None):
        n=self.node('Bump')
        self.pin(h,n.inputs['Height'])
        self.pin(dist,n.inputs['Distance']);self.pin(strength,n.inputs['Strength'])
        if norm is not None:self.pin(norm,n.inputs['Normal'])
        return n.outputs[0]
    def attr(self,a):
        n=self.node('Attribute',a,attribute_name=a)
        return n.outputs['Fac']

def skin(o,x,y,z,U,V,rows):
    """Keep the object's parent, transform and shader. Use a rectilinear
    parameter grid with oriented quads and single-valued UVs for motion."""
    old=o.data
    m=old.materials[0]
    new=bpy.data.meshes.new(old.name+' · velocity grid')
    co=np.stack([x,y,z],1).astype('f4')
    n=len(co)//rows
    idx=np.arange((n-1)*rows).reshape(n-1,rows)[:,:-1].ravel()
    faces=np.stack((idx,idx+rows,idx+rows+1,idx+1),1)
    # +x downstream, passes across the stream in -y. Face skyward.
    faces=faces[:,::-1].copy().astype('i4')
    new.vertices.add(len(co));new.vertices.foreach_set('co',co.ravel())
    new.loops.add(faces.size);new.loops.foreach_set('vertex_index',faces.ravel())
    new.polygons.add(len(faces));new.polygons.foreach_set('loop_start',np.arange(len(faces),dtype='i4')*4)
    new.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    new.update(calc_edges=True)
    uv=new.uv_layers.new(name='UVMap')
    uv.data.foreach_set('uv',np.stack([U,V],1).astype('f4')[faces.ravel()].ravel())
    new.materials.append(m)
    o.data=new
    if not old.users:bpy.data.meshes.remove(old)
    o.shape_key_add(name='Basis')
    return co,m

def oscil(o,co,phase,angular,amp,number):
    """Travelling waves as a sin/cos basis pair. No position cache."""
    for f,w,name in [(np.sin,np.cos,'cos'),(np.cos,np.sin,'sin')]:
        key=o.shape_key_add(name='Wave %02d · %s'%(number,name),from_mix=False)
        key.slider_min=-1.
        key.data.foreach_set('co',(co+f(phase)[:,None]*amp).astype('f4').ravel())
        key.driver_add('value').driver.expression='%s(frame*%.10f)'%(name,-angular*DT)

def fill_nappe(o,flow,j):
    u,w,high,low=flow[:4]
    dt=sqrt(2.*(high-low)/9.81)
    n=41;rows=int(w*239)+1
    t=np.repeat(np.linspace(0.,1.,n),rows)
    lateral=np.tile(np.linspace(-w,w,rows),n)
    # Allow the thin film to draw inward as it leaves the crest. Small
    # variations in exit velocity turn to ridges in the falling sheet.
    q=lateral+.0051*np.sin(52.493*lateral+3.*t+j)+.00284*np.cos(172.412*lateral-6.*t+j*.72)
    slip=.926+.0211*np.sin(34.1*q+j)+.00934*np.sin(86.1*q)+.00671*np.cos(164.59*q+j)
    wrink=.00199*np.sin(52.517*q-3.12*t)+.0018*np.cos(186.123*q-6.543*t)
    # Overlap the crest with the upstream water. Never expose back faces
    # of the coping between two asynchronously moving surfaces.
    x=u+slip*t*dt+wrink*t-.029*np.exp(-t*19.)
    y=-lateral*(1.-.0076*t*t)
    z=high-(high-low)*t*t+wrink+.0063*np.exp(-t*7.)
    co,m=skin(o,x,y,z,lateral,1.-t,rows)
    for i,(fq,fr,a) in enumerate([(19.332,1.374,.0118),(51.113,3.27,.0071),
                            (-38.433,6.314,.0043),(122.641,7.476,.0027)]):
        om=fr*tau
        phase=fq*q+j*.13+om*t*dt+.57*np.sin(45.58*lateral+t*(i+1))
        amp=a*np.stack([t,np.full_like(t,.082),.116-.101*t],1)
        oscil(o,co,phase,om,amp,i+1)
    o['Drop · m']=high-low;o['Flight time · s']=dt;o['Exit velocity · m/s']=.926
    surface=Flow(m)
    f=surface
    l,v=f.uv()
    age=f.mad(v,-1.,1.,'Time of flight')
    clock=f.time()
    run=f.mad(clock,-1, f.mul(age,dt),'Advection · parcel age')
    origin=f.add(l,j*.143)
    curl=f.noise(f.vec(f.mul(origin,11.28),f.mul(run,5.894),f.mul(clock,.68)),tag='Shear')
    warp=f.mad(curl,.054,origin)
    long=f.noise(f.vec(f.mul(warp,22.618),f.mul(run,2.053),j),1.,2.1,.581,'Flutes')
    fast=f.noise(f.vec(f.mul(warp,61.74),f.mul(run,10.986),f.mul(clock,.43)),1.,2.7,.577,'Breakup')
    ripple=f.noise(f.vec(f.mul(warp,141.315),f.mul(run,27.377),j*.043),1.,1.88,.629,'Capillary motion')
    height=f.add(f.mad(long,.12,f.mul(fast,.61)),f.mul(ripple,.27))
    nm=f.bump(height,.017,.83)
    nm=f.bump(ripple,.012,.392,nm)
    foam=f.add(f.mad(long,.48,f.mul(fast,.636)),f.mad(ripple,.346,f.mul(age,.218)))
    air=f.remap(foam,.868,1.233,0,1.,'Entrained air')
    plumes=f.op('POWER',air,1.588)
    blend=f.mad(ripple,.71,plumes)
    emit=f.mad(blend,.41,f.mad(plumes,1.126,.006))
    f.set(Base_Color=f.mix(air,(.126,.155,.137,1),(.974,.988,1.,1)),
          Roughness=f.mad(air,.107,.037),
          Coat_Weight=.25,Coat_Roughness=.068,Coat_IOR=1.333,
          Transmission_Weight=f.mad(air,-.637,.821),
          Normal=nm,Coat_Normal=nm,Emission_Color=(.935,.966,1.,1.),
          Emission_Strength=emit,Alpha=f.remap(foam,.429,1.16,.227,.989))
    f.finish()

def fill_pool(o,flow,j):
    u,w,hi,low,x0,x1,hw=flow
    d=hi-low
    water=low+(.018 if j else .001)
    impact=u+.926*sqrt(2*d/9.81)
    # Keep a finer grid at the impact without subdividing still water.
    rows=int(196*hw)+1
    a,b=max(x0,impact-.201),min(x1,impact+1.13)
    steps=np.r_[np.linspace(x0,a,max(1,round((a-x0)/.079)),endpoint=False) if a>x0 else [],
           np.linspace(a,b,138,endpoint=False),np.linspace(b,x1,max(3,round((x1-b)/.071)))]
    x=np.repeat(steps,rows)
    v=np.tile(np.linspace(-hw,hw,rows),len(steps))
    r=x-impact
    # Exit disturbances appear at the same lateral phase as the falling sheet.
    lace=.0138*np.sin(34.1*v+j)+.00934*np.sin(86.1*v)+.0059*np.cos(164.59*v+j)
    q=r-lace
    jump=np.exp(-((q-.048)/.084)**2)
    rolloff=np.exp(-np.maximum(0.,q)*3.25)
    z=water+.014*jump-.0098*np.exp(-(q/.032)**2)+.0021*np.sin(8.7*v-17.933*x)
    co,m=skin(o,x,-v,z,x,1.-v,rows)
    for l,(wavelength,dx,dy,a) in enumerate([(.248,.961,.275,.00421),(.165,.878,-.486,.00311),
                  (.403,.266,.964,.00346),(.091,.996,-.064,.00591),(.042,.586,-.809,.00368)]):
        k=tau/wavelength
        # Dispersion relation with an effective hydraulic depth of 9 cm.
        om=sqrt((9.81*k+.000072*k**3)*math.tanh(.09*k))
        phi=k*(q*dx+v*dy)+.921*np.sin(35.76*v+10.*x)*rolloff+j*.872
        amp=a*((rolloff*(1.46 if l<3 else .97)+(.438 if l<3 else 0.))+2.*jump)
        shift=amp[:,None]*np.array([[.28*dx,-.28*dy,1.]])
        oscil(o,co,phi,om,shift,l+1)
    o['Streamwise datum · m']=impact
    f=Flow(m)
    U,V=f.uv()
    R=f.add(U,-impact,'Impact line')
    clock=f.time()
    discharge=f.mad(clock,-.43,R)
    curl=f.noise(f.vec(f.mul(V,6.11),f.mul(discharge,4.63),f.mul(clock,.427)),1.,3.1,.589,'Return eddies')
    q=f.mad(curl,.1473,f.add(V,-.0743))
    p=f.mad(curl,.136,f.add(discharge,-.068))
    field=f.vec(q,p,f.mul(clock,.346))
    foamy=f.noise(field,17.072,3.043,.621,'Connected bubbles')
    fizz=f.noise(field,127.483,1.74,.626,'Fine bubbles')
    e=f.node('TexVoronoi','Wet foam · rims')
    e.feature='DISTANCE_TO_EDGE'
    e.inputs['Scale'].default_value=84.271
    f.pin(field,e.inputs['Vector'])
    shells=f.remap(e.outputs['Distance'],.018,.156,1,0)
    lateral=f.remap(f.op('ABSOLUTE',f.add(V,-1)),w-.012,w+.056,1,0)
    up=f.remap(R,-.115,-.017)
    drop=f.remap(R,.036,.661,1,.0)
    edge=f.op('POWER',drop,1.89)
    energy=f.mul(f.mul(edge,lateral),up,'Hydraulic jump')
    source=f.mad(foamy,1.,f.mad(fizz,.79,f.mad(shells,.219,f.mul(curl,.43))))
    torn=f.remap(f.add(source,f.mul(energy,1.051)),1.723,2.446,0.,1.,'Strands of foam')
    opacity=f.mul(energy,.56)
    foam=f.mul(f.mad(torn,.94,opacity,clamp=True),up)
    sheet=f.noise(f.vec(V,f.mad(clock,-.267,R),f.mul(clock,.24)),4.123,2.719,.567,'Reflections')
    nm=f.bump(sheet,.033,.51)
    nm=f.bump(foamy,.0138,f.mad(energy,.64,.166),nm)
    nm=f.bump(fizz,.0043,f.mad(foam,.651,.047),nm)
    clarity=f.mix(sheet,(.043,.053,.032,1),(.128,.123,.078,1))
    eff=f.mad(f.mul(foam,f.mad(fizz,1.18,.341)),.562,.0)
    f.set(Base_Color=f.mix(foam,clarity,(.946,.954,.987,1)),
          Normal=nm,Coat_Normal=nm,
          Roughness=f.mad(foam,.219,.064),Coat_Roughness=.045,
          Specular_IOR_Level=.636,
          Transmission_Weight=f.mad(foam,-.223,.263),
          Coat_IOR=1.333,Coat_Weight=f.mad(foam,-.263,.298),
          Emission_Color=(.923,.962,.999,1),Emission_Strength=eff)
    f.finish()

def spout(m):
    f=Flow(m)
    u,v=f.uv()
    # Parameterise by nozzle fraction. Turbulence is carried upwards as the
    # stream decelerates. Additional roughness is confined to the free edge.
    clock=f.time()
    arg=f.mad(clock,-1.51,u,'Nozzle advection')
    phi=f.mul(v,tau)
    q=f.vec(f.op('COSINE',phi),f.op('SINE',phi),f.mul(arg,8.765))
    shaft=f.noise(q,.856,2.98,.583,'Entrained air')
    ripple=f.noise(q,3.491,2.416,.541,'Thinning edge')
    # A second moving disturbance avoids rigid translation of an entire column.
    atm=f.node('NewGeometry').outputs['Position']
    micro=f.noise(atm,131.7,1.7,.564)
    rim=f.node('LayerWeight').outputs['Facing']
    chalk=f.mad(shaft,.687,f.mad(ripple,.458,f.mul(rim,.09)))
    beam=f.remap(chalk,.351,.915,0,1)
    fade=f.remap(u,.153,.965,1.,.031)
    opacity=f.mad(beam,.723,f.mad(rim,.168,.214))
    nm=f.bump(shaft,.0157,.692)
    nm=f.bump(ripple,.0064,.61,nm)
    nm=f.bump(micro,.0038,.201,nm)
    fill=f.mad(f.op('POWER',beam,2.219),.937,f.mad(rim,.213,.024))
    f.set(Base_Color=f.mix(beam,(.207,.243,.268,1),(.963,.971,.983,1)),
          Roughness=f.mad(beam,.093,.031),Specular_IOR_Level=.624,Normal=nm,Coat_Normal=nm,
          Coat_IOR=1.333,Coat_Weight=.391,Coat_Roughness=.045,
          Alpha=f.mul(fade,opacity),Transmission_Weight=f.mad(beam,-.419,.726),
          Emission_Color=(.904,.948,1.,1.),Emission_Strength=fill)
    f.finish()

def gate(nt):
    """Convert instantaneous ellipsoids into velocity-aligned footprints.
    A finite interval per trajectory avoids streaks from wraparound at birth.
    The fractional opacity is stored before realisation for the surface shader.
    """
    nodes=nt.nodes
    wire=nt.links.new
    inst=next(n for n in nodes if n.bl_idname=='GeometryNodeInstanceOnPoints')
    geo=inst.inputs['Points'].links[0].from_socket
    speed=inst.inputs['Scale'].links[0].from_node
    direction=inst.inputs['Rotation'].links[0].from_node.inputs['Vector'].links[0].from_socket
    r=speed.inputs[0].links[0].from_socket
    rate=next(n for n in nodes if n.bl_idname=='GeometryNodeInputNamedAttribute' and n.inputs['Name'].default_value=='rate')
    def node(t,x,y,label=''):
        n=nodes.new(t);n.location=(x,y);n.label=label;return n
    def op(fn,a,b,x,y,tag=''):
        n=node('ShaderNodeMath',x,y,tag);n.operation=fn
        for v,p in zip([a,b],n.inputs):
            if hasattr(v,'is_output'):wire(v,p)
            else:p.default_value=v
        return n.outputs[0]
    vel=node('ShaderNodeVectorMath',858,-1213,'dP/du');vel.operation='LENGTH'
    wire(direction,vel.inputs[0])
    magnitude=op('MULTIPLY',vel.outputs['Value'],rate.outputs['Attribute'],1072,-1172,'Speed · m/s')
    extra=op('MULTIPLY',magnitude,.00673,1271,-1046,'Exposure · 116° half interval')
    drift=op('ADD',r,extra,1498,-922,'Oriented half length')
    ratio=op('DIVIDE',r,drift,1681,-1014,'Flux per projected area')
    soft=op('POWER',ratio,.712,1891,-939,'Shutter coverage')
    save=node('GeometryNodeStoreNamedAttribute',1494,657,'Velocity filter')
    save.data_type='FLOAT';save.domain='POINT'
    save.inputs['Name'].default_value='jet_coverage'
    wire(geo,save.inputs['Geometry']);wire(soft,save.inputs['Value'])
    wire(save.outputs['Geometry'],inst.inputs['Points'])
    wire(drift,speed.inputs['Z'])
    inst.location.x=1777
    speed.location=(1756,-376)
    # The droplets are close to pixel size. 20 smooth triangles give stable
    # highlights while keeping the editable node rig light enough for scrub.
    n=next(n for n in nodes if n.bl_idname=='GeometryNodeMeshIcoSphere')
    n.inputs['Subdivisions'].default_value=1
    # Remove the disconnected velocity surrogate after routing the speed.
    def reachable(n,b):
        if n in b:return
        b.add(n)
        for p in n.inputs:
            for l in p.links:reachable(l.from_node,b)
    keep=set()
    reachable(next(n for n in nodes if n.type=='GROUP_OUTPUT'),keep)
    for n in list(nodes):
        if n not in keep:nodes.remove(n)
    # Keep the motion graph readable at editing scale.
    for n in nodes:
        if n.type=='REALIZE_INSTANCES':n.location.x=2057
        if n.type=='GROUP_OUTPUT':n.location.x=2331
    nt['Shutter · degrees']=116.3


def beads(m):
    """Transparent attenuation and an explicitly integrated forward lobe.

    At this scale there are often tens of water-air interfaces per pixel.
    Use a thin single-scattering approximation for flying drops. The larger
    connected sheets still use the full reflective/transmissive shader.
    """
    f=Flow(m)
    a=f.attr('jet_coverage')
    n=f.attr('jet_fraction')
    ir=f.attr('jet_albedo')
    geo=f.node('NewGeometry','Projected radius')
    dot=f.node('VectorMath',operation='DOT_PRODUCT')
    f.pin(geo.outputs['Incoming'],dot.inputs[0]);f.pin(geo.outputs['Normal'],dot.inputs[1])
    incidence=f.op('ABSOLUTE',dot.outputs['Value'])
    front=f.mad(geo.outputs['Backfacing'],-1.,1.)
    taper=f.remap(incidence,.05,.903,.013,1.04)
    phase=f.mul(taper,front)
    weight=f.mul(phase,f.mul(f.mad(a,.944,.022),n))
    trans=f.node('BsdfTransparent')
    f.pin(f.mad(weight,-.823,1.,clamp=True),trans.inputs['Color'])
    # Coverage-corrected single scattering and small intermittent caustics.
    # Solar flicker is tied to parcel identity and the changing incidence.
    tick=f.time()
    twinkle=f.op('SINE',f.mad(ir,586.63,f.mul(tick,45.644)))
    response=f.mad(twinkle,.17,f.mul(ir,.83))
    glare=f.op('POWER',f.remap(response,.629,.989),4.)
    body=f.mad(f.op('POWER',ir,2.38),1.931,f.mad(twinkle,.16,.273))
    air=f.mad(glare,10.77,body)
    luminance=f.mul(f.mad(incidence,-.522,1.362),air)
    emit=f.node('Emission','Forward scatter')
    emit.inputs[0].default_value=(.931,.976,1.,1)
    f.pin(f.mul(weight,luminance),emit.inputs[1])
    output=f.node('AddShader')
    f.pin(trans.outputs[0],output.inputs[0]);f.pin(emit.outputs[0],output.inputs[1])
    f.nt.nodes.remove(f.b)
    f.finish(output.outputs[0])
def jets(objects):
    nt=objects[0].modifiers[0].node_group
    m=objects[0].data.materials[0]
    beads(m);gate(nt)
    for o in objects:
        me=o.data
        size=len(me.vertices)
        cascade=o.name.startswith('Cascade')
        rng=np.random.default_rng(32321+size)
        def get(a):
            p=np.empty(size,dtype='f4');me.attributes[a].data.foreach_get('value',p);return p
        def setv(a,v):
            attr=me.attributes.get(a) or me.attributes.new(a,'FLOAT','POINT')
            attr.data.foreach_set('value',v.astype('f4'))
        v=get('diameter_m')
        H=get('height4')*.25
        D=np.hypot(get('de'),get('dn'))
        fan=(H>1.4)&(D>1.64)&(get('fall')<-.23)
        low=H<.26
        # Log-normal diameters. A sparse population of larger drops carries
        # light through the narrow high-frequency, subpixel part of the spray.
        scale=np.where(low,.00291,np.where(fan,.00328,.00356))
        d=np.clip(rng.lognormal(np.log(scale),.467),.00124,.01082)
        size0=d*.829+np.minimum(v,.011)*.171
        ir=rng.random(size)
        alpha=rng.uniform(.562,1.228,size)*np.where(low,1.11,np.where(fan,1.31,1.0))
        setv('diameter_m',size0)
        setv('jet_albedo',ir)
        setv('jet_fraction',alpha)
        o.visible_shadow=False;o.visible_diffuse=False
        o['Aperture sweep']='Velocity ellipsoid · 116° at 24 fps'
        o['Median drop · mm']=float(1000*np.median(size0))
        o['p95 drop · mm']=float(1000*np.percentile(size0,95))

def install(scene):
    if scene.get('campus_hydraulics'):return
    droplets=list(bpy.data.collections['Fountain spray • droplets'].objects)
    assert sum(len(o.data.vertices) for o in droplets)==68151
    outlet=next(o for o in droplets if o.name.startswith('Academic Fountain'))
    scatter=impact_plus(outlet)
    stone=next(o for o in scene.objects if o.name.startswith('Fountain • rain on granite'))
    granite(scatter,stone.data.materials[0])
    jets(droplets)
    used=set()
    order=lambda x:float(x.data.vertices[0].co.x)
    objects=list(scene.objects)
    levels=sorted((o for o in objects if o.name.startswith('Brook • level ')),key=order)
    spills=sorted((o for o in objects if o.name.startswith('Spill • aerated sheet')),key=order)
    assert len(spills)==len(levels)==len(FLOWS)
    for i,(o,p,flow) in enumerate(zip(spills,levels,FLOWS)):
        assert abs(order(o)-flow[0])<.015 and abs(order(p)-flow[4])<.015
        fill_nappe(o,flow,i);fill_pool(p,flow,i)
        o.visible_shadow=False
    for o in objects:
        if o.name.startswith('Fountain • pressurized'):
            discharge(o)
            o.visible_shadow=False
            for m in o.data.materials:
                if m in used:continue
                spout(m)
                used.add(m)
    assert used
    scene['campus_hydraulics']='Seven moving overfalls · separated hydraulic jumps · Cycles'
    print(scene['campus_hydraulics'],len(spills),len(levels),len(used),flush=True)

def discharge(o):
    """Volume and entrainment waves on coherent liquid sections.
    The radius contracts at takeoff and unravels visibly before breakup.
    """
    m=o.data
    xyz=np.empty(len(m.vertices)*3,dtype='f4');m.vertices.foreach_get('co',xyz);xyz=xyz.reshape(-1,3)
    edges=np.empty(len(m.loops),dtype='i4')
    uv=np.empty(len(m.loops)*2,dtype='f4')
    m.loops.foreach_get('vertex_index',edges);m.uv_layers.active.data.foreach_get('uv',uv)
    coords=np.zeros((len(xyz),2),'f4')
    coords[edges]=uv.reshape(-1,2)
    u,v=coords.T
    # The centre bunch is fed by smaller tubes in a circle. Side nozzles
    # each feed a five-jet fan. They must not be collapsed into the bunch.
    radial=np.hypot(*xyz[:,:2].T)
    main=o.parent and o.parent.name.startswith('Academic Fountain')
    k=(radial<1.017) if main else np.zeros(len(u),dtype=bool)
    if main:
        # Taper the crown a little. This avoids evenly spaced straight fingers.
        xyz[k,:2]*=(.931-.403*u[k])[:,None]
        m.vertices.foreach_set('co',xyz.ravel())
    phi=v*tau
    x,y,z=xyz.T
    # Each tube has a slightly different local phase. Use smooth periodic
    # bases at the longitudinal seam so vertices never split.
    phase=tau*(x*.63+y*.561)
    spin=np.where(k,.57,.556) if main else np.full_like(u,.592)
    source=np.where(k,1.,.297) if main else np.full_like(u,.57)
    o.shape_key_add(name='Basis')
    for i,(h,a,b,p) in enumerate([(1.438,.0333,.79,.61),(3.677,.0264,-.561,.93),
                  (7.836,.0183,.762,-.36),(13.136,.0107,-.962,-.641)]):
        om=h*tau
        e=(np.minimum(1.,u/0.126)**2)*(.127+.873*u)
        amp=e*source*a
        arg=om*spin*u+phase*(.66+i*.21)+.62*np.sin(4.2*u+.831*i)
        vec=np.stack([a0*amp for a0 in (b+.37*np.cos(phi),p+.37*np.sin(phi),.761*np.sin(phi*2.+u*7.165))],1)
        oscil(o,xyz,arg,om,vec,1+i)
    o['Harmonics · Hz']='1.438, 3.677, 7.836, 13.136'

def impact_plus(o):
    """Sample the true terminal footprint of the primary streams.
    Allocate a finer shower of secondary rebounds to high-flux regions.
    """
    old=o.data;N=len(old.vertices)
    rng=np.random.default_rng(652117)
    d={}
    for key in ('phase','rate','height4','de','dn','fall','diameter_m'):
        a=np.empty(N,dtype='f4')
        old.attributes[key].data.foreach_get('value',a)
        d[key]=a
    co=np.empty(3*N,dtype='f4')
    old.vertices.foreach_get('co',co);co=co.reshape(-1,3).astype('f8')
    age=d['phase'];flight=.42/d['rate']
    jump=np.stack([d['de'],d['dn']],1)
    orig=co[:,:2]-age[:,None]*jump
    alt=co[:,2]-age*(d['height4']*(1-age)+d['fall'])
    # Wind carries the atomised part towards the east. Keep the side fans
    # attached to their actual nozzles and tighten only the rising core.
    center=np.linalg.norm(orig,axis=1)<.27
    c=jump[center]
    c[:,0]-=.055*flight[center]**2
    c*=np.clip(.73+.264*rng.normal(.0,1.,size=len(c)),.31,1.44)[:,None]
    c[:,0]+=.055*flight[center]**2
    jump[center]=c
    # Match the final height to either the bronze cowl or the curved granite.
    impact=orig+jump
    r=np.linalg.norm(impact,axis=1)
    h=np.maximum(.211+.02576*r*r,np.interp(r,[0,.236,.46,.731],[.378,.378,.318,.222]))
    h=np.where(r<.215,.211,h)
    delta=h-alt
    apex=np.maximum(.001,d['height4']*.25+d['fall']*.5)
    T=np.sqrt(2.*apex/9.81)+np.sqrt(2.*np.maximum(.001,apex-delta)/9.81)
    d['rate']=.42/T
    d['height4']=4.905*T*T
    d['de'],d['dn']=jump.T
    d['fall']=delta
    co[:,:2]=orig+age[:,None]*jump
    co[:,2]=alt+age*(d['height4']*(1-age)+delta)
    # Suppress deep interior seeds at the buried hub. Rebound is concentrated
    # at actual crown slots and on the four small catchment areas of the fans.
    hits=np.flatnonzero((r>.436)&(r<2.34)&(apex>1.22))
    count=13240
    repeats=rng.choice(hits,size=count,replace=True)
    base=impact[repeats]+rng.normal(size=(count,2))*.087
    a=np.linalg.norm(base,axis=1)
    z0=np.maximum(.213+.02576*a*a,np.interp(a,[.21,.46,.714],[.384,.328,.227]))
    radius=np.minimum(.613,rng.gamma(1.76,.084,count))
    ang=rng.uniform(-pi,pi,count)
    delta=np.stack([np.cos(ang),np.sin(ang)],1)*radius[:,None]+.055*base
    b=np.linalg.norm(base+delta,axis=1)
    z1=np.maximum(.211+.02576*b*b,np.interp(b,[.21,.46,.714],[.378,.318,.218]))
    h=np.minimum(.216,rng.exponential(.027,count)+.0038)
    H=np.maximum(z1-z0,.0)+h
    T=np.sqrt(2.*H/9.81)+np.sqrt(2.*(H+z0-z1)/9.81)
    t=rng.random(count);fall=z1-z0
    apex4=4.905*T*T
    extra=np.concatenate([base+t[:,None]*delta,(z0+t*(apex4*(1-t)+fall))[:,None]],1)
    for key,x in zip(('phase','rate','height4','de','dn','fall','diameter_m'),
                    (t,.42/T,apex4,*delta.T,fall,rng.uniform(.0018,.0047,count))):
        d[key]=np.concatenate([d[key],x])
    mesh=bpy.data.meshes.new('Academic Fountain · velocity parcels')
    mesh.vertices.add(N+count)
    mesh.vertices.foreach_set('co',np.concatenate([co,extra],axis=0).astype('f4').ravel())
    mesh.update()
    for key,v in d.items():
        mesh.attributes.new(key,'FLOAT','POINT').data.foreach_set('value',v.astype('f4'))
    mesh.materials.append(old.materials[0])
    o.data=mesh
    if not old.users:bpy.data.meshes.remove(old)
    o['Drop count']=N+count
    o['Drop count · secondary']=count
    return impact[hits]

def granite(hits,mat):
    """Splat locations onto the actual bowl. Two length scales cover the
    immediate impact patch and the thinner flowing water around it."""
    res=512;diam=6.4
    pix=np.rint((hits/diam+.5)*res).astype(int)
    density=np.zeros((res,res))
    np.add.at(density,(pix[:,1],pix[:,0]),1.)
    freq=np.fft.fftfreq(res)*tau*res/diam
    f2=freq[:,None]**2+freq[None,:]**2
    Q=np.fft.fft2(density)
    blur=lambda sigma:np.fft.ifft2(Q*np.exp(-.5*sigma**2*f2)).real
    k0=blur(.105)*.81+blur(.295)*.19
    strength=np.clip(1.-np.exp(-1.589*k0),0,1).astype('f4')
    rgba=np.repeat(strength[...,None],4,axis=2);rgba[:,:,3]=1
    image=bpy.data.images.new('Splash map · predicted terminal flux',width=res,height=res)
    image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(rgba.ravel());image.pack()
    tree=mat.node_tree
    add=tree.nodes.new;wire=tree.links.new
    b=tree.nodes.get('Principled BSDF')
    col=b.inputs['Base Color']
    v=col.links[0].from_socket
    def n(t,x,y):
        node=add('ShaderNode'+t);node.location=(x,y);return node
    tex=n('TexCoord',-2752,1831)
    tr=n('VectorMath',-2496,1831);tr.operation='MULTIPLY_ADD'
    wire(tex.outputs['Object'],tr.inputs[0])
    tr.inputs[1].default_value=(1./diam,1./diam,0.)
    tr.inputs[2].default_value=(.5,.5,0.)
    map0=n('TexImage',-2192,1922);map0.extension='EXTEND';map0.image=image
    wire(tr.outputs[0],map0.inputs[0])
    grain=n('TexNoise',-2271,1495);grain.noise_dimensions='4D'
    wire(tex.outputs['Object'],grain.inputs[0]);grain.inputs['Scale'].default_value=75.616
    grain.inputs['Roughness'].default_value=.695
    for f in [1,1441]:
        grain.inputs['W'].default_value=f*DT*5.35
        grain.inputs['W'].keyframe_insert('default_value',frame=f)
    edge=n('MapRange',-1833,1398)
    for p,q in zip(edge.inputs[1:5],[.43,.726,.017,.97]):p.default_value=q
    wire(grain.outputs[0],edge.inputs[0])
    zone=n('Math',-1468,1738);zone.operation='MULTIPLY'
    wire(map0.outputs[0],zone.inputs[0]);wire(edge.outputs[0],zone.inputs[1])
    foam=n('MixRGB',-968,1696)
    wire(zone.outputs[0],foam.inputs[0]);wire(v,foam.inputs[1]);foam.inputs[2].default_value=(.94,.964,1.,1.)
    wire(foam.outputs[0],col)
    b.inputs['Emission Color'].default_value=(.646,.706,.779,1)
    wire(zone.outputs[0],b.inputs['Emission Strength'])
    mat.cycles.emission_sampling='NONE'
