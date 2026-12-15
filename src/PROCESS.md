# 光落庭间 II · 石溪大学主校区重建手记

从学术广场喷泉向北看，梅尔维尔图书馆的柱廊掩在树间，另一侧的草坪逐级落向斯托勒艺术中心。站在广场上，最容易看出这两栋楼的高差。沿台阶走下去，视线会从树冠落到玻璃门、栏杆和室内的灯光。这条步行路线串起了第二版的地形修订、建筑细化和五处公共内景。

本项目以纽约州石溪大学西主校区为中心，选取一个想象中的秋日。它是独立创作的三维校园。**摄影写实是创作目标，项目未进行照片级盲测。** 画面无法证明某天的现场状态。通行、开放时间和无障碍路线请查询[石溪大学官方地图与出行信息](https://www.stonybrook.edu/about/maps-and-directions/)。

## 从地图到草阶

1. **校准平面。** 参照[校方校园图](https://www.stonybrook.edu/far-beyond/downloads/pdf/maps/campus-map-1-22-ada.pdf)识别地名和步行区域。道路、建筑轮廓及水岸以 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的数据为基础，再以[纽约州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)核对铺装和朝向。网页「来源」页提供 `campus.json` 和 `data.js`，其中的衍生数据库遵循 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。
2. **分开地面与表面。** [NYS ITS 与 USGS 的 Long Island 2024 测区](https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer)提供 1 米裸地高程模型。与研究区相交的 [11 幅 LAS](https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1) 共 115,151,454 个点，裁切并剔除噪声等回波后保留 54,954,079 个。用屋顶或树冠表面的高度减去当地地面高程，获得相对高度。天线、机房及重叠的树冠会带来误差。片中的点云按高度着色，颜色没有测量含义。
3. **让高程落到脚下。** 原点位于北纬 40.915°、西经 73.123°，相对标高零点约为 NAVD88 的 43.38 米。网页坐标按米计，X 向东、Z 向南、Y 向上。草阶和图书馆周边按地面回波修订坡面与平台，运动区另设局部地形网格。桥面、通道和水岸保留独立高差。
4. **回看误差。** 在草阶中央选区，模型与 3,404 个地面回波的绝对高差中位数从 2.85 米降至约 0.027 米。该结果取自制作时使用的同一批回波，仅说明该处的拟合情况。其他区域、楼梯踏步和单个入口不具备这样的精度保证。复核范围与原始统计见源码的 `relief/validation.json`，投影和缺失值处理见 `lidar/README.md`。

## 五处公共内景

| 建筑 | 可以观察的空间 | 复原依据与取舍 |
| --- | --- | --- |
| 梅尔维尔图书馆 | 天光长廊、北阅览室弧梯、自习桌和二层书架 | 从[外立面照片](https://commons.wikimedia.org/wiki/File:Melville_Library.jpg)核对柱间与窗带。室内书籍、家具和读者按场景编排。 |
| 斯托勒艺术中心 | 门厅、候场区、主厅观众席和音乐会舞台 | 对照[场馆资料](https://www.stallercenter.com/about/history)处理空间层次。三角钢琴按本片乐谱运动，舞台布置为创作设定。 |
| 王嘉廉中心 | 生肖水廊、中心天井、天窗画廊和茉莉餐厅 | [中心介绍](https://www.stonybrook.edu/wang/about/our-mission.html)与[建筑导览册](https://www.aa2sbu.org/aaezine/Wang/WangCenter2007GuideUpdate2012.pdf)帮助核对塔身与入口。七层外框高度另用点云拟合。 |
| 行政楼 | 招生大厅与玛君龙展厅 | [校方导览](https://www.stonybrook.edu/commcms/brookology/_pdf/SBUnique.pdf)记录了恐龙展陈。展架和相邻空间参照可见部分搭建。 |
| 学生活动中心 | 大厅、北入口、市集、餐厅与楼座 | 对照[校方场地介绍](https://www.stonybrook.edu/commcms/studentaffairs/for/building_highlights/student_activities_center.php)组织入口和就餐空间。摊位、灯饰与餐桌布局有所简化。 |

五处均只选取部分公共空间。校方照片、设计资料与公开影像的拍摄年份和镜位不同，遮挡处的结构、门窗尺寸、楼层衔接和室内陈设需要推断。外围宿舍、停车区和远处楼群保留较低细节。没有全校逐室扫描、同步多机位拍摄或经过相机标定的全景纹理重建。

## 近看一面墙、一棵树和一座看台

- **材质与光。** [学术广场](https://www.stonybrook.edu/commcms/studentaffairs/sac/_images/mall.jpg)和[秋日步道](https://www.stonybrook.edu/sasc/_images/Web_Ready-231027_Fall%20Mall_002.JPG)用于比照色彩和空间关系。近看砖墙时，砖缝、粗糙度和表面起伏分别影响阴影与高光。屋面沿接缝加积灰和雨痕，玻璃按视角改变反射。室内桌脚、座椅和墙角加入预计算遮蔽，水面另处理倒影、波纹和跌水。
- **植被与水鸟。** 主广场和罗斯池塘周围用激光回波估算树冠位置、高度、长短轴与朝向。树冠最高点可能偏离树干。结合[校园植物园目录](https://www.stonybrook.edu/arboretum/tree_collection.html)与秋景照片安排常绿和落叶树，未逐株鉴定树种。近处细化分枝、叶脉透光、根部及林下植物，远处简化树冠。绿头鸭和加拿大雁沿池面运动，并留下尾波。
- **人物。** 行人和读者均为虚构角色。网页根据观看距离切换细节，Blender 用骨骼、动作片段和手持物轨迹表现走路、就座和阅读。角色循环、近距离的面部与衣物仍能显露程序生成的痕迹。
- **运动区。** 对照[拉瓦勒体育场](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/lavalle-stadium.php)、[田径场](https://stonybrookathletics.com/sports/2016/8/25/facilities-ston-10-track-html.aspx)和 [Dubin 训练馆](https://www.rvapc.com/works/stony-brook-university-dubin-family-indoor-training-facility/)资料，核对看台轮廓、八条跑道、网球场与膜结构屋面。西南下穿通道、桥面和东看台楼梯可分层行走。红色座椅、护网、七座灯塔与记分牌独立建模，座位细节和显示内容为示意。

## 90 秒的制作过程

影片《光落庭间》横版为 **1920 × 1080**，竖版为 **1080 × 1920**。两版各 **90 秒、24 帧/秒、2,160 帧**，共用剪辑点和混音，按画幅分别调整构图。片中包含真实软件操作、点云与模型分层演示、WebGL 实时场景运镜、Blender Cycles 原生动画序列和高分辨率静帧推镜。校方照片和外部实景录像均未剪入影片。

| 时间 | 观看线索 |
| --- | --- |
| 0–20 秒 | 从动态喷泉近景升到校园上空，显示点云、地形及草阶。 |
| 20–40 秒 | 查看草叶、读者、墙面材质和图书馆弧梯。 |
| 40–50 秒 | 剧场逐步成形，Cycles 从带噪图像收敛到完成画面，琴键随音乐落下。 |
| 50–75 秒 | 穿过王嘉廉中心、行政楼与学生活动中心，沿跌水运镜转到湖面和水鸟。 |
| 75–90 秒 | 掠过运动场、楼群和广场，收在校园光线的变化中。 |

配乐《光落庭间 II》与声音设计由 AI 辅助完成。旋律为本项目创作，使用 VCSL、VSCO 2 CE 的 CC0 乐器采样，并混入异地公园录音、翻页声、水声和程序拟音。没有在校园现场收音。`music/act2/master.wav` 是影片完整混音，`score.wav` 是独立纯音乐，`loop.mp3` 是网页使用的 70 秒循环版。录音作者、许可、时间表和复现方法见完整源码的 `music/act2/README.md`。

## 各版本与制作文件

| 想做的事 | 入口及限制 |
| --- | --- |
| 离线漫游 | 交付目录打开 `site/index.html`，单独解压网页版则打开 `index.html`。保留相对路径，来源页的外部链接需要联网。 |
| 交换几何 | 交付目录的 `model/StonyBrook.glb` 保存基础网格、材质与静态人物。网页的交互、实时着色和脚本动作依赖浏览器程序。 |
| 编辑和重拍 | 交付目录的 `model/StonyBrook.blend` 另建 Cycles 灯光、材质节点、植被、喷泉、人物动作与相机。详见 `model/BLENDER.md`。 |
| 复核影片 | 源码中 `picture/sequence.py` 记录镜头顺序，`picture/negative.py` 处理镜头来源和裁切，`picture/cut.py` 合成画面与混音。重新合成还需要相应的录屏、渲染序列和静帧。 |

在完整制作环境中，使用 Python 3.10、Node.js、Playwright、Chrome 与 Blender 4.5 LTS。网页变更后可执行 `node capture.cjs qa` 检查交互。需要重新导出时，先备份已有模型，再执行 `node capture.cjs export` 和 `python verify_mesh.py`。原始 LAS、大型扫描缓存和渲染中间帧与可直接观看的成品分开管理。

## 方法参考与署名

[UBC Blender](https://github.com/ZijiaZhang/ubc-blender) 展示了如何将独立楼宇放在共享场地上。石溪项目沿校园步行轴线逐段核对视角，楼宇几何单独生成。[OpenAI Afterlight](https://developers.openai.com/showcase/afterlight) 对反弹光和湿润表面反射的处理启发了本项目的材质观察。网页采用自己的遮蔽、近似间接光与水面反射实现。地理建模方法另参考 [BlenderGIS](https://github.com/domlysz/BlenderGIS)、[OSM2World](https://github.com/tordanik/OSM2World) 和 [StonyCampusAR](https://github.com/Yipps/StonyCampusAR)。

网页使用 [Three.js r160](https://github.com/mrdoob/three.js/tree/r160)，随附 `THREE-LICENSE.txt` 保留 MIT 许可。[Poly Haven](https://polyhaven.com/license) 的环境光与表面扫描、[cgbookcase](https://www.cgbookcase.com/textures) 的叶片、[MakeHuman Community](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md) 的所选人物资产和 Mint 的[绿头鸭](https://mint.gg/free-3d-models/mallard-duck)及[加拿大雁](https://mint.gg/free-3d-models/canada-goose)模型采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。上述许可各有适用对象。作者与链接汇总在网页版的 `credits.html`，具体制作记录见源码中的 `people.md`、`woodland/README.md`、`spire/README.md` 及 `stadium.md`。
