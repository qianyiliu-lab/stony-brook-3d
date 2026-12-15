from enhance_util import amend
from pathlib import Path
import shutil
c='& $blender --background --factory-startup --python-exit-code 1 --python '
amend('BLENDER.md',(c+'blender_flow.py -- still',c+'blender_flow.py -- still\n'+c+'blender_windows.py -- save\n'+c+'blender_scene.py -- final 1\n'+c+'blender_gallery.py -- apply'),('宣传片中的 60 帧开场镜头在这一轮水面修饰之前生成。','宣传片中的 60 帧开场镜头在这一轮水面修饰之前生成。\n\n最后运行的 `blender_windows.py` 为三类玻璃分别生成 128 种百叶、灯色、室内明暗及反射纹理组合。用单独的 UV 区域控制每段窗带，避免连续房间都出现同一块深色剪影。这些是按环境尺度制作的窗材质，室内空间没有单独建模。随后重新渲染了 01 号相机并将新图保存进 01 Hero 工作区。'))
amend('PROCESS.md',('blender_roof.py、blender_gallery.py','blender_roof.py、blender_windows.py、blender_gallery.py'),('图书馆屋面格栅、草坪色差和喷流起伏','图书馆屋面格栅、百叶与玻璃、草坪色差和喷流起伏'))
amend('Release/README.md',('两版均包含片尾来源、原声混音和独立封面。','两版均包含片尾来源、原声混音和独立封面，时间轴相同。另附可导入剪辑软件的 [英文字幕](film/Courts-of-Light.en.srt)。'),('图书馆屋顶机组、草坪色差和水柱表面起伏','图书馆屋顶机组、窗材质变化、草坪色差和水柱表面起伏'))
amend('Release/index.html',('href="audio/score.wav" download>', 'href="film/Courts-of-Light.en.srt" download>英文字幕 ↓</a><a href="audio/score.wav" download>'))
amend('package_project.py',("'StonyBrook.blend','BLENDER.md',","'StonyBrook.blend','BLENDER.md','lidar/README.md',"),("'Release/index.html','Release/README.md'","'Release/index.html','Release/film/*.srt','Release/README.md'"))
shutil.copy2('PROCESS.md','Release/PROCESS.md')
