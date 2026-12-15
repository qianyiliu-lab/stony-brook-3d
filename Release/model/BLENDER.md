# 光落庭间 II · 石溪大学主校区 Blender 使用指南

用 **Blender 4.5 LTS** 打开 `StonyBrook.blend`。工程在 Blender 4.5.17 LTS 下制作。查看成品和播放已有动作无需重新导入 GLB，也无需运行建模脚本。编辑前建议另存一个副本。

## 第一次打开

1. 若打开后先看到一张校园图，点击顶部的 **02 Explore**。带有 **01 Hero** 工作区的版本将主图嵌在图像编辑器中，按 `Home` 可使图片适应窗口。也可以把鼠标移入主区域，按 `Shift + F5` 切换到三维视图。
2. 在大纲视图展开 `07   Cinematography`，选中相机，将鼠标移回三维视图，按 `Ctrl + 小键盘 0` 将所选相机设为活动相机。按 `小键盘 0` 切换相机视图。没有数字小键盘时，可在场景属性的「相机」字段选择机位，再用「视图」菜单进入活动相机。
3. 先试 **01** 号全景和 **64** 号阅览室。默认实体预览便于定位，玻璃、叶片与顶点颜色可能显得不透明或偏暗。按 `Z` 选择「渲染」查看材质和灯光，按 `F12` 渲染当前帧。渲染完成后在图像编辑器中用 `Alt + S` 另存图片。
4. 场景含大量树木实例、人物和高分辨率纹理。首次切换渲染模式会加载材质和几何。建议先把「输出属性」的分辨率百分比改为 **25%**，把 Cycles 最大采样数降到 **8–16** 看构图，再按需要提高质量。在 3840 × 2160 的默认设置下，25% 对应 960 × 540。最终影片的交付分辨率另见下文。

## 69 个机位

| 用途 | 编号 | 取景与建议 |
| --- | --- | --- |
| 校园全貌 | 01、09、12–14、17 | 学术广场、校园轴线与外围楼群。 |
| 楼前步行 | 02、10、11、15、16、40–42 | 图书馆柱廊、斯托勒草阶及下层平台。 |
| 喷泉与跌水 | 03、07、18、30–33 | 从环形铺装移至水幕、石材和铜饰近景。 |
| 王嘉廉中心外观 | 04、08 | 红色入口与七层塔环。 |
| 运动区 | 05 | 拉瓦勒体育场、看台与相邻运动区。 |
| 罗斯池塘 | 06、34–36 | 06 看水岸，34–36 为水面跟拍。 |
| 动画相机 | 19、20 | 19 下降至广场，20 贴近喷泉水珠。 |
| 王嘉廉中心内景 | 26、27、43–47 | 生肖水廊、中心天井、天窗画廊与茉莉餐厅。 |
| 行政楼 | 28、48、49 | 玛君龙展厅与招生大厅。 |
| 学生活动中心 | 29、50–54 | 大厅、北入口、市集、餐厅与楼座。 |
| 斯托勒艺术中心 | 24、25、55–60 | 门厅、主厅、舞台和三角钢琴。58 适合检查按键动作。 |
| 梅尔维尔图书馆 | 21–23、37–39、61–69 | 天光长廊、阅览室弧梯、服务台、书桌与二层书架。 |

五栋建筑只重建了选定的公共空间。站在预设相机以外的位置，可能看到简化的遮挡面和未建模的相邻房间。想在校园中沿可通行路径行走，请打开交付目录的离线网页 `site/index.html`。Blender 的自由视图允许穿过墙面和地板。

## 时间线与镜头

把时间线移到第 1 帧，按空格播放。工程按每秒 **24 帧**组织动画。活动相机需要手动选择，各段动画可在同一时间范围并行运行。

- **广场与喷泉。** 19 号机位使用第 1–288 帧，共 12 秒。20 号机位使用第 1–60 帧，共 2.5 秒。可在「曲线编辑器」查看相机位置与旋转，在几何节点中查看喷泉水珠。
- **行人与水鸟。** 可把预览范围设为第 1–1,440 帧，观察行人的路线和水鸟的游线。`Campus | Character rigs` 集合包含角色骨骼。选中骨架进入姿态模式可调整关节。在非线性动画编辑器修改就座动作时，同步检查书本和手机的 `Handheld` 片段。
- **音乐会钢琴。** 选择 58 号相机查看琴键。88 个琴键分别有转轴，使用配乐第 40–52 秒的按键事件。工程第 1 帧对应音乐第 40 秒，第 121 帧对应第 45 秒。拖动到第 121–240 帧可检查独奏段。音符来源见完整源码的 `music/act2/piano_cues.json`。
- **整部影片。** 影片《光落庭间》各版长 90 秒，即 2,160 帧。横版为 1920 × 1080，竖版为 1080 × 1920。成片另行剪辑，包含实际软件操作、Cycles 原生序列、静帧推镜与 WebGL 运镜。直接播放工程时间线只会看到当前机位的场景动作。配乐《光落庭间 II》和环境声详见源码 `music/act2/README.md`。

## 调整局部场景

| 控制位置 | 使用方法 |
| --- | --- |
| `05C   Underplanting`、`05D   Woodland` | 分别管理林下植物和主要树木。多棵树共用网格，单独修改一棵前可先将其网格数据设为单用户。 |
| `05W   Outlying woodland` | 远处树林默认关闭视口显示以减轻负担。渲染可见性单独控制。若视图远景较空，可在大纲视图打开该集合的显示器开关。 |
| `06L   LaValle stadium lighting` | 场景属性的「自定义属性」中将 `lavalle_floodlights` 从 0 逐步调至 1，可控制七组投光灯与记分牌亮度。默认日景为 0。切换灯光不会自动改变世界环境和太阳角度。 |
| 着色器编辑器 | 选中近处砖墙、玻璃或座椅，检查「原理化 BSDF」的基础色、粗糙度和法线输入。改共享材质会影响使用同一材质的其他构件。 |
| 世界环境 | 新版以 [Qwantani Late Afternoon (Pure Sky)](https://polyhaven.com/a/qwantani_late_afternoon_puresky) 提供环境光，Greg Zaal 摄影，Jarod Guest 后期。修改世界强度后，宜同时检查室内窗边和室外水面。 |

本次制作使用 Cycles CPU 渲染。其他设备可先用小尺寸单帧测试，切换设备后留意内存占用。制作多帧镜头时建议先输出带帧号的 PNG 或 OpenEXR 图像序列，再单独剪辑和混音。

## 地形与来源

工程以米为单位，Blender 的 +X 向东、+Y 向北、+Z 向上。网页坐标 `(x, y, z)` 转为 Blender 的 `(x, −z, y)`。平面原点为北纬 40.915°、西经 73.123°，零标高约为 NAVD88 的 43.38 米。草阶及运动区经过局部加密。运动区的 2 米地形网格由 `arena/terrain.py` 读取 `stadium.js` 的嵌入数据，在建立地面采样器前加入。

地图轮廓来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，衍生数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，可在随附网页的「来源」页下载。地形与高度依据 [NYS ITS 与 USGS 的 Long Island 2024 测区](https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer)、[LAS 分幅](https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1)与[纽约州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)。树位、楼高、门窗、家具和遮挡处结构存在推断。校园照片用于比照，没有剪入影片。摄影写实是创作目标，未进行照片级盲测。

环境光、树形和表面扫描选用 [Poly Haven](https://polyhaven.com/license) 与 [cgbookcase](https://www.cgbookcase.com/textures) 的 CC0 素材。人物使用 [MakeHuman Community 的 CC0 资产](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md)，水鸟以 Mint 的[绿头鸭](https://mint.gg/free-3d-models/mallard-duck)和[加拿大雁](https://mint.gg/free-3d-models/canada-goose)模型为基础。作者、素材许可和参考影像见交付目录的 `site/credits.html`。使用这些通用扫描的材质只表现视觉特征，未经校园现场采样。

## 从完整源码重新生成

以下操作仅供有完整制作环境、缓存和输入资产的用户使用。单独打开成品无需这些步骤。`StonyBrook.glb` 是基础交换网格，原生场景另有灯光、着色节点、近景植被、人物动作和相机。

先在制作目录的副本中操作。确认已有 `StonyBrook.glb`、`campus.json`、`stadium.js`、各模块资产和 `blender_proofs/assets/sources.json` 及其对应素材。缺少素材清单会跳过原生细节与新增相机。下例在 PowerShell 中使用系统路径上的 Blender 4.5 LTS。`tune` 会写入同目录的 `StonyBrook.blend`，请保留手工修改过的原件。

~~~powershell
$blender = (Get-Command blender.exe).Source
& $blender --background --factory-startup --python-exit-code 1 --python blender_scene.py -- import
& $blender --background --factory-startup --python-exit-code 1 --python blender_scene.py -- tune
& $blender --background --factory-startup --python-exit-code 1 --python blender_scene.py -- verify
& $blender --background --factory-startup --python-exit-code 1 --python blender_scene.py -- proof 5 58 64
~~~

`import` 写入导入缓存，`tune` 建立原生场景。换过 GLB 后要重做导入。`verify` 重新打开文件检查相机、动画、植被和材质连接。`proof` 在 `blender_proofs` 输出低采样预览。相机来自 `blender_scene.py`、`blender_detail.py`、`cinematography.py` 和 `interiors/shots.json`。场景编辑可参考 `cast/MOTION.md`、`woodland/README.md`、`lagoon/README.md` 与 `stadium.md`。
