# 树木、Roth Pond 岸线、王中心与行政楼

本清单按 2026 年 12 月 15 日的局部验收版本编写。文件名以项目根目录为起点。以下资源需要合入同一版校区工程，单独拷贝这些文件无法运行全校漫游。

## 如何交付

| 用途 | 需要带走的文件 |
|---|---|
| 离线浏览器 | `botany.js`，`woodland/` 下的 `assets.js`、`zodiac.js`、`wang.js`、`skeleton.js`、`administration.js`、`garden.js`。这七个文件共 30,009,990 字节，三组网格与图像均内嵌，支持 file:// |
| 可再次生成的 Blender 场景 | 在前述网站源码与全校 GLB 导出程序的基础上，增加 `woodland/studio.py`、`woodland/lod.py`、`woodland/garden.py`、`woodland/wang_lighting.py`、`woodland/wang_film.py` 和 `woodland/art/` 全部 38 个文件，后者共 58,788,479 字节。保留导出时相同的 `campus.json` 和 `relief/native.py` |
| 原始制作过程 | 增加 `woodland/sources.json`、`get_sources.py`、`prepare.py`、`root_flare.py`、`twigs.py`、`atlas.py`、`pack.py`、`majunga.py`、`zodiac.py`，以及本文和同目录的 `README.md`、`WANG.md`、`STEMS.md`、`GARDEN.md`、`ADMIN.md` |
| 可选复测 | `woodland/` 下的 `checktrees.cjs`、`grovecheck.cjs`、`look.cjs`、`study.py`、`preview.py`、`lodtest.py`、`garden_check.cjs`、`base-roots.cjs`、`well.cjs`、`base-bpy.py` 和 `wang_tools/` 内的六个脚本。复测依赖完整工程，输出写入 `woodland/proof/` |
| 不随包交付 | `woodland/raw/`、`woodland/proof/`、`woodland/deps/`、`woodland/__pycache__/`。这里的照片、规划图、截图和绘制草稿只供研究，未嵌入资产 |

树冠制作还需 [canopy 目录的程序和数据](../canopy/README.md)，其中两张 PNG 和 hulls.json 已打包进网页。原始工程的校验表见下方。发布已打包的完整 .blend 时，树皮、叶片和两座建筑的材质图像随场景保存，打开文件无需另装这些脚本。仅 GLB 的树冠为轻量占位模型，近景应使用完整网站或 Blender 场景。

Before the stadium additions, Blender 4.5.17 LTS CPU validation covered 15,748,108 unique tree faces in 25,351 plantings. No degenerate faces were found.

### 共享工程的接线

1. 按项目 `index.html` 的顺序保留 Three.js r160、`data.js`、`relief/grade.js`、`world.js`、`fabric.js`、`interiors/rooms.js` 等公共模块。使用本轮的 `world.js`、`features.js`、`architectural.js`，避免通用建筑挤出、额外屋顶和停车库重复生成。
2. 在 `features.js` 前依序加载 `woodland/zodiac.js`、`woodland/wang.js`、`woodland/skeleton.js`、`woodland/administration.js`。建筑脚本设置 `D.wangOverride` 和 `D.adminOverride`，注册两座建筑的漫游、碰撞、相机、灯光和人物。保留 `lagoon/flow.js` 的水景更新、公共光照与材料脚本、`cast/` 的室内阴影和角色模块。建筑几何若变更，需重算对应的室内阴影。
3. 在 `botany.js` 前加载 `woodland/assets.js`。共享构造程序先建立既有树批次，再调用 `addCanopies(parent)`、等待 `branches.ready`，并在渲染循环中执行 `branches.update(t)`。同位置重复绘制可沿用实例。保留 `D.measuredGrove` 和已经排除重复树位的 `D.trees`。八张湖边长椅由 `D.shoreSeats` 注册，`frontage/roth.js` 通过 `D.shoreSeatNear` 避开座面和前方落脚区域。湖水、水鸟、沿岸宿舍与其他地被由全校场景提供。
4. 通过全校的 `?render&model` 路径导出 GLB。导入 Blender 后运行 `from woodland.studio import apply` 和 `apply(scene, ground)`。传入同一版地形的 `ground(x, z)`，例如 `relief.native.Ground(data)`，返回相对于场景原点的米制地坪标高。脚本替换代理，建立 `05D   Woodland`、`05W   Outlying woodland` 两组共享网格。原生相机、水面和灯光由全集流程设置。仅在视口隐藏远处树木时，请保持渲染相机图标开启。
5. 园艺脚本接入、可复测规则见 [低层种植](GARDEN.md)。在 Blender 的公共房间照明之后，调用 `from woodland.wang_lighting import wang`、`wang(ground,patch)` 一次生成 29 盏独立面光源。在全集水面与薄玻璃完成后执行 `from woodland.wang_film import apply as water_bells` 以及 `water_bells(scene)`，处理玻璃、四座水钟、832 颗细小水珠及 12 盏局部补光。王中心室内的四组静态环境反射由 Cycles 生成并内嵌在 `woodland/wang.js`，详见 [王中心](WANG.md)。

树木近景补模、树干材质的五个新增 CC0 图源及九张贴图索引见 [树根、树皮及土面](STEMS.md)。保留了最初模型的树皮原图以支持旧版复测。当前程序从 6 个 npz、季节配置及新旧纹理构建场景。

## 制作与复测

制作环境为 Windows、Python 3.10.19、NumPy 1.26.4、SciPy 1.15.2、requests 2.34.2、PyMCubes 0.1.6、fast-simplification 0.2.0、Blender 4.5.17 LTS。以下命令在工程根目录执行。已生成的资产可直接使用。若需要修改，再在工作副本中按顺序重建。第一步会下载或验证 45 个 CC0 文件共 873,270,985 字节，其他步骤读取本地文件。保留人工校对的 `woodland/art/season.json`，其中包括局部色表、株形和六个补测点。喷头程序导入 `majunga.py` 的共用网格工具。

```powershell
$blender = '.\blender-4.5.17-windows-x64\blender.exe'
python woodland/get_sources.py
python woodland/prepare.py
python woodland/twigs.py
& $blender --background --factory-startup --python-exit-code 1 --python woodland/atlas.py
python canopy/sources.py
python canopy/fit.py --save
node canopy/bake.cjs --save
python woodland/pack.py
python woodland/majunga.py
python woodland/zodiac.py
```

测试使用 Node 24.24.0、Playwright 1.62.1 和本机 Chrome。需让 Node 能导入 `playwright`。测试读取项目入口、`GLTFExporter.js`、`export.cjs` 和 `glb-stream.cjs`。按顺序运行下列命令，避免多个浏览器抢写同一测试页面。该组测试无须往期场景文件。

```powershell
node woodland/checktrees.cjs
node woodland/checktrees.cjs --model
node woodland/grovecheck.cjs mall --bench
& $blender --background --factory-startup --threads 6 --python-exit-code 1 --python woodland/study.py -- study --areas 5 22 24 29
node woodland/look.cjs wcproxy 0 2 4 39
& $blender --background --factory-startup --python-exit-code 1 --python woodland/preview.py -- wang
node woodland/look.cjs adproxy 0 1 3 24 29 32
& $blender --background --factory-startup --python-exit-code 1 --python woodland/preview.py -- admin
node woodland/look.cjs treeproxy 2
& $blender --background --factory-startup --python-exit-code 1 --python woodland/preview.py -- treeproxy
& $blender --background --factory-startup --python-exit-code 1 --python woodland/preview.py -- belt
& $blender --background --factory-startup --threads 6 --python-exit-code 1 --python woodland/lodtest.py -- --save-proof
```

### 局部验收记录

| 检查 | 结果 |
|---|---|
| 王中心 | 在全校漫游中复测 121 个机位和 17 条路线，共 8,832 个采样点。入口新铺面 875 条射线和门内桥 21,389 条射线均无漏面。接触阴影匹配 38 组网格，252,544 个顶点与 2 张地坪。局部版本独立导入 97 个网格、466,815 个三角面、48 张打包图像，12 个喷头均超过 6,000 面，4 处水面法线向上。原生水钟初次应用和重复应用的网格、物件、光源、材质及多边形数量一致。复测命令见 [王中心](WANG.md) |
| 行政楼与停车库（初版，后续车库另行调整） | 4 条双向路线共 5,514 个采样点和 2 个相机起点通过。每个采光井各取一条向上射线，12 条射线仅命中透明罩。独立导入 370,779 面、44 张打包图像和 4 盏灯。两组建筑网格全部坐标有限，面积为零的三角面均为 0 |
| 恐龙陈列 | 头骨和牙齿 46,550 面、胸腔及肩带 43,696 面、左右后肢 11,600 和 11,598 面、尾部 19,798 面。量化后每条边有两个相邻面。联合测试导入保留全部 133,242 面 |
| 原生树木（体育场补测前） | 492 个测绘点、6 处院落实测补树、67 棵既有近景树共 565 棵，原生 11 套网格。外围 24,786 棵共用 33 套网格，三档分别 2,259、12,796、9,731 棵。全场合计 25,351 棵，44 套新主干均已验证面面积为正 |
| 体育场与网页树冠 | 体育场补入 15 株，三处原本与灯杆重合的记录平移到相邻树冠。近景共 580 株，连同外围共 25,366 株。[制作与复测](../canopy/README.md) 及 [观察与材料](../canopy/REFERENCES.md) |
| 网页与 GLB | 网页 5 档树木主几何共 746,692 个唯一三角面，Node 离线用 390 组连续相机位姿复测实例槽位，同相机重复调用未发生冗余上传。GLB 近景树冠共 513 株代理，10 个共享网格共 348 个唯一三角面。两种模式的非有限顶点和零面积面为 0 |
| 首版机位对比 | 45 个全站机位各 4 次预热后读像素计时，共 180 次。1280×720 窗口下，树木平均每帧 381.4 万面降至 128.3 万面，全站平均 735.7 万面降至 482.3 万面。帧时中位数为 23 与 20 毫秒，95 分位数为 43 与 52 毫秒。其他工作同时占用图形设备，计时仅供参考 |
| 根颈及土面 | 75 个机位同场轮换，600 帧同步读回。网页额外增加 1,163,674 字节，提交绘制次数相同。帧时中位数为 20.00 与 20.10 毫秒，95 分位为 40.37 与 44.53 毫秒。来源、测试范围和限制见 [近景树木](STEMS.md) |
| 首版同场逐帧对照 | 在一个已加载的校园中保留前后两组树，预热后同一机位以 AB 和 BA 交替顺序绘制，每版各 8 帧，共 720 帧同步读取像素。45 个机位的非树木面数逐一相同。全图平均 749.83 万面降至 496.65 万面，树木面数减少 66.4%。帧时均值从 20.166 降至 19.658 毫秒，中位数从 20.35 降至 20.25 毫秒，95 分位数从 34.705 降至 33.905 毫秒。33 个机位的中位帧时更短。总体表现接近，未见与面数降幅成比例的加速 |
| 首版保存与冷启动 | 使用先前的行政楼与代理隔离测试 GLB，完成新版植被替换后 71 张图片全部打包。736,730,740 字节的压缩场景重开通过。新增 6 株和其余树在原生层统一配置 |
| 轻量化（体育场补测前） | 四组单点或多点切换、重复调用和还原均通过。测试版全远景树木使用 11 套、12,293 个唯一三角面，保留 25,351 株位置、比例、颜色，连同其他隔离测试物件另存为 81,149,678 字节，冷启动通过 |

如需 EEVEE 快速预览，先在完整场景导入 `from woodland.studio import lod`，再调用 `lod(scene, focus=(117.88,41.98), near=56, far=260)`。相机移动路线可给出多组平面坐标。用 `lod(scene, reset=True)` 在同一会话恢复原有网格链接。若将轻量版本另存为文件，Blender 可能移除未使用的高精网格，应保存原母版。

逐帧对照使用本地保留的旧版本树木脚本与数据。网页复测脚本可在当前交付版本重跑相同 45 组机位。旧版、试拍图与逐帧日志仅在项目复核目录留存。

这些统计对应本轮局部导出。正式全集另含地面、人物、建筑、水体、天空和后处理。三角面与贴图数量不能相加作为全集统计。低采样局部 Cycles 预览仅用于检查造型和光线。

## 证据与推断边界

- 纽约州的 [2024 长岛高程服务](https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer)、[LAS 索引](https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1) 和 [正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer) 支持近景树冠、屋面、地面和路径判断。树冠最高点可偏离树干位置，季节、树龄、树种、枝序和外围树形为视觉推断。
- 对照校方[主轴航拍](https://www.stonybrook.edu/cpdc/_images/cpdc-hero4.png)、[反向秋景](https://www.stonybrook.edu/sasc/_images/Web_Ready-231027_Fall%20Mall_002.JPG)、[秋季植物活动](https://library.stonybrook.edu/2025/10/24/students-enjoy-fall-color-on-a-campus-nature-walk/)、[地球科学楼庭院](https://commons.wikimedia.org/wiki/File:042713-ESS-StonyBrookU.jpg)和[哈里曼楼入口](https://commons.wikimedia.org/wiki/File:College_of_Business,_Stony_Brook_University.jpg)。庭院局部冠轴方向按较高激光回波的水平主轴估算。照片仅作对照，树木的配色和株形为视觉推断。
- [ez-tree](https://github.com/dgreenheck/ez-tree) 提供分枝与锥度思路，[InstancedMesh2](https://github.com/agargaro/instanced-mesh) 展示逐实例视锥裁剪和多层次细节，[GPU Gems 3 第 16 章](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis) 介绍树冠和叶端分层运动及透光。项目独立实现这些方法，未打包这些库。
- 木本使用 Poly Haven 的 [Small Tree 02](https://polyhaven.com/a/tree_small_02)、[Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree)、[Island Tree 01](https://polyhaven.com/a/island_tree_01)、[Fir Tree 01](https://polyhaven.com/a/fir_tree_01) 及 cgbookcase 的 [Maple Leaf 01](https://www.cgbookcase.com/textures/maple-leaf-01)、[Oak Leaf 01](https://www.cgbookcase.com/textures/oak-leaf-01)、[Oak Leaf 02](https://www.cgbookcase.com/textures/oak-leaf-02)。这些网格与扫描图使用 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)，详见 [Poly Haven 授权](https://polyhaven.com/license)、[cgbookcase 材质授权](https://www.cgbookcase.com/textures?category=All)、[作者、树种处理与岸线数据](README.md)、[原始下载与 SHA-256](sources.json)。
- 建筑轮廓及 Roth Pond 路线和部分长椅来自 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，适用 ODbL。对应 [王中心](https://www.openstreetmap.org/way/60911998)、[行政楼](https://www.openstreetmap.org/way/60912000)、[停车库](https://www.openstreetmap.org/way/54509111)。岸线路径与长椅标识见 [岸线记录](README.md)，其余长椅、碎石和地被按正射图与环境推断。请在最终署名与数据来源中保留 OSM 标注。
- 王中心参照 [校方介绍](https://www.stonybrook.edu/wang/about/)、[场馆导览与公开平面图](https://www.aa2sbu.org/aaezine/Wang/WangCenter2007GuideUpdate2012.pdf)、[生肖展廊](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-zodiac-gallery.php) 和 [主展廊](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-main-gallery.php)。[完整记录](WANG.md) 说明门厅、餐饮、动线及水景依据。生肖头像、彩旗、餐台和灯具为原创近似形体，部分服务翼仅有外观。水庭的东侧折桥依据[纽约州 ITS 最新正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)及点云定位，树种和装饰按影像近似。GLB 保存水柱静态网格，网页实时更新高光。原生 Blender 通过可编辑形态键和程序纹理制作四座水钟。
- 行政楼参照 [校方入口照片](https://www.stonybrook.edu/commcms/cdo/_images/Web_Ready-210427_Spring%20Campus_063.JPG)、[北入口雨棚](https://www.stonybrook.edu/far-beyond/img/student-life/admin-entrance.jpg)、[楼层入口说明](https://www.stonybrook.edu/sb/map/ada/administrationbuilding.html)、[SBUnique 导览](https://www.stonybrook.edu/commcms/brookology/_pdf/SBUnique.pdf) 和 [陈列照片](https://www.theodysseyonline.com/stony-brook-university-70-million-year-dinosaur-skeleton-replica)。[完整记录](ADMIN.md) 另列入口与展厅视角。骨架为程序雕塑，解剖形状近似。柜台办公陈设和内部楼梯位置为估计，停车库只表现外观。
- 场地照片、参考正射图和规划图仅作为观察依据。楼内路线供虚拟浏览，不能据此判断现实通行或无障碍情况。CC0 只指上述开放树木模型与扫描素材。地图数据、外部参考与整座重建场景分别适用其来源条款。

## 文件校验

以下摘要对应交给合并流程的源文件字节。后续重建、压缩或换行转换可能改变摘要。另行更新的共享工程与本文自身不计入表内。

| 分类 | 路径 | 字节 | SHA-256 |
|---|---|---:|---|
| Web | `botany.js` | 65478 | `55f5b0d54fb962ecb87513e845383811026e807930a6cece94ac6b0335fa12dc` |
| Web | `woodland/administration.js` | 94874 | `e716d3a0728453e505443ea4cc4ea2656cb1e0d4b92ade66e91e8cd076cdf3d9` |
| Web | `woodland/assets.js` | 25253653 | `64b5c4df5c5a39e8ae16671b38543fd432958002a487f91b1edd670c625a690d` |
| Web | `woodland/garden.js` | 46615 | `d3d833b3d2bef874709eebfa8943b62a219c947f4afa8bb920128f6fbcb9c2ba` |
| Web | `woodland/skeleton.js` | 2307916 | `fbc4dc80d3c2b1e8d3bf8e170fa9ad9fb3d3e08233007ce4ba992310cfd3e065` |
| Web | `woodland/wang.js` | 692065 | `a7ee91f24352980aace072345999cd90a7c80cb9eee16be5a8039913337b915e` |
| Web | `woodland/zodiac.js` | 1549389 | `366f9c9beeabaa3142181137faca14102ab096aa1d4abe41cf92e8224a41c64a` |
| Blender | `woodland/art/MapleLeaf01_1K_Normal.png` | 1588795 | `1e19423825982625d493567a0cb6cf7d593f27e84759d454c309475d5b20dc99` |
| Blender | `woodland/art/OakLeaf01_1K_front_Normal.png` | 1132637 | `6c4685ac32baaec71db1cf31ad9bd8510b7406f577e5f7f88229aad76e777aa1` |
| Blender | `woodland/art/OakLeaf02_1K_front_Normal.png` | 811060 | `b8941f775a87c060f415d223ca582eccaccf632efd1faefdbd82eee3bc5741f1` |
| Blender | `woodland/art/bark_brown_02_diff_1k.jpg` | 659592 | `920fa0bed0c9d78c1d530e99795113afd532d7db746de440f4a85d7c83ed0f1a` |
| Blender | `woodland/art/bark_brown_02_nor_gl_1k.jpg` | 1015623 | `0d5e691e8ad8bcd093a3587887fda2a6b4a948b5708a4f256f7919584c6eb857` |
| Blender | `woodland/art/broad.npz` | 10045120 | `55461a317f68fcdbcc4a47fe62011fa3a7cbb9477c335324d182f0dea57bef40` |
| Blender | `woodland/art/fir.npz` | 3001332 | `a9eac3b459f1309f43963968d1c491779532ab40f51f9c063b592e112985bbe5` |
| Blender | `woodland/art/firB.npz` | 2084420 | `83b80590e8ac1f3e760d4cc942a30f1413806a7e6fc8f0d62bdd04591c8858c2` |
| Blender | `woodland/art/fir_tree_01_bark_diff_1k.jpg` | 776567 | `a5d25150ba1bee10008c039f98aa3c73b4477a404d6715c511ca9b5b0f4a9077` |
| Blender | `woodland/art/fir_tree_01_bark_nor_gl_1k.jpg` | 1137533 | `6a570ab53ab2249ecdfa93e7d3b9a8a2cb1a8ad391400e5a64c708914779b2c3` |
| Blender | `woodland/art/fir_tree_01_trunk_a_diff_1k.jpg` | 789806 | `cfb646cbc4b6cb2db410eb4342174ebe7812a4ae03520491e788722cf1867286` |
| Blender | `woodland/art/fir_tree_01_trunk_a_nor_gl_1k.jpg` | 997355 | `9d46c05be22de0dcc4af7e3703fde4c7397644b9faeff4914c0469a6bde99caf` |
| Blender | `woodland/art/fir_tree_01_trunk_b_diff_1k.jpg` | 687662 | `9d39263a9243a4b6cd669de5e3a504eae32d52f5ab48e471cad5f7e52e052508` |
| Blender | `woodland/art/fir_tree_01_trunk_b_nor_gl_1k.jpg` | 915273 | `5e498ee6fee29437196085620c978346ba6731edad8bfc2a2642868f8bf64efe` |
| Blender | `woodland/art/forest_ground_06_diff_1k.jpg` | 851532 | `2bcfe6e3de263e50c236b1e7db09b674a4385e79f8906c94dce4c9d10afa7e18` |
| Blender | `woodland/art/island_tree_01_branches_diff_1k.jpg` | 528304 | `bee5ec22196e9e31ad0c95a5a9b4636571cc0124d5bb27a92f1e307d289cc60d` |
| Blender | `woodland/art/island_tree_01_branches_nor_gl_1k.jpg` | 819101 | `2d67393ba76a0f49cf965fa0c99d8c16268e71e87b1203d35539bfdb971a514e` |
| Blender | `woodland/art/island_tree_01_diff_1k.jpg` | 791327 | `51bff9a3a6ed7d89ff4c73f01708b7267ed8d7a82b0cb12343741894f708218f` |
| Blender | `woodland/art/island_tree_01_nor_gl_1k.jpg` | 1207134 | `ca22e428e1b1ebac47b2fc67ec355700c8779d6628d2fc6c3ebae9002988f63e` |
| Blender | `woodland/art/jacaranda_tree_branches_diff_1k.jpg` | 531544 | `5a4fe735f0c346cec83b6b444a0169fc14d2b31bbb7b26e26b1b6c726b6e06f6` |
| Blender | `woodland/art/jacaranda_tree_branches_nor_gl_1k.jpg` | 819101 | `2d67393ba76a0f49cf965fa0c99d8c16268e71e87b1203d35539bfdb971a514e` |
| Blender | `woodland/art/jacaranda_tree_trunk_diff_1k.jpg` | 896938 | `e5582fba664a9255252d1ee8088f75ad557f07360aa7f4513f2b2f1577e90be9` |
| Blender | `woodland/art/jacaranda_tree_trunk_nor_gl_1k.jpg` | 1096100 | `b2ad4e5daf8ec3fb87ba6c5f38e6a6924c9a6adebec20389f503e42da5d04587` |
| Blender | `woodland/art/pine_bark_diff_1k.jpg` | 837641 | `89ddfbff0388d30caff902ba600cdf75eb1e651ca71ece6594b5a9b27abb47ab` |
| Blender | `woodland/art/pine_bark_nor_gl_1k.jpg` | 1178440 | `666e5f175a010f12577687dd8029125bff99110e6a97958afb295b34266437db` |
| Blender | `woodland/art/season.json` | 3261 | `5fbd5f15228a8cfdb957078e4b0d437f5127f687dd5e58b7bcb4d3f7c67e2d72` |
| Blender | `woodland/art/sprays.png` | 2263020 | `b211908510c1c6268d2b719b9d918046892b785304109ef338a015bda14a9272` |
| Blender | `woodland/art/spreading.npz` | 7292228 | `534ba90d6727379ea94fb95f367482ae287f709bf131772302712b7cc80605de` |
| Blender | `woodland/art/tree_bark_03_diff_1k.jpg` | 1046404 | `2b48c669a1787d708b1c10b3c726fddf9007099d5eb8873e316d388a8079a12b` |
| Blender | `woodland/art/tree_bark_03_nor_gl_1k.jpg` | 1255491 | `36d355a7cb1d5158aa4ae8d36792ec1a4e47434063d7d13d0c56dfeb805c237f` |
| Blender | `woodland/art/tree_small_02_branch_diff_1k.jpg` | 449977 | `a71b768e330c0c6cca097e30314f6b4e842ef724a1370f6aab14b4434eec64cb` |
| Blender | `woodland/art/tree_small_02_branch_nor_gl_1k.jpg` | 581596 | `a2efae9e7fede259601188cd5cb7e561fc502bd87e04d862a9532b2d8e647a62` |
| Blender | `woodland/art/tree_small_02_diff_1k.jpg` | 863246 | `4e0093f407b3a1120a36de49a48ebe5a465a9a9b77e361c7a3e66866e115e404` |
| Blender | `woodland/art/tree_small_02_nor_gl_1k.jpg` | 1228646 | `9c83be074c950ea1b94c732c0c0291b53b9ba357f932d378bafe3ca3b4418871` |
| Blender | `woodland/art/trident_maple_bark_diff_1k.jpg` | 761434 | `d696c36e6a949c27bd069f36f76ff35be8317775818de09c056da6c97f72fcd7` |
| Blender | `woodland/art/trident_maple_bark_nor_gl_1k.jpg` | 1116838 | `043251cdf134af8a472542ab1f0a956e6f20714ec75fe1925150d88c84a7f33c` |
| Blender | `woodland/art/woodtips.npz` | 1191549 | `5d4e91f3affa787b7b115b3f8bc79cb7a7725b2f0736beae1b524c01be302879` |
| Blender | `woodland/art/young.npz` | 5534852 | `9fb67143040a00eb0974aa5a1a5eda55615c6cd9ee2eab02f086e5d166cf69c7` |
| Source | `woodland/ADMIN.md` | 6731 | `288b3041399554cd41e3fc65ce4fff4e5903a7bcbbac225d937678853fdf9eeb` |
| Source | `woodland/GARDEN.md` | 9972 | `4c4278f8e91c4b2be4e02608dd1c6c3ed0f911620754a01074b923ab5df1fb5b` |
| Source | `woodland/README.md` | 13850 | `55b7371b6c993716ad0e21ba95b99dbc8034356e0e15734ff1dfeb968fa8c26d` |
| Source | `woodland/STEMS.md` | 6730 | `fe495ec58bf5cef7054d328ad2bf79fe49b22f98c435bd0e62b657f9524a1690` |
| Source | `woodland/WANG.md` | 15410 | `b285c646ba23d77185714eff755eaee3785073a3459983541bdf73ac92f42724` |
| Source | `woodland/atlas.py` | 9233 | `93663cff9823a6833eb9fe92207b79ac08b429051c180f0426062f9a26f00f86` |
| Source | `woodland/base-bpy.py` | 5072 | `c22910414d55bbdf6f187f2d18d44e38d3e2d7d3c3a7b80975df6c1bfaf030ed` |
| Source | `woodland/base-roots.cjs` | 5647 | `7b29705b5b122861123fe0ef02e00e00cda3f68c0145ecbe12fa8a9c6ad6a278` |
| Source | `woodland/checktrees.cjs` | 4250 | `4b20ce16f907717506771fd1ed5658fbd844616ac7016f1ade553f4b2687c405` |
| Source | `woodland/garden.py` | 4049 | `f24e5b977b4ff10ef231123fe04ee2df4735f858e2dfd4ad6eb0acba6f8c590d` |
| Source | `woodland/garden_check.cjs` | 3526 | `1bca572b3583e0cc80c750524620b882e63a5612313e0cd435acfdcdeb014cc8` |
| Source | `woodland/get_sources.py` | 1710 | `b93ff6fbedf92345bf3a15c8a33ce247d412908bc13decd188a53d1bb3350517` |
| Source | `woodland/grovecheck.cjs` | 5729 | `f28ba8e98f7d06ce0e5d6d70248795f7f05f05642db35159fb4d2b2163e27368` |
| Source | `woodland/lod.py` | 4710 | `f80b92171336af706cbc1bc1864900815d522b4249e91b4f6c100f15f3e685ec` |
| Source | `woodland/lodtest.py` | 1761 | `722a2619c50af66ba869d76bd80bc830589f5be4e56b7193958c4044b817a6dc` |
| Source | `woodland/look.cjs` | 21969 | `a83efa96a7c6a155524f44091258a7c75ab450d005297455f4c6f1ef829a9d33` |
| Source | `woodland/majunga.py` | 19137 | `f102f97a18e1f13a4823a9fdb4347aba8c11e654aac7b2303ec173145b8d785c` |
| Source | `woodland/pack.py` | 7983 | `534dbe370a29c078ce3062d411384badc5c60c78abaabf3e82379d7fbd235483` |
| Source | `woodland/prepare.py` | 16088 | `c35b12f9e1dca40c38e266ffe2bd39f9aab499158d5d59165c4ec5da7f77e7b8` |
| Source | `woodland/preview.py` | 8480 | `ef8281e598629a53a08478641fdc56bfe1d395f3cb610abc694c25702dbb09a6` |
| Source | `woodland/root_flare.py` | 8764 | `4e219cf3ef838ee9e2bdb87d1795265f9cd0309a5aa03004cf39e26210620d2f` |
| Source | `woodland/sources.json` | 7618 | `7e6b2d4cfa17aa132973f177350559062df80b0337ef8801d3bd998546edca6d` |
| Source | `woodland/studio.py` | 38250 | `024a15855b0ac27be018d514dd0c095b92568da0e61987ef0377123c8e12662c` |
| Source | `woodland/study.py` | 5543 | `8088073cd976df4f09a99fce62bbcb4407148c93afa70a341a09ea099bcfc5af` |
| Source | `woodland/twigs.py` | 6175 | `ac0b7fcc45c3437e0a638ce61413f49795f8f00eb1c363656dd69563f4a72397` |
| Source | `woodland/wang_film.py` | 19715 | `c62bc174e27f1a11250bcb7fc0e7e53c1be6fe7c067bc75b52e2465b40adeeca` |
| Source | `woodland/wang_lighting.py` | 2017 | `4630478849e600b115c0238df9d521fb35526084634ed0c8cf3feb7a994ff3a0` |
| Source | `woodland/wang_tools/wang-ao.py` | 885 | `39ef8a142e257404c634dccabdea75e57c2f7a3f2037940f8ac0fda8f0cbc4c5` |
| Source | `woodland/wang_tools/wang-bpy.py` | 7676 | `98ae398ad056128075e993a0381db7eef9b61e46ec94b9e88510ac6800c0ca0e` |
| Source | `woodland/wang_tools/wang-check.cjs` | 19257 | `40bfc7092f55f97272ca02e5d398cbef03cc09ee1f41bf0760d4994aff1c2ef6` |
| Source | `woodland/wang_tools/wang-export.cjs` | 4340 | `427503e2876f4d05968f6853abda5a553e2b666d1c0efb667a48d798face5e78` |
| Source | `woodland/wang_tools/wang-film-check.py` | 6807 | `88bae6a4d2a6928765247a9bb9ccedd61e91eef7195e4eb29f9a938d79d543b6` |
| Source | `woodland/wang_tools/wang-probes.py` | 1595 | `7edf6a84c1ac3bd37d02a99b63e48dd487d3fd647791b862879d99812dc7c722` |
| Source | `woodland/well.cjs` | 3712 | `b9de6208bf73498dd48548c1c030c1e3b015e80bcdc407f31039a47adaf62bbc` |
| Source | `woodland/zodiac.py` | 14114 | `271ceb5d4b52c0c771266b8e42bb4767cbfd1c0a7286cc5b5399cc14ae8189ba` |
