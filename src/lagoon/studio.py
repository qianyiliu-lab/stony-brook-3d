"""Editable water optics for Cycles. Coordinates x, north and height in metres."""
import bpy,math
import numpy as np

def wake(size=768):
    # A normal-height stamp in the swimmer's own metre frame. A pair of diverging
    # wave trains and attenuating transverse ripples leave a V-shaped wake.
    y,x=np.mgrid[:size*2,:size].astype(np.float32)
    y=y/float(size*2)*5.85-.754;x=x/float(size)*2.924-1.462
    def fade(a,b,t):
        v=np.clip((t-a)/(b-a),0.,1.)
        return v*v*(3-2*v)
    k=abs(x)
    rho=np.hypot(1.527*x,y-.027)
    arc=np.hypot(1.753*x,y+.018)
    q=arc-.246+.0027*np.cos(109.*x-1.8*np.sin(154.*y))
    bow=np.exp(-np.square(q/.052))*fade(.16,-.13,y)
    train=np.sin((q-.114)*69.1-.44*np.cos(61.*x))*np.exp(-np.square((q-.051)/.079))*fade(.19,-.117,y)
    d=k-.124-.337*y
    e=fade(-.179,.156,y)*np.exp(-np.maximum(y,.0)*.872)
    phase=47.3*d+1.83*np.sin(1.47*y)+.202*np.sin(y*24.+x*47.)
    flank=(np.sin(phase)+.173*np.cos(2.432*phase-12.*x))*np.exp(-np.square(d/(.137+.066*np.clip(y,0,3))))*e
    wake=np.cos((rho-.018*np.sin(12*x))*39.1)*e*fade(.01,-.091,d)
    surround=np.exp(-np.square((rho-.221)/.094))
    bubble=(np.cos(231.*rho+6.1*np.sin(x*56.)+np.sin(y*146.))+.693*np.sin(269.*x-148.81*y))*surround
    mask=fade(-.75,-.44,y)*fade(5.068,4.41,y)*fade(1.453,1.211,k)
    h=np.clip(.5+(.439*bow+.069*train+.156*flank+.085*wake+.021* bubble)*mask,0,1).astype('f4')
    rgba=np.repeat(h[...,None],4,axis=2);rgba[:,:,3]=1
    img=bpy.data.images.new('Roth • travelling ripple field',width=size,height=2*size,float_buffer=False,alpha=False)
    img.colorspace_settings.name='Non-Color';img.pixels.foreach_set(rgba.ravel());img.pack()
    return img

def water(scene,work,root):
    flock=[o for o in scene.objects if o.name.startswith(('Roth drake ','Roth hen ','Roth goose '))]
    assert len(flock)==11
    from lagoon.align import apply as sync
    sync(scene)
    from lagoon.beads import apply as hang
    hang(scene,root)
    img=wake()
    from lagoon.meniscus import apply as meniscus
    meniscus(scene,root,img,flock)
    def link(a,b):return nt.links.new(a,b)
    def node(t,x,y):
        n=nt.nodes.new('ShaderNode'+t);n.location=(x,y);return n
    def constant(v,value):
        for l in list(v.links):nt.links.remove(l)
        v.default_value=value
    def noise(scale,W,x,y,pos,rough=.59):
        n=node('TexNoise',x,y);n.noise_dimensions='4D'
        n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=3.4
        n.inputs['Roughness'].default_value=rough
        link(pos,n.inputs[0])
        for f in (1,1441):
            n.inputs['W'].default_value=(f-1)*W/24
            n.inputs['W'].keyframe_insert('default_value',frame=f)
        return n.outputs[0]
    def wet(b,signal,amount,distance,x=-320,y=-1060):
        a=node('Bump',x,y)
        a.inputs['Strength'].default_value=amount;a.inputs['Distance'].default_value=distance
        link(signal,a.inputs['Height'])
        if b.inputs['Normal'].is_linked:link(b.inputs['Normal'].links[0].from_socket,a.inputs['Normal'])
        link(a.outputs[0],b.inputs['Normal'])
    def mapto(f,a,k,l,h,x,y):
        s=node('MapRange',x,y)
        link(f,s.inputs[0])
        for t,v in zip(s.inputs[1:5],(a,k,l,h)):t.default_value=v
        return s.outputs[0]
    def calc(op,f,g,x,y):
        s=node('Math',x,y);s.operation=op
        for pin,val in zip(s.inputs,(f,g)):
            if hasattr(val,'is_output'):link(val,pin)
            else:pin.default_value=val
        return s.outputs[0]
    def still(xyz,freq,x,y):
        tex=node('TexNoise',x,y)
        link(xyz,tex.inputs['Vector'])
        tex.inputs['Scale'].default_value=freq;tex.inputs['Detail'].default_value=3.73
        tex.inputs['Roughness'].default_value=.659
        return tex.outputs['Fac']
    def stain(shadow,k,x,y,color=None):
        link0=b.inputs['Base Color']
        old=link0.links[0].from_socket if link0.is_linked else link0.default_value
        n=node('MixRGB',x,y)
        if color is None:
            n.blend_type='MULTIPLY';n.inputs[0].default_value=k;link(shadow,n.inputs[2])
        else:
            n.blend_type='MIX';link(shadow,n.inputs[0]);n.inputs[2].default_value=color
        if hasattr(old,'is_output'):link(old,n.inputs[1])
        else:n.inputs[1].default_value=old
        link(n.outputs[0],link0)
    def level(b,v,xyz):
        b.inputs['IOR'].default_value=1.333
        constant(b.inputs['Roughness'],.063 if v=='roth' else .092)
        constant(b.inputs['Metallic'],0.)
        b.inputs['Specular IOR Level'].default_value=.74
        b.inputs['Coat Weight'].default_value=.177;b.inputs['Coat Roughness'].default_value=.068
        b.inputs['Transmission Weight'].default_value=.057 if v=='roth' else .092
        n=noise(2.61 if v=='roth' else 5.388,.436,-1140,-701,xyz)
        wet(b,n,.341 if v!='wang' else .161,.021 if v=='roth' else .026)
        wet(b,noise(21.,1.262,-1119,-1404,xyz),.278 if v=='roth' else .119 if v=='brook' else .057,.012,-1,-1229)
    for m in list(bpy.data.materials):
        if not m.use_nodes:continue
        nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
        if not b:continue
        name=m.name
        if name.startswith(('Roth • olive water','Brook • level','Wang • reflecting pool','Wang • plaza fountain pool','Spill • aerated sheet','Fountain • pressurized','Wang • fountain jets','Wang • splash crowns','Fountain • rain on granite','Granite • flamed face','Weir • split granite','Wing • overlapping','Contour plumage','Mallard drake','Canada goose','Mallard hen')):
            xyz=node('NewGeometry',-1554,-811).outputs['Position']
            if name.startswith('Roth • olive'):
                level(b,'roth',xyz)
                constant(b.inputs['Base Color'],(.025,.035,.012,1))
                stack=[]
                for i,o in enumerate(flock):
                    y=-1712-i*241
                    inv=node('TexCoord',-2056,y);inv.object=o;inv.label=o.name
                    a=node('VectorMath',-1834,y);a.operation='MULTIPLY_ADD'
                    link(inv.outputs['Object'],a.inputs[0])
                    size=1.42 if 'goose' in o.name else 1.
                    a.inputs[1].default_value=(1./(2.924*size),1./(5.85*size),0.)
                    a.inputs[2].default_value=(.5,.754/5.85,0.)
                    stamp=node('TexImage',-1603,y);stamp.image=img;stamp.extension='EXTEND'
                    link(a.outputs[0],stamp.inputs[0])
                    stack.append(stamp.outputs[0])
                j=0
                while len(stack)>1:
                    next_=[]
                    for k in range(0,len(stack),2):
                        if k==len(stack)-1:next_.append(stack[k]);continue
                        a=node('Math',-1222+213*j,-1767-int((k+.5)*241*(2**j)))
                        a.operation='ADD';link(stack[k],a.inputs[0]);link(stack[k+1],a.inputs[1]);next_.append(a.outputs[0])
                    stack=next_;j+=1
                wet(b,stack[0],.438,.0368,227,-1518)
            elif name.startswith(('Wang • reflecting','Wang • plaza fountain pool','Brook •')):
                level(b,'wang' if name.startswith('Wang • reflecting') else 'brook',xyz)
                if name.startswith('Wang'):constant(b.inputs['Base Color'],(.028,.061,.066,1))
                if name.startswith('Brook'):
                    constant(b.inputs['Base Color'],(.124,.106,.057,1))
                    m.diffuse_color=(.137,.112,.073,1)
            elif name.startswith(('Fountain • pressurized','Spill •','Wang •')):
                spill=name.startswith('Spill')
                b.inputs['IOR'].default_value=1.333
                constant(b.inputs['Metallic'],0.)
                constant(b.inputs['Alpha'],.85 if spill else .638)
                if name.startswith('Fountain • pressurized'):
                    uv=node('TexCoord',-2284,-1522)
                    sep=node('SeparateXYZ',-2041,-1522)
                    link(uv.outputs['UV'],sep.inputs[0])
                    alpha=mapto(sep.outputs[0],.142,.992,.853,.037,-925,-1820)
                    foam=noise(53.43,6.821,-1661,-1471,xyz,.694)
                    var=mapto(foam,.246,.729,.48,1.37,-1258,-1447)
                    link(calc('MULTIPLY',alpha,var,-511,-1542),b.inputs['Alpha'])
                constant(b.inputs['Roughness'],.1)
                b.inputs['Transmission Weight'].default_value=.466 if spill else .354
                b.inputs['Specular IOR Level'].default_value=.683
                v=node('VectorMath',-1274,-820);v.operation='MULTIPLY'
                v.inputs[1].default_value=(2.47,2.47,.77)
                link(xyz,v.inputs[0])
                wet(b,noise(18.72,4.98,-942,-808,v.outputs[0]),.453,.017)
            elif name.startswith('Fountain • rain'):
                # A thin film follows the concave stone surface. The basin is
                # continuously drained, so no level glass disc covers the bed.
                center=node('VectorMath',-2298,-1748);center.operation='DISTANCE'
                link(xyz,center.inputs[0]);center.inputs[1].default_value=(117.88,-41.98,.054)
                dry=mapto(center.outputs['Value'],1.221,4.245,.0,.85,-1801,-1803)
                run=still(xyz,4.297,-2113,-2221)
                patches=mapto(run,.253,.767,-.312,.261,-1766,-2241)
                rub=calc('ADD',dry,patches,-1438,-1879)
                coverage=mapto(rub,.0,.913,.844,.158,-1060,-1932)
                link(coverage,b.inputs['Coat Weight'])
                link(mapto(rub,.11,1.04,.116,.584,-1055,-2283),b.inputs['Roughness'])
                link(mapto(rub,.174,.967,.048,.341,-828,-1921),b.inputs['Coat Roughness'])
                b.inputs['Coat IOR'].default_value=1.333
                b.inputs['Metallic'].default_value=0.
                spray0=noise(19.68,1.683,-1526,-880,xyz)
                wet(b,spray0,.141,.004)
                wet(b,still(xyz,123.,-1418,-2543),.313,.002,-491,-2578)
                stain(mapto(run,.309,.701,.608,1.191,-941,-2731),.77,-364,-2807)
            elif name.startswith(('Weir • split granite','Granite • flamed face')):
                # Chiselled stone. Voids and mineral speckles are independent
                # of the low-frequency changes in roughness and seam staining.
                local=still(xyz,6.051,-1917,-1239)
                grit=still(xyz,93.384,-1917,-1728)
                fissure=still(xyz,32.16,-1917,-2134)
                tint=mapto(grit,.33,.74,.469,1.291,-1388,-1643)
                stain(tint,.844,-982,-1655)
                salt=calc('MULTIPLY',mapto(fissure,.529,.741,0.,1.,-1429,-2099),
                          mapto(local,.512,.816,.0,.79,-1431,-1292),-1052,-2024)
                stain(salt,.576,-639,-2013,(.126,.105,.077,1.))
                stain(mapto(local,.241,.74,.744,1.141,-987,-1262),.78,-308,-2042)
                wet(b,fissure,.339,.009,-711,-2376)
                wet(b,grit,.427,.0026,-382,-2443)
                link(mapto(local,.18,.861,.409,.826,-827,-2540),b.inputs['Roughness'])
            else:
                b.inputs['Sheen Weight'].default_value=.129
                b.inputs['Specular IOR Level'].default_value=.277
                b.inputs['Sheen Roughness'].default_value=.53
                if name.startswith('Wing'):
                    tex=next((n for n in nt.nodes if n.type=='TEX_IMAGE'),None)
                    if tex:wet(b,tex.outputs[0],.376,.00064)
                if name.startswith(('Mallard drake','Contour plumage • drake')):
                    # Dark-green head feathers are structurally coloured. At
                    # grazing incidence the blue layer dominates the shorter barbs.
                    base=b.inputs['Base Color'].links[0].from_socket
                    split=node('SeparateColor',-2002,-1931)
                    link(base,split.inputs[0])
                    red=node('Math',-1749,-1726);red.operation='MULTIPLY'
                    link(split.outputs[0],red.inputs[0]);red.inputs[1].default_value=1.72
                    mask=node('Math',-1515,-1822);mask.operation='SUBTRACT'
                    link(split.outputs[1],mask.inputs[0]);link(red.outputs[0],mask.inputs[1])
                    ramp=node('MapRange',-1271,-1851)
                    link(mask.outputs[0],ramp.inputs[0])
                    ramp.inputs['From Min'].default_value=.003;ramp.inputs['From Max'].default_value=.032
                    angle=node('LayerWeight',-1682,-2274);angle.inputs['Blend'].default_value=.377
                    tint=node('MixRGB',-1435,-2322)
                    link(angle.outputs['Facing'],tint.inputs[0]);tint.inputs[1].default_value=(.751,1.751,1.018,1)
                    tint.inputs[2].default_value=(.713,.913,1.327,1)
                    mix=node('MixRGB',-916,-2117);mix.blend_type='MULTIPLY'
                    link(ramp.outputs[0],mix.inputs[0]);link(base,mix.inputs[1]);link(tint.outputs[0],mix.inputs[2])
                    link(mix.outputs[0],b.inputs['Base Color'])
                    shine=node('Math',-668,-1816);shine.operation='MULTIPLY_ADD'
                    link(ramp.outputs[0],shine.inputs[0]);shine.inputs[1].default_value=-.097;shine.inputs[2].default_value=.821
                    link(shine.outputs[0],b.inputs['Roughness'])
                    b.inputs['Coat Weight'].default_value=.011
                    b.inputs['Coat Roughness'].default_value=.243
                    b.inputs['Sheen Weight'].default_value=.074
                    # Microstructure must follow the bird during motion. Use
                    # object texture coordinates, not world-space noise.
                    local=node('TexCoord',-2125,-2681).outputs['Object']
                    grain=still(local,612.,-1862,-2671)
                    wet(b,grain,.382,.00063,-132,-2694)
                    stain(mapto(grain,.198,.834,.491,1.365,-1361,-2713),.812,-577,-2281)
            if nt.animation_data and nt.animation_data.action:
                for fc in nt.animation_data.action.fcurves:
                    for k in fc.keyframe_points:k.interpolation='LINEAR'
    scene.frame_start=1;scene.frame_end=1440
    scene['animated_birds']=len(flock)
    scene.frame_set(1)
