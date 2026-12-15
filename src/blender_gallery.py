"""Add an embedded still and a camera workspace to a completed Blender scene."""
from pathlib import Path
import bpy,sys,hashlib

ROOT=Path(__file__).resolve().parent
SCENE=ROOT/'StonyBrook.blend'
DRAFT=ROOT/'blender_proofs'/'gallery.blend'
IMAGE=ROOT/'StonyBrook-Hero.png'
PREVIEW='01  Hero'
EXPLORE='02  Explore'
LABEL='Academic Mall • 4K Cycles preview'

def update(target):
    bpy.ops.wm.open_mainfile(filepath=str(SCENE))
    context=bpy.context
    startup=context.workspace
    assert startup.name in ('Layout',PREVIEW)
    if startup.name=='Layout':
        startup.name=PREVIEW
        bpy.data.workspaces['Modeling'].name=EXPLORE
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_camera_zoom=20
                space.camera=context.scene.camera
    old=bpy.data.images.get(LABEL)
    if old:bpy.data.images.remove(old,do_unlink=True)
    hero=bpy.data.images.load(str(IMAGE))
    hero.name=LABEL
    hero.use_fake_user=True
    hero.pack()
    assert hero.packed_file and tuple(hero.size)==(3840,2160)
    # Include instructions and provenance even when only the blend is copied.
    for label,rel in [('SBU • Blender guide','BLENDER.md'),
                      ('SBU • NYS survey','lidar/README.md'),
                      ('SBU • CC0 sources','blender_proofs/assets/sources.json')]:
        if not (ROOT/rel).exists():continue
        txt=bpy.data.texts.get(label) or bpy.data.texts.new(label)
        txt.clear()
        txt.write((ROOT/rel).read_text(encoding='utf-8'))
        txt.use_fake_user=True
        txt.cursor_set(0,character=0)
    context.scene['Project']='Stony Brook University • Academic Mall, New York'
    context.scene['Guide']='Text Editor > SBU • Blender guide'
    context.scene['Survey']='NYS ITS Geospatial Services • Long Island 2024'
    context.scene['Map']='© OpenStreetMap contributors • https://www.openstreetmap.org/copyright'
    context.scene['Environment']='Poly Haven • CC0 • https://polyhaven.com/license'
    main=max(context.screen.areas,key=lambda a:a.width*a.height)
    main.type='IMAGE_EDITOR'
    space=main.spaces.active
    space.image=hero
    space.show_region_ui=False
    space.show_region_toolbar=False
    space.use_image_pin=True
    space.show_region_tool_header=False
    region=next(r for r in main.regions if r.type=='WINDOW')
    with context.temp_override(window=context.window,area=main,region=region):
        # Use the operator to set the persisted image zoom. In background mode
        # RNA's space.zoom reports an uninitialized, display-dependent value.
        assert bpy.ops.image.view_all.poll()
        assert bpy.ops.image.view_all(fit_view=True)=={'FINISHED'}
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)

def check(target):
    bpy.ops.wm.open_mainfile(filepath=str(target))
    c=bpy.context
    print('Startup workspace',c.workspace.name,'camera',c.scene.camera.name)
    assert c.workspace.name==PREVIEW
    image=max(c.screen.areas,key=lambda a:a.width*a.height).spaces.active
    print(image.type,image.image.name,image.image.packed_file.size)
    assert image.type=='IMAGE_EDITOR' and image.image.name==LABEL and image.image.packed_file
    if IMAGE.exists():
        assert hashlib.sha256(image.image.packed_file.data).digest()==hashlib.sha256(IMAGE.read_bytes()).digest()
    assert not bpy.data.libraries
    screens=bpy.data.workspaces[EXPLORE].screens
    area=max(screens[0].areas,key=lambda a:a.width*a.height).spaces.active
    print(area.type,area.region_3d.view_perspective,area.shading.color_type)
    assert area.type=='VIEW_3D' and area.region_3d.view_perspective=='CAMERA'
    assert area.shading.color_type=='TEXTURE'

if __name__=='__main__':
    target=SCENE if sys.argv[-1] in ('apply','verify') else DRAFT
    if sys.argv[-1]!='verify':update(target)
    check(target)
