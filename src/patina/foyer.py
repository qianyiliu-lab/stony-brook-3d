"""Optical layers in metres, for the Staller room and neighbouring public spaces."""
import math,bpy
def finish(scene,root):
    cache={}
    def node(kind,x,y):
        o=nt.nodes.new('ShaderNode'+kind);o.location=(x,y);return o
    def plug(pos,a):
        if hasattr(a,'is_output'):nt.links.new(a,pos)
        else:pos.default_value=a
    def mathop(op,a,c,x=-1140,y=-2440,clip=False):
        q=node('Math',x,y);q.operation=op;q.use_clamp=clip
        plug(q.inputs[0],a);plug(q.inputs[1],c);return q.outputs[0]
    def rangeof(f,left,right,low,high,x=-873,y=-1992):
        o=node('MapRange',x,y)
        for socket,input in zip(o.inputs,(f,left,right,low,high)):plug(socket,input)
        return o.outputs[0]
    def tint(factor,k=1.,blend='MULTIPLY'):
        base=b.inputs['Base Color'];o=node('MixRGB',-289,-1956);o.blend_type=blend
        plug(o.inputs[0],k);plug(o.inputs[1],base.links[0].from_socket if base.is_linked else base.default_value)
        plug(o.inputs[2],factor);plug(base,o.outputs[0])
    def fluctuations(base,scale,direction,dims,detail=2.33,y=-2927):
        v=node('VectorRotate',-2691,y);v.rotation_type='Z_AXIS'
        plug(v.inputs['Vector'],base);plug(v.inputs['Angle'],direction)
        m=node('VectorMath',-2449,y);m.operation='MULTIPLY'
        plug(m.inputs[0],v.outputs[0]);plug(m.inputs[1],dims)
        t=node('TexNoise',-2140,y);plug(t.inputs['Vector'],m.outputs[0])
        plug(t.inputs['Scale'],scale);plug(t.inputs['Detail'],detail)
        return t.outputs[0]
    def height(f,depth,s):
        n=node('Bump',-340,-2715)
        plug(n.inputs['Distance'],depth);plug(n.inputs['Strength'],s);plug(n.inputs['Height'],f)
        if b.inputs['Normal'].is_linked:plug(n.inputs['Normal'],b.inputs['Normal'].links[0].from_socket)
        plug(b.inputs['Normal'],n.outputs[0])
    def enamel(weight,rough,tint=None):
        plug(b.inputs['Coat Weight'],weight);plug(b.inputs['Coat Roughness'],rough)
        if tint:plug(b.inputs['Coat Tint'],tint)
        plug(b.inputs['Coat IOR'],1.472)
    def scan(name,uv,kind='Rough'):
        path=name+'-'+kind+'-2k.jpg'
        if path not in cache:
            im=bpy.data.images.load(str(root/'patina/scans'/path),check_existing=True)
            im.name='Poly Haven • '+path
            im.colorspace_settings.name='Non-Color' if kind!='Diffuse' else 'sRGB'
            if not im.packed_file:im.pack()
            cache[path]=im
        t=node('TexImage',-2137,-2364);t.image=cache[path];t.extension='REPEAT'
        plug(t.inputs[0],uv);return t.outputs[0]
    def normal(name,uv,k):
        n=node('NormalMap',-989,-2895);plug(n.inputs['Color'],scan(name,uv,'nor_gl'))
        plug(n.inputs['Strength'],k);plug(b.inputs['Normal'],n.outputs[0])
    def fleck(p,freq,stretch,mask,direction=.157):
        # Very small directional, disconnected depressions where lacquer is abraded.
        hair=fluctuations(p,freq,direction,stretch,1.37,-3362)
        return mathop('MULTIPLY',rangeof(hair,.691,.765,0.,1.),rangeof(mask,.497,.687,0,1))
    changed=0
    for mat in list(bpy.data.materials):
        if not mat.name.startswith(('Staller • ','Melville • ')) or not mat.use_nodes:continue
        nt=mat.node_tree;b=nt.nodes.get('Principled BSDF')
        if not b:continue
        name=mat.name.lower()
        if mat.get('foyer finish'):continue
        def uv():return node('TexCoord',-2931,-2281).outputs['UV']
        def position():return node('NewGeometry',-2992,-2713).outputs['Position']
        if 'glazed tile' in name:
            t=uv();p=position()
            # Glaze worn away over the recessed grout; retain the physical
            # hand-made undulation near the edges of each quarry tile.
            rough=scan('terracotta_floor_tiles',t)
            mortar=rangeof(rough,.81,.907,0.,1.)
            normal('terracotta_floor_tiles',t,.296)
            soil=fluctuations(p,2.74,.157,(1.4,1.,2.),4.92)
            rub=fluctuations(p,19.73,.534,(1.25,.17,1.),3.61,-2453)
            scratches=fleck(p,159.2,(3.2,.108,1.),soil,1.078)
            shine=mathop('ADD',rangeof(soil,.303,.739,.167,.275),mathop('MULTIPLY',.074,rub))
            loss=mathop('ADD',mathop('MULTIPLY',mortar,.521),mathop('MULTIPLY',scratches,.13))
            plug(b.inputs['Roughness'],mathop('ADD',shine,loss))
            enamel(rangeof(mortar,0,1,.464,.038),mathop('ADD',rangeof(soil,.245,.769,.102,.206),loss))
            height(soil,.0019,.263);height(scratches,.000112,.293)
            tint(rangeof(soil,.204,.758,.623,1.121))
            tint((.541,.456,.349,1),mathop('MULTIPLY',mortar,.182),'MIX')
        elif 'honed stair stone' in name:
            p=position()
            coarse=fluctuations(p,4.784,.157,(.485,1.664,1.),5.293)
            flaws=fluctuations(p,156,.157,(1.01,1.,1.),2.12,-2333)
            tint(rangeof(coarse,.131,.861,.682,1.146))
            tint(rangeof(flaws,.271,.423,.411,1.))
            # Nosing wear is strongest near the centre of the run.
            d=node('SeparateXYZ',-2118,-2111)
            q=node('VectorRotate',-2532,-3730);q.rotation_type='Z_AXIS'
            plug(q.inputs['Vector'],p);plug(q.inputs['Angle'],.157);plug(d.inputs[0],q.outputs[0])
            u=mathop('SUBTRACT',d.outputs[0],93*math.cos(.157)-46*math.sin(.157)+30.58)
            dist=mathop('MULTIPLY',u,u)
            edge=rangeof(dist,2.36,4.98,0.,1.)
            tint(rangeof(edge,0,1,1.,.753))
            r=mathop('ADD',rangeof(coarse,.214,.771,.287,.419),mathop('MULTIPLY',edge,.19))
            plug(b.inputs['Roughness'],r);height(flaws,.00077,.316);enamel(.1,.228)
        elif 'maple stage boards' in name or 'oiled walnut' in name:
            deck='maple' in name;t=uv();p=position()
            asset='oak_veneer_03' if deck else 'natural_walnut_veneer'
            normal(asset,t,.542 if deck else .365)
            grain=scan(asset,t)
            stain=fluctuations(p,5.32,.157,(.461,1.709,1.54),3.146)
            rub=fleck(p,46.54,(.0832,2.,1.),stain,.314)
            rough=mathop('ADD',rangeof(grain,.39 if deck else .539,.709 if deck else .821,.188,.429),mathop('MULTIPLY',rub,.219))
            plug(b.inputs['Roughness'],rough)
            enamel(.364 if deck else .19,rangeof(rough,.2,.545,.118,.336))
            t1=rangeof(grain,.398 if deck else .54,.653 if deck else .839,1.13,.63)
            tint(t1,.722);tint(rangeof(stain,.117,.782,.754,1.109))
            height(grain,.000729,.287);height(rub,.000226,.324)
        elif any(q in name for q in ('satin channel letters','oiled rail','abrasive nosing','blackened steel','upholstery welt')):
            p=position();abrasive='nosing' in name
            local=fluctuations(p,13.89,.157,(1.12,.887,1.),4.314)
            grain=fluctuations(p,234,.157,(.193,1.071,1.76),2.671,-2384)
            scuff=fleck(p,151.,(1.,.137,1.95),local,2.18)
            width=.086 if 'oiled rail' in name else .239
            r=mathop('ADD',rangeof(local,.167,.793,width,width+.276),mathop('MULTIPLY',scuff,.149))
            plug(b.inputs['Roughness'],.768 if abrasive else r)
            if 'oiled rail' in name:enamel(.183,.097)
            tint(rangeof(local,.243,.867,.648,1.238))
            tint(rangeof(grain,.236,.678,.38,1.34),.75 if abrasive else .285)
            height(grain,.00057 if abrasive else .000104,.329 if abrasive else .234)
        elif 'weatherproof powder coat' in name or 'steel park bench' in name:
            surface=position()
            runoff=fluctuations(surface,12.62,.157,(1.812,1.42,.135),3.633)
            pores=fluctuations(surface,286.22,.157,(1.098,1.,1.),2.27,-2316)
            tint(rangeof(runoff,.27,.734,.849,1.062))
            enamel(.264,.215)
            plug(b.inputs['Roughness'],rangeof(pores,.18,.84,.244,.551))
            height(pores,.000091,.442)
        elif any(key in name for key in ('site concrete','retaining concrete','flamed cap','weathered seat')):
            # Physical pours. Mineral aggregate is warmer than the efflorescing
            # salt runs. Damp catches in the narrow recesses and tie holes.
            p=position();t=uv()
            fluted='retaining concrete' in name
            horizontal='site concrete' in name or 'flamed cap' in name
            texture='granite_tile_03' if 'flamed cap' in name else 'concrete_floor_01'
            normal(texture,t,.48 if horizontal else .62)
            diffuse=scan(texture,t,'Diffuse')
            weather=fluctuations(p,1.92,.157,(1.13,.81,.957),4.88)
            weep=fluctuations(p,7.88,.157,(1.1,1.,.13 if fluted else .42),4.146)
            pits=fluctuations(p,126.05,.157,(1.12,1.,1.12),2.42)
            sweep=fluctuations(p,212.4,.157,(.071,1.,.45) if horizontal else (1.,1.,.073),1.71)
            rough=rangeof(weather,.262,.775,.498,.79)
            flaw=mathop('MULTIPLY',rangeof(pits,.637,.738,0.,1.),rangeof(weep,.29,.613,.5,1.))
            rub=mathop('ADD',rough,mathop('MULTIPLY',sweep,.088))
            plug(b.inputs['Roughness'],rub)
            plug(b.inputs['Specular IOR Level'],.394)
            tint(rangeof(diffuse,.079,.357,.715,1.181),.74)
            tint(rangeof(weather,.2,.79,.681,1.213))
            tint(rangeof(weep,.257,.824,.626 if fluted else .85,1.131))
            tint((.194,.151,.109,1.),mathop('MULTIPLY',flaw,.756),'MIX')
            tint(rangeof(pits,.291,.672,.714,1.217))
            height(diffuse,.0051,.528);height(sweep,.000434,.31)
            height(mathop('SUBTRACT',1.,flaw),.00213,.51)
            if fluted:height(weep,.006,.381)
        elif 'ficus leaf' in name:
            p=position();d=node('SeparateXYZ',-2331,-2229);plug(d.inputs[0],uv())
            across=mathop('ABSOLUTE',mathop('SUBTRACT',d.outputs[1],.5),0.)
            mid=rangeof(across,.0,.021,1.,0.)
            wax=fluctuations(p,18.1,.157,(1.,1.,1.),3.13)
            tint((.246,.406,.068,1),mathop('MULTIPLY',mid,.377),'MIX')
            tint(rangeof(wax,.127,.876,.442,1.31))
            enamel(.16,.154)
            plug(b.inputs['Roughness'],rangeof(wax,.259,.742,.215,.463))
            height(mid,.000245,.368)
            tr=node('BsdfTranslucent',148,-967)
            plug(tr.inputs['Color'],b.inputs['Base Color'].links[0].from_socket)
            mix=node('MixShader',409,-501);plug(mix.inputs[0],.295)
            plug(mix.inputs[1],b.outputs[0]);plug(mix.inputs[2],tr.outputs[0])
            output=next(m for m in nt.nodes if m.type=='OUTPUT_MATERIAL')
            plug(output.inputs['Surface'],mix.outputs[0])
        elif 'ficus bark' in name or 'potting medium' in name:
            p=position();lines=fluctuations(p,145,.157,(1.25,1.25,.113),3.123)
            tint(rangeof(lines,.211,.721,.365,1.397))
            height(lines,.0029,.573)
        else:continue
        changed+=1;mat['foyer finish']=True
    scene['Venue microfinish count']=changed
    print('Foyer and concert deck',changed,'surfaces',flush=True)
