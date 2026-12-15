# 地面与铺装的物理材质

网页和由网页渲染的影片使用五组 [Poly Haven CC0 素材](https://polyhaven.com/license)。它们提供近看时的草叶、石英颗粒、砂浆、沥青等表面细节，不是石溪大学现场材料的扫描。道路位置、步道宽度、喷泉圆环和广场砖纹继承原场景。

| 材质与作者 | 采样覆盖范围 | 应用 |
| --- | --- | --- |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass) · Charlotte Baglioni | 2.0 米见方 | 草地和 Staller 层叠草坪，两套旋转采样按空间噪声交错混合 |
| [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) · Charlotte Baglioni | 1.8 米见方 | 普通人行道，用场景色值约束硬质边界 |
| [Granite Tile 03](https://polyhaven.com/a/granite_tile_03) · Charlotte Baglioni | 原图 1.802 米见方，取其中约 0.57 × 0.86 米单块石面 | 两处喷泉石材、步道压顶与草坪阶梯 |
| [Concrete Floor 03](https://polyhaven.com/a/concrete_floor_03) · Rob Tuytel、Matterfield | 2.5 米见方 | 两处圆形广场和 The Brook 步道的表面骨料 |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) · Rob Tuytel | 3.0 米见方 | 机动车路面 |

## 运行与重建

在入口页加载 `surfaces-data.js` 和 `surfaces.js`，于 `await optics()` 和景观生成后调用 `await upgradeSurfaces(THREE,land,civic,D)`。材质已嵌入本地脚本，打开网页无需访问素材站。调用会保留原有大范围底图与高分辨率局部底图。通过 `D.surfaceSuite.intensity.value` 在 0 至 1 之间切换增益。

1. 在项目目录运行 `python surfaces/acquire.py`，通过 [官方 API](https://polyhaven.com/our-api) 获取五组 2048 像素的漫反射、OpenGL 法线、粗糙度和环境遮蔽图。文件按站点清单的 MD5 检验，链接和校验值保存在 `surfaces/sources.json`。
2. 运行 `python surfaces/pack.py` 重建本地材质脚本。脚本用 NumPy、Pillow 和 requests。环境遮蔽经过轻度压缩后与漫反射结合，法线的两个分量和粗糙度存入无色彩转换的三通道图。运行时草面为 1536 × 1536，石面为 640 × 960，其余为 1024 × 1024。材质按米制坐标平铺。
3. 安装 Playwright 和 Chrome 后运行 `node surfaces/compare.cjs`，在完全相同的相机与时间参数下分别保存原始渲染、加强版和中线对照。示例包括[花岗岩](surfaces/paving-compare.jpg)、[广场](surfaces/fountain-compare.jpg)、[草坪](surfaces/greens-compare.jpg)、[步道](surfaces/promenade-compare.jpg)和[航拍](surfaces/aerial-compare.jpg)。

校准采用实际贴图尺度与纹理均值。颜色受秋季色调影响，喷泉下部降低粗糙度以模拟湿润区域。着色器由 Three.js 的 `onBeforeCompile` 扩展，GLB 导出不会自动包含这些运算。地面覆盖类别取自已有底图颜色，阴影交界或特殊铺地材质与实物之间可能有偏差。
