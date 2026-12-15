"""Vary the blinds, reflected backdrop and occupied bays on the imported glass meshes."""
from pathlib import Path
import sys, bpy, numpy as np
root=Path(__file__).resolve().parent
def assignments(scene):
    if scene.get('glazing_revision'):return
    rng=np.random.default_rng(12163)
    R=rng.random
    w,h,n=64,156,128
    for mode in range(3):
        obj=next(o for o in scene.objects if o.name==f'Glazing {mode}')
        m=obj.data
        mesh=m.uv_layers.active
        coords=np.zeros(len(mesh.data)*2,dtype='f4')
        mesh.data.foreach_get('uv',coords)
        q=coords.reshape(-1,6,2)
        span=q[:,:,0]*16
        span-=span.min(1)[:,None]
        q[:,:,0]=(rng.integers(0,n,(len(q),1))+span)/n
        q[:,:,1]=1-q[:,:,1]
        mesh.data.foreach_set('uv',coords)
        m.update()
        diffuse=np.ones((h,w*n,4),'f4')
        emission=diffuse.copy();emission[:,:,:3]=0
        for k in range(n):
            block=diffuse[:,k*w:(k+1)*w,:3]
            glow=emission[:,k*w:(k+1)*w,:3]
            # Daylight sky, haze near soffit and a rough reflected tree-line
            f=R()*.56+.53
            tint=np.array([.178,.265,.33])*(.71+R()*.33)
            block[:]=((np.linspace(.17,1,h)**1.11)[:,None,None]*tint[None,None,:])*f
            for x in range(w):
                edge=int(45+11*np.sin(.36*x+k)+14*np.sin(.081*x+k*3)+6*R())
                block[:edge,x]*=np.array([.44,.61,.56])
            lamp=R()
            # Occupancy is stochastic and has multiple colour temperatures.
            if lamp>.68:
                tonality=np.array([[.74,.61,.425],[.48,.57,.59],[.61,.457,.316],[.62,.563,.446]])[k%4]
                glow[4:h-5]=tonality*(.22+.57*R())
                if R()<.62:
                    z=int(119+R()*17);x=int(7+12*R())
                    glow[z:z+2,x:x+int(15+24*R())]=[.96,.9,.729]
                for _ in range(rng.integers(1,6)):
                    x=int(60*R());top=int(19+R()*39)
                    glow[2:top,x:x+int(R()*12+3)]*=.06+R()*.52
                glow[:19]*=.34
            if R()<.48:
                depth=int(R()**1.4*121+6)
                base=h-depth
                c=np.array([[.355,.345,.303],[.277,.294,.302],[.445,.427,.38],[.327,.366,.354]])[rng.integers(0,4)]
                block[base:] = block[base:]*.23+c*(.34+.37*R())
                block[base::3]*=.66
                glow[base:]*=.29
                block[base:base+2]*=.41
                block[base:,8::46]*=.83
            if R()<.1:
                x=5+int(R()*39)
                block[:,x:x+4]*=.42
            for region in [slice(0,3),slice(h-6,h),slice(102,105) if mode==1 else slice(43,45)]:
                block[region]=[.043,.051,.062];glow[region]=0
            block[:,0:3]=[.038,.049,.058];block[:,3]=[.321,.344,.36]
            block[3]=[.23,.24,.25];block[h-15:h-6]*=np.linspace(.96,.42,9)[:,None,None]
            glow[:,:3]=0
            block+=rng.normal(0,.004,block.shape).astype('f4')
        mat=m.materials[0];nt=mat.node_tree;shader=nt.nodes['Principled BSDF']
        shader.inputs['Emission Strength'].default_value=.176
        for data,label,idx in [(diffuse,'Glass & Venetian blinds','Image Texture'),(emission,'Interior fixtures','Image Texture.001')]:
            raw=nt.nodes[idx]
            if (raw.outputs[0].links[0].to_node==shader)!=(data is emission):
                raw=nt.nodes['Image Texture.001' if idx=='Image Texture' else 'Image Texture']
            assert (raw.outputs[0].links[0].to_node==shader)==(data is emission)
            image=bpy.data.images.new(f'{label} · {mode}',width=w*n,height=h,alpha=False,float_buffer=False)
            image.colorspace_settings.name='sRGB'
            data[:,:,:3]=np.clip(data[:,:,:3],0,1)**(1/2.2)
            image.pixels.foreach_set(data.ravel());image.update()
            image.pack();raw.image=image
        print('Revised',obj.name,len(q),'window strips')
    scene['glazing_revision']='128 panes, 3 systems'
if __name__=='__main__':
    mode=sys.argv[-1]
    bpy.ops.wm.open_mainfile(filepath=str(root/'StonyBrook.blend'))
    scene=bpy.context.scene
    assignments(scene)
    if mode=='save':
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(root/'StonyBrook.blend'),compress=True)
    else:
        scene.render.resolution_x=3840;scene.render.resolution_y=2160;scene.render.resolution_percentage=100
        scene.cycles.samples=8;scene.cycles.adaptive_min_samples=3
        scene.render.use_border=scene.render.use_crop_to_border=True
        scene.render.border_min_x=.28;scene.render.border_max_x=.638
        scene.render.border_min_y=.488;scene.render.border_max_y=.783
        scene.render.filepath=str(root/'edit/glazing.png')
        bpy.ops.render.render(write_still=True)
