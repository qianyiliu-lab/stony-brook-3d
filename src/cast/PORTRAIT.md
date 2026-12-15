# 人物近景层

[原生渲染对照](portrait_lab/review.html) 是一个可离线打开的本地页面。拖动竖线比较同一个机位、灯光和动画帧。画面采用独立的灰背景与试光，书本按成品尺寸搭建，另用简化墨线测试纸面反射。完整校景请看主项目的镜头。

本层面向 Blender 4.5 LTS 的 Cycles 渲染。网页角色仍使用[主版人物与骨骼动画](../people.md)。制作过程使用既有 [MakeHuman Community CC0 资产](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md)衍生的着装模型、原项目动作及程序几何。没有新增第三方人物资源。

## 主场景接入

先完成主 GLB 的导入、材质整理和 `cast.motion.activate(scene, root)`。保持角色名称和原始编号。随后调用近景层一次。

```python
from cast import portrait

report = portrait.activate(scene, root)
```

`root` 为项目目录，运行时需要 `cast/portrait.py`、`cast/motion.py` 和匹配当前角色版本的 `cast/motion.npz`。摄制时也可先加载含绑定人物的 Blender 副本，再加近景层。保存后的模型使用原生网格、曲线、修改器、节点与现有关键帧。播放不需要逐帧 Python 回调。

- 默认处理表演位置和镜头距离选出的 48 人，包含 13 种人物原型。全场原有 167 个编号及 38 根骨骼保持不变。参数 `ids` 采用从零开始的项目编号，和 Blender 显示编号相差一。例如项目 67 对应 Student 68。
- 小样可选 `portrait.activate(scene, root, ids=[67, 68, 116], density=.72)`。密度范围为 0.1 到 2.5，控制原生发束与细毛的数量。不同密度用于分开的场景副本，避免镜头剪接时发束随机分布变化。
- 场景只初始化一次。重复调用返回已有统计。要改首次生成时选的人物或密度，请用未叠加近景层的原场景副本。
- 镜头脚本如果按距离隐藏人物，在每次 `isolate(q)` 之后调用一次 `portrait.sync_visibility(scene)`。函数按人物的渲染可见性和首个视图层同步独立网格及曲线。每个镜头可传 `ids=[67, 68]` 临时限制渲染中的细节，远景可传 `ids=[]`，随后省略 `ids` 恢复。视窗的全局预览请使用下方总开关。
- 调用 `portrait.set_enabled(scene, False)` 关闭近景层，恢复演员原材质及原始修改器输出。传入 `True` 重新启用。直接隐藏附加集合无法一并恢复本体上的材质覆盖。
- 全场景无法联网时也能构建。原生项目中不需要 `portrait_lab` 的校验脚本、图片或试光道具。普通静态 GLB 和网页没有包含 Blender 毛发着色器。

## 可编辑的细节

| 部位 | 处理 |
| --- | --- |
| 头发与眉毛 | 从原型的发绺和发片恢复梳理方向。原生 [Hair Curves](https://docs.blender.org/api/4.5/bpy.types.Curves.html) 带有实际米制半径与收尖发尾。发根、发梢和散发采用 [Principled Hair BSDF](https://docs.blender.org/manual/en/4.5/render/shader_nodes/shader/hair_principled.html) 的色素和粗糙度控制 |
| 眼部 | 眼球骨骼带动反射泪膜。睑缘水线和睫毛使用眼皮蒙皮权重。上睑和睫毛根部同时修正闭眼时的交叠，镜片、镜架铰钉跟随头部 |
| 皮肤与口型 | 细绒毛、胡茬、血色、毛孔、唇纹和耳缘的透光响应。上门牙边缘依附头骨，下颌动作保留原蒙皮 |
| 手部 | 每种原型的十个指甲床具有弧形游离缘、甲半月与折回的侧缘，各随原手指骨移动 |
| 衣物 | 手臂和腿的蒙皮权重控制袖管、裤腿折痕。衬衫保留门襟边缘、机缝线及交织纹理。四孔纽扣使用封闭几何，线束实际穿过扣眼 |
| 跨镜头 | 共用相同原型的配件数据。每人使用独立的父骨骼和蒙皮修改器，原动作、三角形、UV 与着色分区在底模中保留 |

在修改器列表里，`Portrait | lid relief` 位于原有骨架前，按眼轮匝肌上方权重对两眼进行静态修形。最大前移 1.13 毫米，上抬 0.42 毫米。睫毛根部使用同样的位移和混合权重。睁眼、低头与眨眼由原骨骼带动。第 84 帧的眨眼对照可在[最后一个机位](portrait_lab/review.html#19)查看。

`Portrait | local contour` 位于原有骨架后。它细分眼镜和衣物，在肘膝处降低折痕锐度。皮肤的局部平顺位移限在 0.139 毫米以内，保留眼皮、指甲及衣领的接触细节。带有独立发丝时，它还会从渲染网格中筛除重复的薄发片。关闭后底模中对应的原三角形仍可见。

## 当前测试记录

[验证数据](portrait_lab/cache/verify.json) 使用 Blender 4.5.17 LTS 和 24 fps。取样帧为 1、17、20、39、41、55、84、109、111、120、121、513、939、1440。覆盖 48 人的 13 种原型、3 名行人和 10 件道具。示例动作也计入散列。

| 项目 | 结果 |
| --- | --- |
| 眼睑、头骨、手指等表面或矩阵采样 | 共 101,668 次。蒙皮位置对照的最大误差为 0.050791 毫米，出现在指甲。睫毛为 0.012078 毫米，泪液边缘为 0.006379 毫米 |
| 底模与动作 | 关闭近景层后，顶点、三角形、UV、着色区和骨骼名称联合散列保持一致。63 个动作中的 488,309 个关键帧坐标联合散列保持一致 |
| 开关和可见性 | 整层开关、空镜头、单人镜头、隐藏主体、共享配件和两处修改器顺序均已检查 |
| 默认构建 | 494 个附加对象。589,297 根独立曲线共享为 2,191,506 个实例，含眉毛与绒毛。96 个共享网格共 355,554 个顶点、587,402 个面，不含几何节点细分后产生的面 |

以上误差来自评估后的几何与原骨骼变换的计算对照。它不能度量真实人物的复原程度、面部相似度、布料穿插或手指与书本之间的实际间距。

批量出片时，建议只为单次拍摄需要的近景演员执行 `activate`。附加对象共享网格，蒙皮和衣物细分仍由各自的骨架求值，整层预览成本较高。拍摄使用的全场景和单独的角色验证场景具有不同的内存需求。

### 固定每个镜头的人物名单

开发时可用当前的 `cast/cache/joints.bin` 和 `picture/blocking.py` 估计每位演员在画幅内的头部高度。每条运镜从首帧算到末帧，采用整条镜头的候选并集，以免中途切换细节。摄影机或动作版本变化后可重算。

```powershell
python cast/portrait_lab/per_shot.py
python cast/portrait_lab/per_shot.py --height 2160 --pixels 24 --output coverage4k
```

[1080 行](portrait_lab/cache/coverage.json)和 [2160 行](portrait_lab/cache/coverage4k.json)清单各包括 59 条运镜及 7 个静态机位。默认阈值为 24 像素，在构图边缘给手、肩和书本预留余量。`shots` 给出与默认近景层相交的编号，`outsideDefault` 给出另外可指定的演员。估算不判断墙体、植被、景深和反射。请依据最终的取景和遮挡选人。

## 复核

开发用的小场景依赖已生成的 `cast/look/cache` 图集。完整构建方式见[既有角色制作流程](look/README.md)。窗光和日光样片沿用主项目的 [Autumn Park](https://polyhaven.com/a/autumn_park) 环境图，作者为 Sergej Majboroda，路径为 `lookdev/autumn_park_2k.hdr`。室内柔光样片另用三盏面光源。以下命令从项目根目录执行，使用 Blender CPU 四个线程，仅在内存搭建演员。它们不会打开、导出或另存完整的校园场景。

```powershell
$blender = '.\blender-4.5.17-windows-x64\blender.exe'
& $blender --background --threads 4 --factory-startup --python-exit-code 1 --python cast/portrait_lab/verify.py -- --name verify
& $blender --background --threads 4 --factory-startup --python-exit-code 1 --python cast/portrait_lab/study.py -- sample read67@109 face67 --light window --book
& $blender --background --threads 4 --factory-startup --python-exit-code 1 --python cast/portrait_lab/batch.py -- both
& $blender --background --threads 4 --factory-startup --python-exit-code 1 --python cast/portrait_lab/batch.py -- check
```

- `verify.py` 检查遮罩、材质开关、原始坐标、拓扑、UV 和动画关键帧散列。比较实际评估的配件位置与原有骨骼矩阵和权重的计算结果。加 `--ids all_profiles --stress` 抽查走路等动作及各原型。
- `study.py` 通过名称确定试拍局部与项目演员编号。附加 `@109` 等帧号可选姿态。省略时使用第 39 帧。参数 `--base` 返回原版，`--light frontsun`、`--light rim`、`--light window` 和 `--studio` 分别对应正面日光、侧逆光、窗光和柔光试验。
- `batch.py` 从本地对照页读取镜头。加 `--shots 1,3,5` 只生成指定组合。图片和报告写入 `portrait_lab/cache`。共享对照页时保留该相对路径下的 `source-*.png` 和 `cycles-*.png`。完整的 `check` 模式检查 19 对图像的 896×560 尺寸、PNG 分块校验和与解压结果，输出 `image-checks.json`。
- `film_fit.py -- fit duo104 detail159 --book --studio --size 800 --samples 8` 试拍草地两位读者的视线关系及焦距。它使用原世界坐标、同一段 60 帧的运镜和教学用背景。这里的机位是候选方案。
- `blocking.py` 估算候选镜头中脸部的屏幕大小，不测试墙面遮挡。`gaze.py` 比较视线与书本方向。`tailoring.py` 读取服装图集并数值定位扣眼。`lidfit.py -- probe eyes67@84 --studio --base` 沿微距相机的成像射线区分上眼皮、下眼皮和眼球表面的交叠。辅助脚本不在影片渲染时运行。
- 安装 Playwright 与 Chrome 的开发机可运行 `node cast/portrait_lab/review-test.cjs` 核对对照页的本地图片、键盘和拖动切换。实测 1280×820 与 390×844 窗口能切换 19 组图像。普通观看者在浏览器打开页面即可。

人物是以同一组原型为基础的数字演员。试光以光照、动作附着和轮廓为检验重点。局部放大仍可看到重复头型、建模轮廓和有限的表情动作。
