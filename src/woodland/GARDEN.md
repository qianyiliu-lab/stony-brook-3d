# 图书馆、草阶与学生活动中心的低层种植

这份补充清单对应 2026 年 12 月 15 日的园艺补模。原有树冠、树干、场地标高、长椅、庭院桌椅和草阶上的大叶植物继续由各自模块提供。所有位置采用本工程的米制坐标。

## 接入与复现

| 交付对象 | 补入项目的文件 | 操作 |
|---|---|---|
| 本地漫游和网站 | `woodland/garden.js` | 在 `light.js` 前引入。安装校区地形后，调用一次 `D.shrubs=addCampusShrubs(T,civic,D)`。现有网页已接入，离线运行不需要额外素材或从第三方站点下载。 |
| 网页导出 GLB | 同一份 `woodland/garden.js` | 用校区工程现有的 `?render&model` 导出流程。工厂改用共享高细节网格，保留每株独立的尺寸、位置和朝向。不要另把测试用的园艺 GLB 叠在总模型上。 |
| Blender 4.5 | `woodland/garden.py` | 在 GLB 导入后调用 `from woodland import garden` 和 `garden.apply(scene)`。首次找到园艺材质时返回 1，重复应用返回 0。校区工程的 `blender_scene.py` 已调用。 |
| 开发复测 | `woodland/garden_check.cjs` 和本文 | 在完整源码的根目录运行 `node woodland/garden_check.cjs`。使用已有 `three.min.js`、`campus.json` 和 `relief/grade.js`，若有 `cast/samples.json` 也核对演员。此脚本在 CPU 上校验几何，不保存图片。 |

网页工厂同时提供 `D.gardenFloor(x,z)`。SAC 东侧草坪的金属格栅范围内返回格栅顶高，其余地点返回 `undefined`。漫游地面函数先查这里，再回落到外部路面和原始地形。格栅中心的校区坐标约为 X −46.8204、Z 32.4832，在本工程标高系中走面高 0.204 m。

## 参考资料与位置依据

定位底图使用 [纽约州公开正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)。本轮核对过 [Staller 草阶](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export?bbox=-8139953.034583574%2C4999795.302103531%2C-8139781.174583575%2C4999967.16210353&bboxSR=3857&imageSR=3857&size=1350%2C1350&format=jpg&f=image)、[图书馆南侧](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export?bbox=-8139996.638930059%2C4999726.223443668%2C-8139885.590930059%2C4999837.271443669&bboxSR=3857&imageSR=3857&size=900%2C900&format=jpg&f=image)、[SAC 东侧](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export?bbox=-8140127.483289776%2C4999677.198116222%2C-8139984.707289776%2C4999819.974116223&bboxSR=3857&imageSR=3857&size=1040%2C1040&format=jpg&f=image)和 [SAC 西侧](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export?bbox=-8140227.927062873%2C4999697.108260602%2C-8140077.219062872%2C4999847.816260602&bboxSR=3857&imageSR=3857&size=1060%2C1060&format=jpg&f=image)。该服务会随批次更新。高程剖面使用校区项目已有的 2024 Long Island LAS 取样及分类地面，来源可从[纽约州高程项目索引](https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1)和[长岛高程服务](https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer)查阅。

局部种植边界也参考了[校区 OpenStreetMap 数据](https://www.openstreetmap.org/way/967696498)，包括草格 967696498–501 和 967696504–511。© [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，地图数据依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

### Melville 与 Staller

图书馆草坪坐标原点为 (93, −46)，旋转 0.157 弧度。分别以分类地面和网页实际地形为基底，查看距地约 0.17 至 3.8 m 的点云回波。结合照片排除座椅、栏杆、墙和上层乔木回波，对连续植被带分段拟合。稀疏回波无法确认每株根系的位置。

* [校方草阶全景](https://www.stonybrook.edu/ccsp/_images/the-room-images/PanRoom8.png)、[斜坡近照](https://www.stonybrook.edu/ccsp/_images/the-room-images/PanRoom9.png)和[今昔草阶](https://mag.stonybrook.edu/wp-content/uploads/2026/12/4-slides-heart-sbu-k.jpg)提供了对角矮篱、阶边高差和黄绿色植株的比例。对角带以 (−5.13, 4.30) 至 (13.31, 27.32) 的挡墙为基准，三处长椅的前方留空。西侧上缘另补一条较矮的常绿带，避开楼梯和原有大叶植物。
* [东北坡照片](https://calendarmedia.blob.core.windows.net/assets/facb915b-e9e3-4036-b719-7f51fc3fe460.jpg)可见两株黄绿色的锥形植物和盛花期树冠。锥形植株在 (0.048, −31.41)、(−9.109, −26.352) 附近，使用高度 2.84 m 和 2.88 m。靠上部平台的 (−9.43, −0.2) 附近另有约 1.65 m 高的低冠。画面统一到秋季，保留原有小乔木和紫红、银绿色灌丛，未复刻春花。
* [图书馆档案照片](https://library.stonybrook.edu/wp-content/uploads/special-collections/2026/02/library2014.jpg)和[书本雕塑近照](https://library.stonybrook.edu/wp-content/uploads/special-collections/2026/02/171019_Campus_472.jpg)用于辨认树下地被、低石缘及长椅位置。五处树池以已有的树干定位，每处为 3.76 × 3.00 m，中心依次为 (−33.501, 72.872)、(−25.866, 71.231)、(−15.09, 70.362)、(−8.135, 70.78) 和 (−0.384, 71.00)。为留出树下空间，树池中心比各自树心略向北约 35 cm。对每处 25 × 21 个地面样点作平面拟合，石材顶面保持平直，底部顺应坡度。

### Student Activities Center

SAC 局部原点为 (−30, 51)，旋转 0.159 弧度。[学生会秋季航拍](https://images.squarespace-cdn.com/content/v1/64af5c646d48f814780f3459/054a933e-99a9-48f0-999f-ca9e5be05bbb/SAC.jpg?format=2500w)、[SUNY 玻璃圆弧实景](https://www.suny.edu/media/suny/content-assets/images/campus-profiles/pics/StonyBrook-walkway-flag.jpg)及[长岛地区夜景资料](https://www.discoverlongisland.com/listing/stony-brook-university-student-activities-center-and-student-union/1339/)显示圆弧前主要为开阔草地和低石缘。门前方形低洼与正射影像中的深色方形吻合，按有横向承托的金属格栅表现。内部网格节距属于推断。北侧广场的通路依据[校方入口照片](https://www.stonybrook.edu/commcms/studentaffairs/for/images/SAC%20Plaza%203.jpg)、[西向实景](https://www.stonybrook.edu/res/_images/images-by-page/resident-assistant-conference/Web-Ready-CLC-Exterior-13_2x3.jpg)和[户外活动照片](https://dentistry.stonybrookmedicine.edu/sites/default/files/Web_Large-171019_Campus_370.JPG.JPG)保留。由低回波估计，绿雨篷西侧的连续灌木约高 0.8 至 1.1 m，靠北门单独花床的地被约高 0.4 至 0.6 m。

[校方庭院坡道照片](https://www.stonybrook.edu/commcms/studentaffairs/for/facilities/programming_venues/Web_Ready-170717_SAC_148.JPG.JPG)和[雕塑园近照](https://www.stonybrook.edu/commcms/studentaffairs/for/facilities/programming_venues/Sculpture%20Garden%204.jpg)展示了两种家具和花盆布置。重建沿用既有咖啡桌与乔木，在座位周围增加铺石、坡道栏杆、灰色花盆、黄花地被、林下细叶和灯具外壳。这里保留现有建筑通行范围，未新增室内连通门。铺石分格、坡道走向和家具相对位置是结合已有模型作出的近似。

## 造型与运行方式

枝、叶、芽尖、花冠、树皮碎块和材质均由本项目脚本生成。造型方法参考 [SeedThree](https://github.com/SkyeShark/SeedThree) 的叶片变形思路和 [Godot Plant Generator](https://github.com/AndreasBurbach/godot-plant-generator) 的程序化植物层级组织。没有复制其代码或素材。来源照片仅作实景比对，未打包或映射到模型上。

近景叶片由八个轮廓点和中脉折线构成，鳞叶用扇状侧枝。中景和远景用程序绘制的叶序图集，换挡采用 13.5% 距离回差。全分辨率导出只保留实物几何和一张 512² 彩色纹理。Blender 材质以导入后的 UV 区域区分薄叶、树皮和石材，叶片采用低权重漫透射与微小的叶脉凹凸。所有植株共享九种形态，名称表示外观分类。现有资料无法核实园艺品种、全部修剪方式和多年的栽种变化。

## 本轮验收记录

* Node 检查得到 154 处木本和低地被组合。两种构建方式的位置、尺寸和朝向一致。用 241 帧、每帧 73 位演员的样本校验，未进入沿两个半轴各外扩 0.52 m 的种植椭圆。演员中心到五处树池外边最近 1.112 m。这是采样与边界测试，不能代替手动漫游的逐三角碰撞检测。
* 仅园艺层导出的二进制 glTF 为 25,577,740 字节。22 个共享网格含 400,446 个独立三角形，按全部实例展开为 3,998,410 个三角形。Blender 4.5.17 LTS 后台导入、保存、重开，确认材质可重复调用、图像已打包，UV 和顶点颜色齐全，没有零面积和非有限三角形。另在 CPU 4 线程下对阔叶、锥形植株和树池分别做了独立 Cycles 小样。
* 2026 年 12 月 15 日 17:08 UTC 的本机 Chrome 离线测试覆盖 51 个 1920 × 1080 视角。按相机视锥和距离分级统计，主视角可见园艺三角形中位数为 110,024，范围 22,426 至 310,696。这个数字不包括全站其他对象与阴影重绘，机器、缓存和其他图层更新都会影响总帧时。
* 17:13 UTC 整站离线复测后，36 和 89 号机位早前的角色黑斑均已消失。园艺生成没有修改角色或后期处理。图书馆东北挡墙外仍可见陡坎，草坡与通行标高由全站地形模块统一处理。

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `woodland/garden.js` | 46,615 | `d3d833b3d2bef874709eebfa8943b62a219c947f4afa8bb920128f6fbcb9c2ba` |
| `woodland/garden.py` | 4,049 | `f24e5b977b4ff10ef231123fe04ee2df4735f858e2dfd4ad6eb0acba6f8c590d` |
| `woodland/garden_check.cjs` | 3,526 | `1bca572b3583e0cc80c750524620b882e63a5612313e0cd435acfdcdeb014cc8` |

