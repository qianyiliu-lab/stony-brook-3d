# 从西校区看健康科学中心

主校区的远景里，健康科学中心、医院、医院新楼和 MART 构成东南方向的天际线。此处的工作范围是外部轮廓与可见立面，未制作临床室内。以纽约州 2024 年激光点云的建筑形体为基准，保留早期塔楼外观。校方的[幕墙更新计划](https://www.stonybrook.edu/facilities/projects/Health-sciences-facade-replacement.html)包含新幕墙的效果图，未把规划立面当成点云采集时的现状。

## 形体、材料和光照

- [校图书馆影像档案](https://library.stonybrook.edu/2020/02/26/new-timeline-chronicles-the-40th-anniversary-of-sbu-hospital/)与[Bertrand Goldberg 事务所](https://bertrandgoldberg.org/works/view/health-sciences-center)用于确认分体架空塔身、桥梁与表面构造。预制单元各有六层圆窗，窗框和玻璃独立。下缘弧面按多圈截面放样。
- 依据[健康专业学院实景](https://healthprofessions.stonybrookmedicine.edu/programs/pt/eldpt/mission)及[医院近景](https://whitestonecc.com/photo_gallery/stony-brook-university-hospital/)，将高层病房外观改为双六边形深色塔体，保留窗洞的疏密关系与高处的圆形构件。
- 参照[设计事务所的 MART 资料](https://pcparch.com/work/medical-and-research-translation-building-stony-brook-university)及[立面顾问的项目照片](https://front.global/project/medical-and-research-translation-building-hospital-pavilion-stony-brook-medicine/)，分开表达横带与竖向玻璃肋。照片和规划图只用于核对，没有投影到模型上。
- [纽约州高程数据](https://gis.ny.gov/lidar)和[州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)用于复核高差、檐口和退台。平面取自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)并经点云重新拟合。建筑附属构件、个别通道、色彩、窗后灯光、遮阳构造及停车位做了简化和推断。
- `east/occlusion.py` 用 Embree 分别追踪顶面和立面上的天空可见度。顶面共 376 张独立的局部 UV，取样点 1,909,484 个，每点 72 条余弦分布射线。其余顶点以 64 条为一组，保留部分环境反光。屋顶噪声、接缝以及雨痕为依材料物理尺度生成的纹理。

## 量测范围

`fit.json` 对照同一批单回波点。两版都用同一投影和垂直基准，基准版取原始底面和上层轮廓的最高顶面，新版按三角网格求垂线的最高交点。五组高屋面共有 46,797 个样本，平均绝对高差由 8.280 米降至 0.699 米，中位绝对差 0.075 米，95 分位仍达 4.144 米。把低层、平台、车库和墙边落入新旧共有平面范围的样本也计入，共 373,928 点，平均绝对高差由 6.322 米降至 2.887 米，95 分位为 12.555 米。后者包含垂直墙、误入边界的树和屋顶落差。数据用于拟合与排查，不能外推为独立测绘精度。

## 复现

在项目目录按顺序执行以下命令。需要主项目的 Three.js、Python 环境、NYS 分幅、NumPy、Matplotlib、pyproj、laspy、Numba、SciPy、embreex，详见高程与人物模块。查询公开影像时可选用 `python east/ortho.py`，影像不会进入交付包。

```
python east/profile.py
node east/witness.cjs
python east/deviations.py
python east/occlusion.py
```

场景的 `east/ambient.js`、`east/light.js`、`east/skyline.js` 按顺序由网页加载。改动几何后需重做接触光照。保留原模型的随机数序列可避免重排西校区的路人、家具和树木。
