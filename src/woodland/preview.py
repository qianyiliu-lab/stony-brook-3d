"""Blender validation on the archived first edition. Never writes the main scene."""
from pathlib import Path
import sys,json,os,math,time
import bpy
from mathutils import Vector
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root.parent))
proof=root/'proof'
proof.mkdir(exist_ok=True)
argv=sys.argv[sys.argv.index('--')+1:]
stage=argv[0]
out=proof/'grove.blend'
base=root.parent/'history'/'first-edition'/'Release'/'model'/'StonyBrook.blend'
data=json.loads((root.parent/'campus.json').read_text(encoding='utf8'))
def ground(x,z):
    R=data['R']
    step=data['step']
    n=R*2//step+1
    a=(x+R)/step;b=(z+R)/step
    k=int(b)*n+int(a)
    f=a%1;j=b%1;h=data['ground']
    return (1-f)*((1-j)*h[k]+j*h[k+n])+f*((1-j)*h[k+1]+j*h[k+n+1])
if stage in ('belt','belt_draft'):
    from relief.native import Ground
    if stage=='belt_draft':
        sys.path.insert(0,str(proof))
        from studio_expand import apply
    else:from woodland.studio import apply
    import numpy as np
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Use the optional local proxy capture, or create placeholders to test
    # suppression without a prior web export.
    source=proof/'TreeProxy.glb'
    if source.is_file():
        bpy.ops.import_scene.gltf(filepath=str(source))
    else:
        for name in ('Survey trees','Trunks','Autumn foliage'):
            m=bpy.data.meshes.new(name);m.from_pydata([(0,0,0),(1,0,0),(0,1,0)],[],[(0,1,2)])
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,m))
    t=time.perf_counter()
    s=bpy.context.scene
    stats=apply(s,Ground(data))
    expected=stats['measured']+stats['legacy']+stats['supplemental']
    assert stats['total']==expected and stats['outlying']>0
    bpy.context.view_layer.update()
    print('Generated and updated in',time.perf_counter()-t,flush=True)
    bpy.context.preferences.filepaths.save_version=0
    dest=proof/'belt-v3.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    t=time.perf_counter()
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    s=bpy.context.scene
    assert len(bpy.data.collections['05W   Outlying woodland'].objects)==s['woodland_outlying']
    assert all(o.hide_render for o in s.objects if o.name.startswith(('Autumn foliage','Trunks','Survey trees')))
    assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE')
    print('Cold reopen in',time.perf_counter()-t,'bytes',dest.stat().st_size,flush=True)
    stats['expanded_instances']=len(s.objects)
    stats['expanded_faces']=sum(len(o.data.polygons)for o in s.objects if o.type=='MESH' and not o.hide_render)
    stats['packed_images']=len(bpy.data.images)
    (proof/'belt-v3.json').write_text(json.dumps(stats,indent=2))
    print('Verified',stats,flush=True)
elif stage in ('wang','admin'):
    import numpy as np
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(proof/('Wang.glb' if stage=='wang' else 'Admin.glb')))
    s=bpy.context.scene
    pools=[]
    tiny=[];zodiac=[]
    total=0
    for o in s.objects:
        if o.type!='MESH':continue
        a=np.empty(len(o.data.vertices)*3,np.float32)
        o.data.vertices.foreach_get('co',a)
        assert np.isfinite(a).all()
        total+=len(o.data.polygons)
        ar=np.empty(len(o.data.polygons),dtype='f')
        o.data.polygons.foreach_get('area',ar)
        if not np.all(ar>0):tiny.append((o.name,int((ar<=0).sum())))
        if o.name.startswith('Zodiac '):zodiac.append((o.name,len(ar)))
        if o.name.startswith('Wang • reflecting pool'):
            pools.append((o.name,round((o.matrix_world@o.data.vertices[0].co).z,3)))
            assert (o.matrix_world.to_3x3()@o.data.polygons[0].normal).z>.999
    print(stage,'verified',total,'triangles',pools,'packed',len(bpy.data.images))
    print('Zero-area triangles',tiny)
    assert not tiny,tiny
    if stage=='wang':
        assert len(pools)==4
        print('Zodiac heads',zodiac)
        assert len(zodiac)==12 and min(n for _,n in zodiac)>6000
    if stage=='admin':
        assert total>130000
        assert len([o for o in s.objects if o.type=='LIGHT'])==4
        assert len([o for o in s.objects if 'Hind limb' in o.name])==2
        print('Majungasaurus • 2 hind limbs, four atrium lamps and valid world transforms')
    assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE')
elif stage in ('proxy','treeproxy'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(proof/('TreeProxy.glb' if stage=='treeproxy' else 'StonyBrook.glb')))
    s=bpy.context.scene
    from woodland.studio import apply
    start=time.time()
    report=apply(s,ground)
    assert report['proxies']>=2
    assert report['measured']==len(data['measuredGrove'])
    names=[o.name for o in s.objects if not o.hide_render]
    print([n for n in names if not n.startswith(('Grove ','Outlying '))])
    assert not any(n.startswith('Survey trees') for n in names)
    if stage=='proxy':assert any(n.startswith('Roth')for n in names)
    else:
        assert report['legacy']==67 and report['total']==len(data['measuredGrove'])+67+report['supplemental'],report
        assert len([o for o in s.objects if o.type=='LIGHT'])==4
        from woodland.studio import _court
        import numpy as np
        count=0
        for o in s.objects:
            if o.type!='MESH':continue
            if 'Majungasaurus' in getattr(o.parent,'name',''):
                count+=len(o.data.polygons)
                assert min(p.area for p in o.data.polygons)>0, o.name
            if o.hide_render or not o.name.startswith('Autumn foliage') or '1199' not in o.name:continue
            a=np.empty(len(o.data.vertices)*3,np.float32)
            o.data.vertices.foreach_get('co',a)
            cards=a.reshape(-1,76,3)
            centers=cards[:,:4].mean(1)
            assert not _court(centers[:,0],-centers[:,1]).any()
        print('Cast triangles surviving import',count)
        assert count>110000
    assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE')
    print('Proof imported in',time.time()-start,'s. Packed',len(bpy.data.images),'images')
    (proof/'proxy.json').write_text(json.dumps(report,indent=2))
elif stage=='build':
    assert base.is_file()
    bpy.ops.wm.open_mainfile(filepath=str(base))
    s=bpy.context.scene
    from woodland.studio import apply
    start=time.time()
    report=apply(s,ground)
    print('Created woodland in',time.time()-start)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
    (proof/'studio.json').write_text(json.dumps(report,indent=2))
else:
    bpy.ops.wm.open_mainfile(filepath=str(base if stage=='before' else out))
    s=bpy.context.scene
    if stage!='before':
        woodland=bpy.data.collections['05D   Woodland']
        assert s['woodland_total']==len(woodland.objects)
        assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE')
        print('Loaded trees',s['woodland_total'],'packed images',len(bpy.data.images))
    cams=sorted([o for o in s.objects if o.type=='CAMERA'],key=lambda o:o.name)
    views={21:((121.65,1.37,57.8),(124.2,2.6,59),53),
           22:((128.6,4,46.7),(130,5.4,49.2),45),
           23:((110,2,55),(125,6.4,62.3),46),
           24:((155,24,56),(107,5,26),27),
           25:((126,1.8,43),(124,5,59),49),
           26:((116,2,29),(118,2,40),38)}
    s.render.resolution_x=int(os.environ.get('WOODLAND_RES','960'))
    s.render.resolution_y=round(s.render.resolution_x*9/16)
    s.cycles.samples=int(os.environ.get('WOODLAND_SAMPLES','6'))
    s.cycles.adaptive_min_samples=3
    s.cycles.device='CPU'
    s.render.use_persistent_data=True
    for num in map(int,argv[1:]):
        if num in views:
            cam=cams[0].copy()
            cam.data=cam.data.copy()
            s.collection.objects.link(cam)
            eye,aim,angle=views[num]
            cam.location=(eye[0],-eye[2],eye[1])
            cam.rotation_euler=(Vector((aim[0],-aim[2],aim[1]))-cam.location).to_track_quat('-Z','Y').to_euler()
            cam.data.lens=36*9/16/(2*math.tan(math.radians(angle)*.5))
            s.camera=cam
        else:s.camera=cams[num-1]
        s.render.filepath=str(proof/f'{stage}{num:02d}.png')
        t=time.time()
        bpy.ops.render.render(write_still=True)
        print('Proof seconds',num,round(time.time()-t,3),flush=True)
