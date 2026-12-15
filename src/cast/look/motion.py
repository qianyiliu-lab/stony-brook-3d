"""Native Blender animation for the site's clothed campus actors.

This module runs once during scene authoring. The resulting .blend contains
ordinary editable armatures, skin groups, keyframes and NLA clips. It does not
need an add-on, a frame handler or an installed Python environment at playback.
"""
from __future__ import annotations
import json
import re
from pathlib import Path
from time import perf_counter
import bpy
import numpy as np
from mathutils import Matrix, Vector

ACTOR=re.compile(r'^(?:Student|Faculty)\s+([0-9]+)\s+/\s+(\w+)')
LINEAR=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
FREE=bpy.types.Keyframe.bl_rna.properties['handle_left_type'].enum_items['FREE'].value


def _profiles(src,meta,profiles):
    templates={}
    for k in profiles:
        prefix='profile'+str(k)+'_'
        points=src[prefix+'p'].astype(np.float32)/14000
        norms=src[prefix+'n'].astype(np.float32)/127
        norms/=np.maximum(.00001,np.linalg.norm(norms,axis=1,keepdims=True))
        templates[k]=dict(rest=src['joints'][k],points=points,normals=norms,
                          weights=src[prefix+'w'],tri=src[prefix+'t'],bag=src[prefix+'bag'],maps={},
                          tint=src[prefix+'tint'] if prefix+'tint' in src else None)
    return templates


def _rigs(scene,collection,meta,profiles):
    """Create one shared rest skeleton per body shape with anatomically oriented bones."""
    context=bpy.context
    old_active=context.view_layer.objects.active
    previous=list(context.selected_objects)
    for ob in previous:ob.select_set(False)
    # All prototypes can be edited in a single session, even in a large campus.
    for k,template in profiles.items():
        arm=bpy.data.armatures.new('Campus | '+meta['profiles'][k])
        temp=bpy.data.objects.new('Rig template '+str(k),arm)
        collection.objects.link(temp)
        arm.display_type='STICK'
        temp.select_set(True)
        context.view_layer.objects.active=temp
        template.update(arm=arm,temp=temp)
    bpy.ops.object.mode_set(mode='EDIT')
    try:
        for k,tpl in profiles.items():
            rest=tpl['rest']
            arm=tpl['arm']
            collection_names=['Body','Face','Hands','Bend corrections']
            families=[arm.collections.new(s) for s in collection_names]
            chain={0:1,1:2,2:3,3:4,5:6,6:7,8:9,9:10,10:26,11:12,12:13,14:15,15:16,16:31}
            made=[]
            for i,name in enumerate(meta['bones']):
                b=arm.edit_bones.new(name)
                head=rest[i]
                if i in chain:tail=rest[chain[i]]
                elif i==4:tail=head+[0,-.006,.118]
                elif i in (7,13):tail=head+[0,-.147,-.042]
                elif 17<=i<21:tail=head+[0,-.018,.008 if i<19 else -.008]
                elif i in (21,22):tail=head+[0,-.032,0]
                elif i==23:tail=head+[0,-.068,-.045]
                elif i>=34:tail=head+(rest[meta['parents'][i]]-head)*.157
                else:
                    sel=(tpl['weights'][0,:,0]==i)&(tpl['weights'][1,:,0]>205)
                    tail=tpl['points'][sel].mean(0) if sel.any() else head+[0,-.047,0]
                    tail=head+1.48*(tail-head)
                b.head=Vector(head);b.tail=Vector(tail)
                if i:b.parent=made[meta['parents'][i]]
                b.use_connect=False;b.use_deform=True
                if b.length<.0004:raise ValueError('Empty bone '+name)
                families[0 if i<17 else 1 if i<24 else 2 if i<34 else 3].assign(b)
                made.append(b)
    finally:
        bpy.ops.object.mode_set(mode='OBJECT')
    for tpl in profiles.values():
        arm=tpl['arm']
        tpl['axes']=np.asarray([arm.bones[name].matrix_local.to_3x3() for name in meta['bones']],np.float32)
        bpy.data.objects.remove(tpl.pop('temp'),do_unlink=True)
    for ob in previous:ob.select_set(True)
    context.view_layer.objects.active=old_active


def _matching(geometry,tpl,unpacked):
    """Map each imported glTF point to the source. Bagless chairs omit loose faces."""
    tri=tpl['tri']
    if unpacked:tri=tri[~tpl['bag']]
    if len(geometry.loops)!=tri.size:
        raise ValueError(f'Body topology changed on {geometry.name}. Reimport the current GLB.')
    indices=np.empty(tri.size,dtype=np.int32)
    geometry.loops.foreach_get('vertex_index',indices)
    by_vertex=np.full(len(geometry.vertices),-1,dtype=np.int32)
    by_vertex[indices]=tri.ravel()
    if not np.array_equal(by_vertex[indices],tri.ravel()):
        raise ValueError('Changed vertex winding in '+geometry.name)
    if by_vertex.min()<0:
        missing=by_vertex<0
        if len(by_vertex)!=len(tpl['points']):raise ValueError('Unmatched body points')
        by_vertex[missing]=np.flatnonzero(missing)
    key=(len(by_vertex),bool(unpacked))
    cached=tpl['maps'].get(key)
    if cached is not None and np.array_equal(cached[0],by_vertex):return cached
    normals=tpl['normals'][by_vertex].tolist()
    verts=tpl['points'][by_vertex].ravel()
    bones,weight=tpl['weights'][:,by_vertex]
    group=(bones.astype(np.int32)*256+weight).ravel()
    keep=np.flatnonzero(weight.ravel())
    order=keep[np.argsort(group[keep])]
    ids=group[order]
    starts=np.flatnonzero(np.r_[True,ids[:-1]!=ids[1:],True])
    batches=[]
    for a,b in zip(starts,starts[1:]):
        keybone=int(ids[a])
        batches.append((keybone>>8,(keybone&255)/255,(order[a:b]//4).tolist()))
    tpl['maps'][key]=by_vertex,verts,normals,batches
    return tpl['maps'][key]


MASK='Dressed portrait zones'
def mark_mesh(body,tint):
    """Store four independent normalized masks without splitting the skinned mesh."""
    if len(body.data.vertices)!=len(tint):
        raise ValueError('Wrong portrait point count for '+body.name)
    table=np.zeros((256,4),np.float32)
    table[0,0]=1
    table[[1,5,6,14,16,18,19,20,21,22],1]=.913
    table[2,1]=.592
    table[[3,13],2]=1.
    table[[11,12],2]=.52
    table[10,3]=1.
    table[[9,15,17],3]=.34
    attr=body.data.color_attributes.get(MASK)
    previous=body.data.color_attributes.active_color
    if not attr:attr=body.data.color_attributes.new(name=MASK,type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',table[tint].ravel())
    if previous is not None:body.data.color_attributes.active_color=previous

def studio(material):
    if material.get('dressed_portrait'):return
    nt=material.node_tree
    p=next(node for node in nt.nodes if node.type=='BSDF_PRINCIPLED')
    def make(name,title,x,y):
        n=nt.nodes.new(name);n.label=title;n.location=(x,y)
        return n
    def link(sock,slot):
        nt.links.new(sock,slot)
    def gain(sock,value,name,x,y):
        n=make('ShaderNodeMath',name,x,y);n.operation='MULTIPLY'
        link(sock,n.inputs[0]);n.inputs[1].default_value=value
        return n.outputs[0]
    def add(a,b,name,x,y):
        n=make('ShaderNodeMath',name,x,y);n.operation='ADD'
        link(a,n.inputs[0]);link(b,n.inputs[1]);return n.outputs[0]
    # Place these controls below the retained importer nodes so their wiring is
    # independently editable. Point-domain colour channels receive linear values.
    tag=make('ShaderNodeAttribute','Skin • cloth • hair • cornea',-1370,-1068)
    tag.attribute_name=MASK
    split=make('ShaderNodeSeparateColor','Portrait masks',-1140,-1068)
    link(tag.outputs[0],split.inputs[0])
    skin,cloth,hair=split.outputs[:3]
    wet=tag.outputs['Alpha']
    # Burley is robust on an open clothed character with intentionally removed
    # covered surfaces. Distances are in metres. Keep fine normals and freckles.
    p.subsurface_method='BURLEY'
    p.inputs['Subsurface Radius'].default_value=(1.0,.424,.256)
    p.inputs['Subsurface Scale'].default_value=.00142
    link(gain(skin,.398,'Dermal scatter',-728,-912),p.inputs['Subsurface Weight'])
    # The thin pigmented brow roots and lashes have no skin or satin response.
    # A single tint prevents a transparent atlas texel from blooming white.
    brow=make('ShaderNodeMath','Brow and eyelash pigment',-915,-1717)
    brow.operation='COMPARE';brow.inputs[1].default_value=.52;brow.inputs[2].default_value=.043
    link(hair,brow.inputs[0])
    if p.inputs['Base Color'].is_linked:
        base=p.inputs['Base Color'].links[0].from_socket
        tint=make('ShaderNodeMixRGB','Matte brow roots',-357,-789)
        tint.inputs[2].default_value=(.038,.021,.013,1)
        link(gain(brow.outputs[0],.847,'Brow tint',-614,-840),tint.inputs[0])
        link(base,tint.inputs[1]);link(tint.outputs[0],p.inputs['Base Color'])
    fibre=gain(hair,-.212,'Diffuse hair',-865,-1938)
    region=gain(brow.outputs[0],-.209,'Dull lash',-686,-2027)
    atten=add(fibre,region,'Specular attenuation',-506,-1973)
    spec=make('ShaderNodeMath','Region reflectance',-316,-1993)
    spec.operation='ADD';spec.inputs[0].default_value=.374
    link(atten,spec.inputs[1]);link(spec.outputs[0],p.inputs['Specular IOR Level'])
    p.inputs['IOR'].default_value=1.424
    link(gain(wet,.689,'Wet cornea',-719,-1105),p.inputs['Coat Weight'])
    p.inputs['Coat IOR'].default_value=1.378
    p.inputs['Coat Roughness'].default_value=.117
    a=gain(cloth,.097,'Cotton fibres',-919,-1285)
    b=gain(hair,.049,'Flyaway light',-919,-1468)
    link(add(a,b,'Fibre rim',-644,-1314),p.inputs['Sheen Weight'])
    p.inputs['Sheen Roughness'].default_value=.683
    p.inputs['Sheen Tint'].default_value=(.628,.561,.439,1)
    if 'Anisotropic' in p.inputs:
        link(gain(hair,.486,'Strand anisotropy',-425,-1544),p.inputs['Anisotropic'])
    if 'Tangent' in p.inputs:
        tang=make('ShaderNodeTangent','UV comb direction',-428,-1749)
        tang.direction_type='UV_MAP'
        link(tang.outputs[0],p.inputs['Tangent'])
    material['dressed_portrait']=1

def optics(material):
    # Single-sided optical shells represent thin coated lenses. Fresnel
    # reflection against a fully transparent pane avoids a veil of diffuse light.
    if material.get('coated_lens'):return
    material.use_nodes=True
    nt=material.node_tree;link=nt.links.new
    out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
    clear=nt.nodes.new('ShaderNodeBsdfTransparent');clear.location=(-230,270)
    clear.inputs['Color'].default_value=(.989,.995,.998,1.)
    glossy=nt.nodes.new('ShaderNodeBsdfAnisotropic');glossy.location=(-230,55)
    glossy.inputs['Color'].default_value=(.744,.831,.901,1.)
    glossy.inputs['Roughness'].default_value=.063
    reflect=nt.nodes.new('ShaderNodeFresnel');reflect.location=(-497,454)
    reflect.inputs['IOR'].default_value=1.439
    ar=nt.nodes.new('ShaderNodeMath');ar.operation='MULTIPLY';ar.label='Anti-reflective film'
    ar.inputs[1].default_value=.387;ar.location=(-230,476)
    mix=nt.nodes.new('ShaderNodeMixShader');mix.location=(36,309)
    link(reflect.outputs[0],ar.inputs[0]);link(ar.outputs[0],mix.inputs[0])
    link(clear.outputs[0],mix.inputs[1]);link(glossy.outputs[0],mix.inputs[2])
    link(mix.outputs[0],out.inputs['Surface'])
    material['coated_lens']=1


def _bind(body,rig,tpl,row,names):
    if body.data.users>1:body.data=body.data.copy()
    data=body.data
    by_vertex,verts,normals,batches=_matching(data,tpl,row['unpacked'])
    if tpl.get('tint') is not None:
        mark_mesh(body,tpl['tint'][by_vertex])
        studio(body.data.materials[0])
    data.vertices.foreach_set('co',verts)
    data.update()
    data.normals_split_custom_set_from_vertices(normals)
    body.vertex_groups.clear()
    groups=[body.vertex_groups.new(name=name) for name in names]
    for bone,amount,ids in batches:
        groups[bone].add(ids,amount,'REPLACE')
    # Relative pose is in metres, before per-character height scaling.
    body.parent=rig;body.matrix_parent_inverse=Matrix.Identity(4)
    body.location=(0,0,0);body.rotation_mode='QUATERNION';body.rotation_quaternion=(1,0,0,0)
    body.scale=(1,1,1)
    mod=body.modifiers.new('Fitted clothing and body','ARMATURE')
    mod.object=rig;mod.use_deform_preserve_volume=False
    mod.use_bone_envelopes=False;mod.use_vertex_groups=True
    for lens in body.children:
        if not lens.name.startswith('Fitted spectacle lenses') or lens.type!='MESH':continue
        if lens.data.users>1:lens.data=lens.data.copy()
        lens.data.transform(Matrix.Translation(Vector(tpl['rest'][4])))
        lens.matrix_parent_inverse=Matrix.Identity(4)
        lens.matrix_basis=Matrix.Identity(4)
        lens.vertex_groups.clear()
        head=lens.vertex_groups.new(name=names[4])
        head.add(list(range(len(lens.data.vertices))),1.,'REPLACE')
        modifier=lens.modifiers.new('Head tracking','ARMATURE')
        modifier.object=rig;modifier.use_vertex_groups=True;modifier.use_bone_envelopes=False
        lens.visible_shadow=False
        if lens.data.materials:optics(lens.data.materials[0])


def _curve(action,path,index,group,frames,values):
    fc=action.fcurves.new(path,index=index,action_group=group)
    fc.auto_smoothing='NONE'
    pts=fc.keyframe_points
    n=len(frames);pts.add(n)
    coords=np.empty((n,2),np.float32)
    coords[:,0]=frames;coords[:,1]=values
    coords=coords.ravel()
    pts.foreach_set('co',coords)
    # Linear reconstruction does not use Bezier handles. Keep them at each key,
    # so editor handles cannot overshoot the sampled shoe and wrist contacts.
    pts.foreach_set('interpolation',np.full(n,LINEAR,np.int32))
    for side in ['left','right']:
        pts.foreach_set('handle_'+side+'_type',np.full(n,FREE,np.int32))
        pts.foreach_set('handle_'+side,coords)
    fc.update()
    return n


class Motion:
    def __init__(self,source,meta,scene,library):
        self.meta=meta
        self.names=meta['bones'];self.B=len(self.names)
        self.scene=scene;self.library=library
        self.initial=source['base'];self.samples=source['values']
        self.frames=source['frames'].astype(np.float32)
        self.tracks={}
        for actor,tgt,chan,start,count,mask in source['tracks']:
            self.tracks.setdefault(int(actor),[]).append((int(tgt),int(chan),int(start),int(count),int(mask)))
        self.statistics=dict(actors=0,walkers=0,props=0,actions=0,curves=0,keys=0,examples=0)
        self.clips=[]
        self.rate=scene.render.fps/scene.render.fps_base/meta['fps']
        self.anchor=scene.frame_start

    def _local(self,src,target,rotation,profile):
        # C = O^-1 R O. In quaternion form only the imaginary vector changes basis.
        if target>=self.B:return src
        orient=self.library[profile]['axes'][target]
        dst=src.copy()
        if rotation:dst[...,1:]=src[...,1:]@orient
        else:dst[...,:3]=src[...,:3]@orient
        return dst

    def _add(self,action,path,index,group,t,v):
        self.statistics['curves']+=1
        self.statistics['keys']+=_curve(action,path,index,group,t,v)

    def assign(self,row,obj,prop=False,example=None):
        profile=row['profile'];actor=row['id'];base=self.initial[actor]
        role=row['role'].capitalize()
        tag=f"{actor+1:03} | {row['name']} | {role}"
        name=('Campus loop | '+example+' | '+row['name'] if example else
              'Handheld | '+tag if prop else 'Campus | '+tag)
        action=bpy.data.actions.new(name)
        self.statistics['actions']+=1
        cyclic=not row['moving']
        length=self.meta['clip'] if cyclic else self.meta['duration']
        end=self.anchor+length*self.meta['fps']*self.rate
        bound=set()
        if not example:
            initial=base[self.B+int(prop)]
            obj.location=initial[:3]
            if prop:
                obj.rotation_mode='QUATERNION'
                obj.rotation_quaternion=initial[3:]
            else:
                obj.rotation_mode='XYZ';obj.rotation_euler=(0,0,float(initial[3]))
                obj.scale=(row['scale'],)*3
                for j,bone in enumerate(self.names):
                    pose=obj.pose.bones[bone]
                    pose.rotation_mode='QUATERNION'
                    pose.rotation_quaternion=self._local(base[j,3:],j,1,profile)
                    pose.location=self._local(base[j,:3],j,0,profile)
        for target,mode,start,count,mask in self.tracks.get(actor,[]):
            if prop!=(target==self.B+1):continue
            if example and target>=self.B:continue
            is_pose=target<self.B
            group=self.names[target] if is_pose else 'Route' if not prop else 'Prop'
            path='pose.bones["'+group+'"].' if is_pose else ''
            path+=('rotation_euler' if target==self.B else 'rotation_quaternion') if mode else 'location'
            times=(self.frames[start:start+count]-1)*self.rate+self.anchor
            raw=self.samples[start:start+count]
            if mode and target==self.B:
                self._add(action,path,2,group,times,raw[:,0])
                continue
            span=4 if mode else 3
            vals=raw[:,:span].copy()
            for c in range(span):
                if not (mask&(1<<c)):vals[:,c]=base[target,c+(3 if mode else 0)]
            vals=self._local(vals,target,mode,profile)
            for c in range(span):
                col=vals[:,c]
                if np.ptp(col)<.000003:
                    if not mode and not example:continue
                    self._add(action,path,c,group,[times[0],times[-1]],[col[0],col[0]])
                else:
                    self._add(action,path,c,group,times,col)
                bound.add((target,mode,c))
        if example:
            # Archive loops include static channels, so a fresh rest rig can play
            # the same pose without inheriting the previous clip's hand shape.
            for j,bone in enumerate(self.names):
                for mode in [0,1]:
                    values=self._local(base[j,3:] if mode else base[j,:3],j,mode,profile)
                    path='pose.bones["'+bone+'"].'+('rotation_quaternion' if mode else 'location')
                    for c,val in enumerate(values):
                        if (j,mode,c) not in bound:self._add(action,path,c,bone,[self.anchor,end],[val,val])
            action.use_fake_user=True
            action['loop_seconds']=length
            action['actor_profile']=row['name']
            self.statistics['examples']+=1
        elif len(action.fcurves):
            anim=obj.animation_data_create()
            if cyclic:
                tr=anim.nla_tracks.new();tr.name='Campus | '+role
                strip=tr.strips.new(name,self.anchor,action)
                strip.action_frame_start=self.anchor;strip.action_frame_end=end
                strip.repeat=self.meta['duration']/self.meta['clip']
                strip.extrapolation='HOLD'
            else:anim.action=action
        else:
            bpy.data.actions.remove(action);self.statistics['actions']-=1

    def actor(self,row,body,rig):
        tpl=self.library[row['profile']]
        rig['campus_actor']=row['id']+1;rig['campus_role']=row['role']
        rig['clip_seconds']=self.meta['duration'] if row['moving'] else self.meta['clip']
        if row.get('host'):rig['interior']=row['host']
        self.assign(row,rig)
        _bind(body,rig,tpl,row,self.names)
        self.statistics['actors']+=1;self.statistics['walkers']+=int(row['moving'])
        if row['prop']:
            props=[child for child in body.children if child.name.startswith(row['prop'])]
            if len(props)!=1:raise ValueError('Missing '+row['prop']+' for '+body.name)
            self.assign(row,props[0],prop=True)
            self.statistics['props']+=1
        return rig


def activate(scene,root,*,strict=True,archive=None):
    """Restore the imported static snapshot to bind pose, then attach native motion."""
    if 'campus_motion' in scene:return json.loads(scene['campus_motion'])
    start=perf_counter()
    bodies={}
    for obj in scene.objects:
        match=ACTOR.match(obj.name)
        if not match or obj.type!='MESH':continue
        index=int(match[1])-1
        if index in bodies:raise ValueError('Duplicate campus actor '+str(index+1))
        bodies[index]=(obj,match[2])
    with np.load(archive or Path(root)/'cast'/'motion.npz',allow_pickle=False) as source:
        meta=json.loads(source['header'].tobytes())
        if meta['version']!=1:raise ValueError('Unknown actor data version')
        if strict and set(bodies)!=set(range(meta['people'])):
            raise ValueError(f"Expected {meta['people']} actors, found {len(bodies)}. Use the matching campus GLB.")
        if not bodies:raise ValueError('No campus cast objects')
        for i,(body,name) in bodies.items():
            if name!=meta['actors'][i]['name']:
                raise ValueError(f'Cast roster changed on {body.name}. Resample or reimport the matching campus.')
        profiles=_profiles(source,meta,set(range(len(meta['profiles']))))
        rigs=bpy.data.collections.new('Campus | Character rigs')
        scene.collection.children.link(rigs)
        _rigs(scene,rigs,meta,profiles)
        manager=Motion(source,meta,scene,profiles)
    prepared={}
    for i,(body,_) in bodies.items():
        tpl=profiles[meta['actors'][i]['profile']]
        rig=bpy.data.objects.new('Rig | '+body.name,tpl['arm']);rigs.objects.link(rig)
        rig.parent=body.parent;rig.matrix_parent_inverse=body.matrix_parent_inverse.copy()
        prepared[i]=rig
    bpy.context.view_layer.update()
    for k,(i,(body,_)) in enumerate(sorted(bodies.items())):
        manager.actor(meta['actors'][i],body,prepared[i])
        if k%25==0:print('Motion',k+1,body.name,round(perf_counter()-start,1),'s',flush=True)
    actions=meta['actors']
    for label in ['Stand','Sit','Talk','Type','Walk']:
        row=actions[-1] if label=='Walk' else next(a for a in actions if a['role'].capitalize()==label and (label!='Talk' or not a['seated']))
        manager.assign(row,None,example=label)
    scene.frame_set(scene.frame_current)
    report=manager.statistics
    scene['campus_motion']=json.dumps(report)
    print('Native campus motion',report,'seconds',round(perf_counter()-start,2),flush=True)
    return report
