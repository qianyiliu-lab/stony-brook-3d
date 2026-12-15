"""Secondary breakup on the modeled fountain arcs. Run after the spray collection exists."""
from pathlib import Path
import bpy,math,sys,numpy as np
root=Path(__file__).resolve().parent
def ripples(scene):
    if scene.get('ripple_model'):return
    tex=bpy.data.textures.new('Jet breakup | capillary ripple','CLOUDS')
    tex.noise_scale=.044;tex.noise_depth=1;tex.noise_type='SOFT_NOISE'
    emitter=bpy.data.objects.new('Ripple travel',None)
    scene.collection.objects.link(emitter);emitter.empty_display_size=.01;emitter.hide_render=True
    emitter.driver_add('location',2).driver.expression='frame * 0.021'
    jets=bubbles=0
    mats=set()
    for jet in scene.objects:
        n=jet.name.partition('.')[0]
        if n in ['Translucent water streams','Spindrift']:
            jets+=1
            m=jet.modifiers.new('Pressure variation','DISPLACE')
            m.texture=tex;m.texture_coords='OBJECT';m.texture_coords_object=emitter
            m.direction='NORMAL';m.mid_level=.532;m.strength=.035 if n.startswith('Translucent')else .089
            for layer in jet.modifiers:
                if layer.type=='SUBSURF':layer.render_levels=3
            for ma in jet.data.materials:
                if ma in mats:continue
                mats.add(ma)
                nt=ma.node_tree;nodes=nt.nodes
                bsdf=nodes.get('Principled BSDF')
                if not bsdf:continue
                for key,x in [('Transmission Weight',.49),('Roughness',.112),('Coat Weight',.29),('Coat Roughness',.073),('IOR',1.333)]:
                    bsdf.inputs[key].default_value=x
                # Travel with the geometric field so surface roughness and specularity cohere in motion.
                coord=nodes.new('ShaderNodeTexCoord');coord.object=emitter;coord.location=(-700,-600)
                noise=nodes.new('ShaderNodeTexNoise');noise.location=(-480,-600)
                noise.inputs['Scale'].default_value=64;noise.inputs['Detail'].default_value=2.6
                normal=nodes.new('ShaderNodeBump');normal.location=(-230,-600)
                normal.inputs['Distance'].default_value=.006;normal.inputs['Strength'].default_value=.58
                nt.links.new(coord.outputs['Object'],noise.inputs['Vector'])
                nt.links.new(noise.outputs['Fac'],normal.inputs['Height'])
                nt.links.new(normal.outputs['Normal'],bsdf.inputs['Normal'])
                mask=nodes.new('ShaderNodeMapRange');mask.location=(-230,-815)
                for idx,val in enumerate([.28,.70,.15,.88],1):mask.inputs[idx].default_value=val
                nt.links.new(noise.outputs['Fac'],mask.inputs[0]);nt.links.new(mask.outputs[0],bsdf.inputs['Alpha'])
        if '• droplets' in n:
            bubbles+=1
            verts=jet.data.vertices
            p=np.empty(len(verts)*3,'f4');verts.foreach_get('co',p)
            xyz=p.reshape(-1,6,3);ctr=xyz.mean(axis=1,keepdims=True)
            factor=.64+.336*np.random.default_rng(336).random((len(xyz),1,1))
            xyz[:]=ctr+(xyz-ctr)*factor
            verts.foreach_set('co',p);jet.data.update()
            mat=jet.data.materials[0]
            bsdf=mat.node_tree.nodes.get('Principled BSDF')
            bsdf.inputs['Transmission Weight'].default_value=.46
            bsdf.inputs['Emission Strength'].default_value=.121
            bsdf.inputs['Roughness'].default_value=.107
            bsdf.inputs['Base Color'].default_value=(.79,.90,.955,1)
    assert jets and bubbles==2,(jets,bubbles)
    scene['ripple_model']='Surface and pressure variation · 01'
    print('Jet variations:',jets,bubbles,flush=True)
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    mode=args[0]
    src=root/('Release/model/StonyBrook.blend' if mode=='test' else 'StonyBrook.blend')
    bpy.ops.wm.open_mainfile(filepath=str(src))
    s=bpy.context.scene;ripples(s)
    if mode=='save':
        assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.source=='FILE')
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(root/'StonyBrook.blend'),compress=True)
    else:
        s.camera=next(o for o in s.objects if o.type=='CAMERA' and o.name.startswith('07'))
        s.frame_set(1)
        s.render.resolution_x=2560;s.render.resolution_y=1440
        s.render.resolution_percentage=100
        s.cycles.samples=10 if mode=='test' else 48
        if mode=='test':
            s.render.use_border=True;s.render.use_crop_to_border=True
            s.render.border_min_x=.31;s.render.border_max_x=.69
            s.render.border_min_y=.23;s.render.border_max_y=.75
        s.render.filepath=str(root/('edit/droplets.png' if mode=='test' else 'StonyBrook-07.png'))
        bpy.ops.render.render(write_still=True)
