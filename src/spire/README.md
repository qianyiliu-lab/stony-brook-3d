# 王中心外立面与塔顶

`spire/exterior.js` 生成 Charles B. Wang Center 的外部围护、屋顶及塔尖。它与 `woodland/wang.js` 的门厅、天井、室内展廊、池庭和漫游定位共用坐标。浏览器离线运行，不读取第三方照片、外网瓦片或验证文件。

在加载 `woodland/wang.js` 后、第一次调用 `addWangCenter` 前加载 `spire/exterior.js`。只需要这一个新增 Web 文件。没有脚本时，建筑钩子沿用最初的简化外部模型。独立对照的原版与回退版均有 466,819 个三角面、99 个网格，按网格名汇总的三角面数量一致。

## 建模依据

- [石溪大学的王中心介绍](https://www.stonybrook.edu/wang/about/our-mission.html) 提供建筑师、建造年份、百英尺八角塔及入口背景。[学校会务部门](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-theater.php) 提供场地资料。项目已有的 800 × 856 正南照片用于手工读点，不作为模型贴图。
- [AA2 SBU 的王中心导览册](https://www.aa2sbu.org/aaezine/Wang/WangCenter2007GuideUpdate2012.pdf) 第 30 页西入口、第 33 页塔顶结构与第 46 页西南航片，连同施工图像用于核对相邻钢构件、三座红色门廊、玻璃幕墙的走向以及檐口层次。早期航片的屋面颜色与较新的州正射不一致，模型采用接近后者的深灰色。
- [纽约州 2024 长岛数字高程](https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer) 与 [LAS 索引](https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1) 对应项目本地的原始点云。`survey.py` 从 EPSG 6347 转至项目局部米制坐标，高度为 NAVD88 减去 43.38 米。王中心轴系原点为 Three.js 的 x=277、z=−93，方位旋转 0.157 弧度。
- [纽约州最近期正射影像服务](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer) 只用于辨认屋面材料、机械设备、草坡和采光井。不同高度的对象可能有投影偏移，影像未直接铺贴到模型。
- [OpenStreetMap 60911998](https://www.openstreetmap.org/way/60911998) 的轮廓来自项目已有底图，© [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。保留了原项目的署名和数据许可约定。
- 反光板材质参考 [Khronos 的 glTF 干涉层扩展](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_iridescence/README.md) 和 [Three.js 导出器](https://github.com/mrdoob/three.js/blob/master/examples/jsm/exporters/GLTFExporter.js)。可选的 `spire.finish.apply()` 可在 Blender 4.5 导入后恢复介质涂层上 361 nm 的近似干涉膜。[Blender 4.5 手册](https://docs.blender.org/manual/en/4.5/render/shader_nodes/shader/principled.html) 说明此功能仅作用于 Cycles 的非金属部分。这些参数是视觉近似，未实测原构件光谱。

## 测量与限制

从项目 LAS 中抽取 47,332 个回波。塔顶区域有 441 个高处回波，其中用于拟合七层外框的是 138 个。按七组中位高程做线性拟合，层距为 1.8677 米。模型外框的标称高程与这七组中位数的平均绝对差由 0.394 米减至 0.019 米，最大差约 0.042 米。四根顶部钢柱按回波中位高程 30.38 米收顶。模型保留 56 块独立反光板、每层连接支架、塔顶横管和开敞空间。

塔心仍对齐既有室内红柱、方形天井和正门轴线。该轴线与点云的局部拟合中心横向相差约 1.64 米。标称高程差只描述各圈之间的垂直节距，不能解释为整座建筑的厘米级测量精度。

`posefit.py` 从 26 个正南照片特征点估计带垂直移轴的针孔相机，使用固定位姿后的标注残差中位数约 2.27 像素，各坐标分量的均方根误差为 4.61 像素。姿态近似于建筑摄影的透视校正。参照照片也参与了檐口修改，结果仅表示资料内拟合。

屋面检查固定了 11 个矩形或弧形取样区域。选取分类码为 1、局部高度介于 −4.61 至 9.90 米的单回波，对导出 GLB 的所有三角面做竖直射线求交，取每个位置的最高面。所有版本都使用相同的范围和回波。另在北侧选择一块草坡和一段后勤铺地，同时纳入地面回波。下表以米为单位，均为建模资料内的高程差。

|取样区域|回波数|原中位绝对差|现中位绝对差|原平均绝对差|现平均绝对差|
|---|---:|---:|---:|---:|---:|
|11 组屋面|3,106|0.918|0.051|1.308|0.395|
|东北草坡|681|0.932|0.024|0.979|0.038|
|西北铺地|341|5.824|0.035|5.265|0.098|

屋面高差在 25 厘米以内的样本从 31.6% 增至 79.9%，第 90 百分位的绝对差从 3.488 米降至 1.490 米。出入较大的区域包括天井两侧。那里部分回波落在约 −0.7 米的位置，低于公共展廊的天花板。模型保留既有楼层和灯具，仅将屋面较高的外层压低约 13 厘米。中央台地的平均绝对差仍有 1.393 米。

东北侧草坡由十道横断面构成。西北铺地的主要台面约在 −5.34 米，狭窄的下沉区约在 −6.92 米。高程突变有点云支持，台阶宽度、铺装错缝与栏杆形式为推断。南门前的植被参考正门照片，以有固定朝向的弯折枝片、叶片遮罩和立体草叶组成。颜色、密度和种植范围仅表达拍摄时的观感，不代表当前季节或具体树种。

轮廓、采光塔、曲墙与两侧小门廊综合参考了摄影和测绘资料。幕墙接缝、排水边、服务机柜、玻璃颜色和支架截面存在推断。两座次入口保留闭合玻璃门，主入口维持原有漫游路线。

## 验证

在完整工程根目录使用本地 Chrome、Playwright、Three.js、Blender 4.5，以及带有 NumPy、SciPy、Numba、laspy 和 pyproj 的 Python 环境。测量需要 `lidar/raw` 中的原始点云。验算过程数据进入 `spire/proof`，摘要写到 `spire/REPORT.json`。只运行离线模型时无需这些验证文件。

```text
python spire/survey.py fit
python spire/posefit.py
node spire/audit.cjs previous --live --fallback --glb
node spire/audit.cjs latest --live --glb
python spire/deckfit.py previous latest
python spire/bankfit.py previous latest
python spire/clearance.py latest
blender --background --factory-startup --threads 3 --python-exit-code 1 --python spire/native.py -- latest film 0
node spire/audit.cjs gate --campus --live --deployed --film 0 2 14 32 33 42 52 56 59 62 64 67 74 76 79 80 81
python spire/report.py latest gate previous
```

`audit.cjs` 记录几何非有限值、零面积、法线方向、室内环境遮蔽图层和脚本哈希。真实场景需加 `--campus --live --deployed`。独立预览可用 `--live --draft --terrain`，其天空、植被及曝光只用于诊断。影片验证取 `picture/moves.js` 和 `picture/lens.js` 中的 arch、spire 实际轨迹。图 56 是原始拟合相机，画面右下方可能遇到近景路灯，59 至 61 略微移开了机位。

`clearance.py` 从实际 GLB 提取新增外部网格，先检查三角面包围盒，再逐面裁剪，核对九处室内区域以及南门前的四段通道。该检查只覆盖列出的通行范围。`roofscan.py` 可另外采样竖向剖面，帮助发现不同屋面交界处的空隙。施工阶段的 `stage.py` 仅供初次接入前测试，已接入的工程请使用上述 `--live` 命令。
