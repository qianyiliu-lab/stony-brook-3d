# Melville、Staller、Roth 与教学区建筑建模说明

## 资料与精度

- 建筑轮廓以项目的 OpenStreetMap 数据为底图。用[纽约州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)和州政府 2024 年长岛机载激光点云交叉检查屋面、退台、庭院和柱线。原点、高程基准与点云来源见项目的 lidar 和 relief 目录。
- [图书馆东侧照片](https://commons.wikimedia.org/wiki/File:Melville_Library.jpg)用于确认凹入窗带、实墙分格、上层窄窗和标牌。东侧柱距取 4.572 米，南侧取 7.62 米，屋面约在场景高程 20.80 米处。坐标 u 轴向东、v 轴向南，原点在世界坐标 (93, −46)，平面转角 0.157 弧度。
- 图书馆南门根据 2016 年公开平面图的 Galleria 中线定位，局部坐标约为 (−43.23, 60.57)，通道净宽约 2.82 米。较西的原入口位置改为橱窗。中廊上方的实体楼板留出长约 60.5 米、宽 9.8 米的开口，抬高到场景高程 14.01 米的天窗采用磨砂透光玻璃和独立窗框。天窗的透明度与光照为视觉估计。
- [Staller 官方外观照片](https://www.stallercenter.com/commcms/staller-center/_images/_generic/Staller%20Center_BeautyShot2.JPG)与现场其他公开照片显示了入口外梯、圆弧平台、挑廊、广告屏和休息区。前厅门槛高程约 −4.17 米，外部阶梯通向 −1.00 米平台。剧目海报为原创示意图。
- 主舞台使用[官方平面图](https://www.stallercenter.com/_images/_images/StallerCenterMainstageGroundPlan.pdf)、[剖面图](https://www.stallercenter.com/_images/_images/StallerCenterMainstageSection.pdf)、[座位图](https://www.stallercenter.com/contact/_MainStageSeatMap.pdf)和[场地实景照片](https://www.stallercenter.com/_images/_images/ms2-l.jpg)。台口宽 14.1224 米、高 9.0932 米，台口线到后墙 10.3632 米，台唇前伸 3.7084 米，栅顶高 19.0246 米。音乐会布景包括反声板、灯架、扬声器和独立建模的三角钢琴。
- 模型采用座位图未加 BB、CC 两排的布置，27 排共 1,040 个位置，含 1,036 把折叠椅和 4 个轮椅位。[官方技术资料](https://www.stallercenter.com/techinfo/)另列 1,050 人。布景与运营配置有差异，模型不可用于核定容量或疏散。行距、过道、门厅的内部楼梯、操控台和部分室内装修按公开图像与可用空间拟合。室内外参照资料拍摄年份不同，外窗、盲区和临时陈设留有误差。
- Roth 的体量和分层来自同一批点云。两类非对称楼体的布置依据[建筑师访谈及照片](https://www.untappedcities.com/roth-quad-stony-brook-university/)。另比对了 [Mount 正门](https://commons.wikimedia.org/wiki/File:Mount_College,_Stony_Brook_University.jpg)、[Mount 湖岸一侧](https://commons.wikimedia.org/wiki/File:Roth_Quad_-_Mount_College.JPG)、[Gershwin 正门](https://commons.wikimedia.org/wiki/File:Gershwin_College,_Stony_Brook_University.jpg)和 [Whitman 夜景](https://commons.wikimedia.org/wiki/File:Whitman_College_at_Stony_Brook_University_at_night.jpg)。窗帘开合、空调安装、绿篱状态和看不到的立面细节按实景特征估计。
- 新计算机楼参考 [Mitchell Giurgola 建筑事务所](https://www.mitchellgiurgola.com/portfolio/projects/computer-science-building-stony-brook-university/)、[RKLA 景观项目](https://www.rklastudio.com/projects/stony-brook-university.html)及[结构照片](https://siny.org/project/new-computer-science-building-stony-brook-university/)，区分内庭、挑檐、倾斜玻璃门厅、南翼和屋面机房。旧楼对照[校内研究报告封面](https://www3.cs.stonybrook.edu/~mueller/research/rapidCT/old/1_intro.pdf#page=1)。背立面、设备布置和透过窗户可见的室内陈设仅作外观补充。

## 教学区

- [Psychology A](https://commons.wikimedia.org/wiki/File:Psych_Building_A,_Stony_Brook_University.jpg) 及 [Psychology B](https://commons.wikimedia.org/wiki/File:01052013PsychologyB.jpg) 的窗组、标牌、院墙及设备平台分别定位。依据[人文楼主入口](https://commons.wikimedia.org/wiki/File:Humanities_Building,_Stony_Brook_University.jpg)拟合弧形柱面、悬挂式雨篷、环形铺地和屋顶天窗。
- [Javits 外观](https://commons.wikimedia.org/wiki/File:Jacob_Javits_Lecture_Center,_Stony_Brook_University.jpg)与[校方改造介绍](https://mag.stonybrook.edu/inside-out/)用于还原斜向入口、压纹水泥板、门牌、屋顶错层与采光锥。以州正射影像拟合北侧铺地图案，估计圆心在世界坐标 (125.86, 194.47)，三个砖带中心半径约 4.04、6.88、9.81 米。
- [SBS 校方照片](https://www.stonybrook.edu/cce/contact.html)和 [ECC 校方资料](https://it.stonybrook.edu/tech-spaces/ecc-doit-tech-support-central)用于判断双翼、垂直交通核、窗口进深、玻璃门厅和檐口。各楼的窗户以实体收口、玻璃及窗后遮阳层表现，教学区建筑室内尚未按实际房间布置建模。

## 北区

- 以下高程均相对于项目基准面。建筑高度需减去相应一侧的室外地坪高程。正射图的高楼屋顶存在侧向投影偏差，使用点云在局部轴向实测的屋面边界定位，正射图主要辅助识别朝向、管线和表面分区。
- 化学楼依据[北立面](https://commons.wikimedia.org/wiki/File:Chemistry_building,_Stony_Brook_University,_north_facade.jpg)和[南立面](https://commons.wikimedia.org/wiki/File:Chemistry_building,_Stony_Brook_University.jpg)分开建模。场地约 −3.4 米，主体屋面 27.62 米，四座斜向楼梯塔顶约 30.44 米，退台机房顶约 34.52 米。上部四排窗台遵循点云侧面回波约 4.27 米的层间距。机房上层有四组斜向排风箱和三组风机。下方的柱廊、回退入口、连接 Frey Hall 的天桥根据现场影像与点云拟合。隐蔽的底层墙体、管道截面及家具灯具为推定，不提供实验室内部空间。
- 物理楼南面的五组凸窗、下沉门廊、无障碍坡道及公用楼梯对照[南侧照片](https://commons.wikimedia.org/wiki/File:04272013StonyBrookPhysics.jpg)重建。[北侧照片](https://commons.wikimedia.org/wiki/File:Physics_Building,_Stony_Brook_University.jpg)中的塔楼、四排层标和浅色机房采用独立几何。主体屋面约 20.42 米，侧机房约 23.08 米，中部机房约 26.33 米。保留 2024 点云记录的场地布局，不含[后期规划的广场改造](https://www.stonybrook.edu/facilities/projects/campus-plaza-enhancements.html)。
- [数学塔东侧](https://commons.wikimedia.org/wiki/File:Mathematics_building,_Stony_Brook_University.jpg)为六道上层窗带，窗台间距约 2.83 米。北侧四层连廊跨越的广场可步行。东侧草地的垂枝树、灯柱和座墙按影像估位，枝叶由人工生成。依照学校的[公共艺术介绍](https://sbmatters.stonybrook.edu/a-guide-to-art-on-campus/)及[现场照片](https://commons.wikimedia.org/wiki/File:Umbilic_Torus_and_Mathematics_Tower,_Stony_Brook_University.jpg)，Helaman Ferguson 的 Umbilic Torus 按三尖内摆线截面扭转三分之一周，以 `frontage/torus_fit.py` 拟合点云。主半径 2.4065 米，截面参数 0.3992 米。青铜氧化与细刻线为程序生成的近似效果。
- [Simons Center](https://scgp.stonybrook.edu/about/about-the-building) 的北段为砖墙体，南段采用双圆弧金属遮阳格栅、后退的玻璃幕墙、点式紧固件和通往数学塔的玻璃连桥。按 `frontage/north_simons.py` 以相同圆心拟合，西段半径约 61.59 米，东段约 63.96 米。室外平台、瀑布、屋顶咖啡露台和波浪花槽参考 [Perkins Eastman 的设计实景](https://www.perkinseastman.com/projects/stony-brook-university-simons-center-for-geometry-physics/)、[玻璃施工照片](https://www.innovationglass.com/vs1-projects/simons-center-geometry-and-physics-at-stony-brook-university)与 [Dirtworks 的景观照片](https://landscapearchitecturebuilt.com/simons-center-for-geometry-and-physics/)。瀑布水面和泡沫在网页内随时间变化，导出的建筑模型保留静态水膜。[可动遮阳装置](https://scgp.stonybrook.edu/archives/332)以固定开度的交错花格示意，讲堂外的[彭罗斯铺装](https://scgp.stonybrook.edu/archives/17092)使用五组平行线的对偶网格重新计算，具体分缝属推定。未按照片确认的北侧窗位、楼梯间、设备和餐桌位置均为近似，室内不开放。
- Simons 南入口的铺装和台阶设有独立的行走表面。根据 `frontage/north_grade.py`，原 6 米地形网格在入口下方局部下切八个顶点，最深约 1.65 米，避免抹平后的地形穿透水池与踏步。同位置一棵穿入门厅平台的散点树已排除。在若干楼体悬挑范围内，步行探索通过 `D.quadWalk(x,z)` 使用下层墙体与柱网判断碰撞，其他区域继续采用原建筑轮廓。可用 `node frontage/walk_north.cjs` 自动检验通道、坡道、楼梯和部分不可穿越的构件。模型不用于导航或工程放样。

- Frey Hall 与旧化学楼的三层砖墙斜屋顶、转角窗、两处机房及侧翼依据激光高程与正射影像分别拟合。独立还原了[北门外廊、斜置吊檐和细高侧窗](https://commons.wikimedia.org/wiki/File:FreyHall.jpg)、[南门的宽檐与压型金属雨篷](https://it.stonybrook.edu/sites/default/files/styles/scale_1280px/public/media-libraries/images/2024-03/frey-ext.jpg?itok=pTLO2VAi)以及[旧楼连接处](https://commons.wikimedia.org/wiki/File:SUNYSB_OldChemistry.jpg)。主屋脊约 13.87 米，侧翼平屋面约 6.26 米。照片未显示的天窗内部、后勤门和设备外观取近似设计。
- 地球与空间科学楼的高区与低区屋面高程约为 13.64 米和 10.13 米。利用[东立面照片](https://commons.wikimedia.org/wiki/File:Earth_and_Space_Sciences,_Stony_Brook_University.jpg)与[另一角度](https://commons.wikimedia.org/wiki/File:ESS_SBU.jpg)标定转角、柱网和入口视线，参考[院系照片](https://www.stonybrook.edu/geosciences/_images/news-images/ESS%20Building.jpg)校验立面层次。两个入口有不同的悬挑深度。按 44 个屋顶返回点稳健拟合，[Mt. Stony Brook Observatory](https://www.astro.sunysb.edu/astro/mtstonybrook/) 的可见球壳半径约为 2.31 米。金属拼缝和关闭的活动盖板为示意，未建望远镜和内部结构。
- ESS 门前七级转角台阶通向门廊和侧翼。北侧庭院依据激光及[历史照片](https://commons.wikimedia.org/wiki/File:042713-ESS-StonyBrookU.jpg)恢复围合铺地、草坪外的六级转折台阶、座墙和旧浅盆。退水后盆底、种植池、观赏树、灯杆、扶手与面砖分缝依影像推断，现状可能有改动。`frontage/north_geoscience.py` 保存相机、穹顶和入口净空计算。`frontage/north_court.py` 输出 `ess_cut.json`。入口与庭院合计下调原地形 55 个顶点，单点最大约 0.97 米，以独立步行表面保留平台和连续踏步。在两组建筑之间，模型可走到玻璃门前，ESS 室内不开放。

- Harriman Hall 的二十二列南窗以约 3.33 米的开间排列。四片坡屋面、9.29 米檐口、约 12.82 米的主屋脊及侧翼连廊以点云确定。根据[商学院门厅近景](https://commons.wikimedia.org/wiki/File:College_of_Business,_Stony_Brook_University.jpg)、[西侧入口](https://commons.wikimedia.org/wiki/File:04272013HarrimanHallStonyBrookU.jpg)与[另一角度](https://commons.wikimedia.org/wiki/File:Stony_Brook_University_-_Harriman_Hall.JPG)重建玻璃门斗、浅色窗框、遮阳和窗机。窗机、门牌、落水管与自行车的具体数量和位置随年份变化，按参考图估算。`frontage/north_harriman.py` 保留屋顶和视角拟合方法。
- Walter J. Hawrys Campus Recreation Center 由[萨萨基设计事务所的建筑照片](https://www.sasaki.com/projects/stony-brook-university-recreation-center/)、[入口实景](https://commons.wikimedia.org/wiki/File:Walter_J._Hawrys_SBU.jpg)与[校方场地资料](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/recreation-center)核对。街沿两面由 18 和 7 个开间组成。用 `frontage/north_recreation.py` 拟合斜交墙角和相机视线，逐段安排高低窗带、三种红灰金属板缝及分列的立体名称。主体三片屋面约在 3.64、5.45、9.97 米高程。最上层红白采光带与西侧设备格栅分开建造。东侧平台高约 −3.84 米，内侧平道与向南渐降约 1.3 米的外侧斜坡分别建模并可通行。北端两段台阶之间的平台约在 −4.41 米。转角家具、健身器材、东侧穿孔遮阳翼片和透过玻璃可见的球场灯架按照片推测，球场与门厅仅作窗后景。其他侧面的板色、窗带和屋面设备外观为近似，网页夜景使用局部模拟照明，未实测照度。
- 物理楼与化学楼之间的 Van de Graaff 低层建筑按[校方地图](https://www.stonybrook.edu/mobility-and-parking/_pdf/SBU_Parking_Map.pdf)、公开正射图与点云对位。主体屋面坡度很小，主屋面、西翼及东南角的高程约为 2.37、1.02 和 1.58 米。未找到覆盖各个外立面的清晰照片，砖色、百叶、外门及屋面箱体按相邻楼与测得外形近似。仅建模建筑外观。
- `node frontage/north_records.cjs` 从网页采用的几何脚本直接重建地形修正清单 `terrain_adjustments.json` 和影片候选机位 `film_north.json`。前者逐点给出东距、南距、原高程与下切后高程，后者使用全局坐标和垂直视场角。没有镜头平移的播放器可将 `aimNoShift` 用作构图辅助。

## 道路、停车层与行政楼车库

### 位置依据

- 沿用 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)绘制的道路、车道、步道、停车场边界及[行政楼停车场轮廓](https://www.openstreetmap.org/way/54509111)。以[纽约州最新正射影像服务](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)复核楼后通道、入口分隔岛、车位排布、车库屋顶与灯杆。以[学校停车地图](https://www.stonybrook.edu/mobility-and-parking/_pdf/SBU_Parking_Map.pdf)核对地块和编号。北面道路和柱网也参考[学校航拍照片](https://www.stonybrook.edu/mobility-and-parking/_images/_new/_hero/240502_Campus%20Drone_008_Hero.jpg)与[校方访客示意图](https://www.stonybrook.edu/commcms/wang/visit/map_directions.php)。参考图只用于量测、形体判断和风格核对，未作为模型纹理分发。
- 以[纽约州 2024 Long Island 点云索引](https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1)对应的 `u_6570053000.las` 复核行政楼车库。平面原点为世界坐标 (224, 34.3)，水平旋转 0.157 弧度。三跨界线取 40.53、59.34、77.66、96.904 米。沿南北方向分为三个区段，中跨在约 69.4 米内升高约 3.1 米，南端形成错层。按九个分区对屋面回波分别拟合，剔除离群点后的拟合平面与分区内全部回波的绝对高差中位数约 0.024 至 0.049 米。该结果只反映同一数据集上的单区拟合，不代表模型建筑或门牌的独立实测精度。北侧首层地板在门洞处接近 −6.4 米，按入口地形与内侧柱网插值，补足原先悬空的落差。

### 表现范围

- 校园道路和露天车场使用同一份地表三角网裁切。路缘和漆线在浏览器加载时重新取高，车位线裁入铺装边界。WebGL 近景使用分段路缘、预制挡车块、雨水口、井盖、识别牌和双黄线。入口设施、地面污斑、标牌样式、未测车位、雨水口与井盖位置主要按周边环境推定，未调查具体限行情况和校方现行标识。
- 车辆来自八套原创车身参数，包含轮拱与轮罩、车玻璃、座椅、雨刷、门缝、轮辋、胎纹、分段灯具与前后包围。小型车牌只用原创抽象笔画，不包含识别码。车漆与纹理为本地合成。交互场景对车辆按视距分三级并共享网格。导出时使用独立变换和共用的带材质槽网格，便于在 Blender 改车漆或移动车辆。
- 露天层保留 7,491 个可绘制车位，选取 2,877 个示意停车位置。排除不适合四轮接地的 8 个位置后为 2,869 辆。图上位置、车型、颜色和占用率均为模拟。地面车辆和入口设施参与步行碰撞判定。行政楼车库另设 97 辆，其中顶层 18 辆按点云中高出露台约 1 至 2 米的局部簇推定，其余为下层可见范围的场景布置。合计 2,966 辆，与实际保有量、实时可用车位无关。车库只建可见外观、外部接入段、带灯具的楼板、坡道、柱网及楼梯塔外壳。内部不提供驾驶或步行路线。

## 生成与验证

在项目根目录执行以下步骤。网页运行使用预生成脚本，不需要安装 Python。

- 运行 `python frontage/survey.py` 和 `python frontage/roth_surfaces.py` 可以重算测量图。需要本地 LAS 文件、坐标转换模块和正射影像。
- 可使用 `frontage/*_references.py` 获取各区本地核对材料，`science_surfaces.py`、`quads_surfaces.py`、`north_surfaces.py` 及 `north_elevation.py` 提取其余建筑剖面和屋顶分层。
- 运行 `python frontage/assemble.py`，将 shell、library、arts_exterior 和 reflections 模块与三组标牌字形打包为根目录的 `staller-extra.js`。字形由 DejaVu Sans 生成，授权文本随脚本保留。
- 运行 `python frontage/package_stage.py`，将六个 stage 模块打包为 `frontage/theatre.js`。门厅、观众席、舞台及摄影视点通过 D.rooms 注册。玻璃反射在浏览器中根据视角投影，GLB 以固定 UV 作为兼容方案。
- 运行 `node frontage/navigation.cjs`，以真实碰撞体检测双侧过道、返回路径、外梯和五个室内视点。运行 `node frontage/test.cjs staller east concert stage piano` 可在安装 Playwright 和 Chrome 的机器上重拍网页检查图。
- 运行 `node frontage/test.cjs model export-proof pit`，单独导出上述立面和主厅，核验玻璃、立体字和灯光。然后执行 `blender --background --factory-startup --python frontage/check_blender.py -- concert stage piano foyer`，在全新的 Blender 场景中加载该独立样件并使用 Cycles 渲染。完整校园场景可在导入后调用 `frontage.blender_staller.apply(scene)` 放置剧场灯组。
- 依次运行 `python frontage/package_roth.py`、`python frontage/package_quads.py` 合成其余外立面及几何字形，打包前自动验证顶点、法线、纹理坐标和三角形索引。可用 `node frontage/roth_test.cjs quads northward entry hum a1 javits chemNorth chemRoof` 重拍所选视点，附加 `model export-proof` 参数可单独导出这些建筑并核对带反射贴图的玻璃。
- `python frontage/roof_match.py` 和 `python frontage/north_match.py all` 把最终建筑屋面按 0.20 米采样。以建筑轮廓向内缩 1.5 米，比较该范围内非地面回波与模型顶面，结果存入 `roof_fit.json` 和 `north_fit.json`。回波包括屋面、管线、墙面及越过建筑的树冠。校核采用建模过程中的同一批点云，只能反映内部拟合与遗漏，不能作为独立精度证明。单体最接近的高度也不代表门窗位置或材质具有同等精度。
- 道路布局需 Python 3、Shapely 2.1 或更高版本和 NumPy。按序运行 `python frontage/parking_bays.py`、`python frontage/parking_mesh.py`、`python frontage/parking_verges.py`、`python frontage/traffic_pack.py`。最后一步加 `trial` 只生成本地候选。运行 `python frontage/garage_study.py` 复核车库点云，`python frontage/garage_prepare.py` 生成局部测试脚本，`node frontage/garage_check.cjs` 检查车库三角面、车辆碰撞和轮位之下的实际几何表面。通过后可用 `python frontage/garage_prepare.py --live` 只重写 `woodland/administration.js` 内的车库段。
- `node frontage/walk_north.cjs traffic` 检查加入车辆后的北区通行性。运行 `node frontage/traffic_records.cjs` 更新影片机位 `frontage/film_traffic.json`。以 `node frontage/traffic_trial.cjs live simCenter garageGate garageFly car1` 复拍正式场景。以 `node frontage/traffic_trial.cjs live model export-proof garageGate` 和 `blender --background --factory-startup --python-exit-code 1 --python frontage/traffic_blender.py` 依次测试独立路面与车队的 GLB、材质槽和 Blender 共享网格。此测试不改主交付文件。
- 网站需发布 `staller-extra.js`、`frontage/theatre.js`、`frontage/roth.js`、`frontage/quads.js`、`frontage/traffic.js`、`woodland/administration.js` 及主项目依赖。这里的原始图片、PDF、点云切片和测试样件均仅供本地核对。
