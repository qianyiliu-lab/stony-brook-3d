"""Check Blender's own editor readback in an isolated factory session.
Only the new window's internal render buffer is requested, never the desktop.
"""
from pathlib import Path
import bpy, traceback
out=Path.cwd()/'picture'/'ui'
out.mkdir(exist_ok=True)
prefs=bpy.context.preferences
prefs.view.show_splash=False
prefs.filepaths.use_auto_save_temporary_files=False
def test():
    try:
        w=bpy.context.window_manager.windows[0];a=max((a for a in w.screen.areas if a.type=='VIEW_3D'),key=lambda a:a.width*a.height)
        print('Window',w.width,w.height,flush=True)
        with bpy.context.temp_override(window=w,area=a,region=next(r for r in a.regions if r.type=='WINDOW')):
            bpy.context.scene.render.image_settings.file_format='PNG'
            print('capture',bpy.ops.screen.screenshot(filepath=str(out/'readback.png')),flush=True)
    except BaseException:traceback.print_exc()
    finally:bpy.ops.wm.quit_blender()
    return None
bpy.app.timers.register(test,first_interval=2.153)
