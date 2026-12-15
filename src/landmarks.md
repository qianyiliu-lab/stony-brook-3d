# 石溪大学主校区景观建模说明

`landmarks.js` 用几何体、粒子和程序纹理表现西校区步行空间。模型根据多时期资料进行视觉重建，喷泉、导视、植物及鸟群的状态不对应某一拍摄时刻。参考照片只用于观察，没有贴入场景。

| 景观 | 可核对的依据 | 本次处理 |
| --- | --- | --- |
| Academic Fountain | [原工程设计单位的项目说明](https://vertexeng.com/projects/suny-at-stony-brook-academic-mall/)和[大学公开照片](https://www.stonybrook.edu/commcms/studentaffairs/sac/_images/mall.jpg)显示花岗岩池壁、中心喷流、弧形水柱、红砖铺装带和银色路灯。 | 采用 OSM 圆形水池轮廓拟合中心和约 4.45 米半径。以八道水弧、中心水柱、六角砖及分段花岗岩表现。灯旗用普通字体排印校名。 |
| The Brook | [校方秋季步道照片](https://www.stonybrook.edu/sasc/_images/Web_Ready-231027_Fall%20Mall_002.JPG)与[校刊的景观改造回顾](https://mag.stonybrook.edu/the-heart-of-sbu-ssk/)可见入口对景、水渠和植物带。 | 对照水道轮廓与路灯位置布置双侧步道、两处涌泉、灌木带、导视牌和成对旗杆。为接入平整后的地形，压缩了入口台阶高差。 |
| Wang Center 前水池 | [石溪大学春季照片](https://www.stonybrook.edu/commcms/spd/graduate/_images/spring3.jpg)显示贴地式浅池、多排石边和弧形坐凳。 | 与中央高池分开建模。使用约 5.31 米半径的池沿、独立水柱、三道窄石边和四段弧形坐凳。 |
| Staller Steps | [校长办公室全景照片](https://www.stonybrook.edu/pres/_images/fall-panorama.jpg)、[Staller Center 历史与照片](https://www.stallercenter.com/about/history)及[纽约州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)可辨认四层长条草坪的走向。 | 从影像估计每层约 30 米宽、进深约 7 米。四级挡墙、侧向楼梯和草坡均按视觉比例建模。 |
| Roth Pond | [校内鸟类观察记录](https://www.math.stonybrook.edu/~tony/birds/stonybrook.html)记录了池畔的加拿大雁。 | 五只雁由自绘几何构成。数量、游动路线、波纹均为动画设定。 |

## 位置数据与署名

地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。正射影像参考来自 NYS ITS Geospatial Services。主要地图要素为 [Academic Fountain](https://www.openstreetmap.org/way/544676912)、[Wang Center 前水池](https://www.openstreetmap.org/way/544681741)、[The Brook](https://www.openstreetmap.org/way/834066905)、[Staller Steps](https://www.openstreetmap.org/way/544683486) 和 [Roth Pond](https://www.openstreetmap.org/way/54482683)。石材颜色、喷流高度、铺装半径、树穴、设施数量和夜间发光强度为估算值。航片与地图的轮廓存在米级差异，模型优先使用地图水池位置。

## 复用与拍摄

加载 Three.js 和地形后调用 `const lm = addLandmarks(THREE, scene, D)`。地形查询由 `D.g(x,z)` 提供，坐标单位为米，东向为 X 正方向，南向为 Z 正方向。每帧调用 `lm.update(seconds,nightFactor)`，第二项从白天的 0 到夜间的 1。步行相机可在地形高度上叠加 `lm.groundHeight(x,z)` 获得 Staller 台地的局部高度。

建议在 `(150, 2.4, 14)` 朝 `(118, 1.9, 40)` 拍摄入口水渠与中央喷泉的对景。近景可从 `(116, 2, 29)` 向中央池缓慢推进。水滴按重力抛物线运动，水面法线随时间变化。导出静态模型时这些时间变化不会自动转为关键帧，动态表现请以网页和视频为准。
