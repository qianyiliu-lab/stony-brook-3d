# 秋季校园树冠的观察依据

下列校方资料只作形态、季相和空间关系的比照。工程和浏览器纹理中没有校园照片、宣传册图版或视频帧。每株的树种、落叶进度、叶片和枝梢形态属于视觉推断。

| 资料 | 观察及应用 |
|---|---|
| [Stony Brook University，秋季主广场航拍](https://www.stonybrook.edu/marcom/_images/fall-campus-brand-2.jpg) | 围绕喷泉的行道树已有明显橙红和黄褐色，围绕校园的树海仍偏深绿。外圈与内圈分别调色，观察树冠顶面朝光的叶团和枝条间隙。 |
| [Stony Brook University，喷泉与步道](https://www.stonybrook.edu/sasc/_images/Web_Ready-231027_Fall%20Mall_002.JPG) | 观察秋季步道两侧冠缘的透空程度，树梢密度随高度和枝条方向变化，针叶树与阔叶树的层次有别。 |
| [Stony Brook University，校园背景图](https://www.stonybrook.edu/marcom/_images/zoom-backgrounds/dare-zoom-bg-1_1920x1080x72ppi.jpg) | 广场的低空视角显示树冠疏密、植株高度与步道、行人尺度的相对关系。 |
| [Stony Brook University Libraries，2025 年 10 月 23 日自然观察](https://library.stonybrook.edu/2025/10/24/students-enjoy-fall-color-on-a-campus-nature-walk/) | Ashley Schiff Preserve 的观察记录提及枫树、橡树、山毛榉和檫木的转色进度不同。同株与相邻植株都保留绿色、黄色和红褐色。 |
| [校园植物园](https://www.stonybrook.edu/arboretum/) 和 [树种目录](https://www.stonybrook.edu/arboretum/tree_collection.html) | 校方将 Academic Mall 及周边植被列为植物园。目录中的红枫、沼生栎、挪威云杉、白冷杉和蓝色大西洋雪松提供了阔叶和针叶树的实景参考。 |
| [挪威云杉](https://www.stonybrook.edu/arboretum/tree_collection/picea_abies.html) 和 [大西洋雪松](https://www.stonybrook.edu/arboretum/tree_collection/cedrus_atlantica.html) | 参照树梢下垂趋势、深绿或偏蓝的针叶和层叠枝条。近景纹理重新生成八种有弧度的针叶枝组。两套针叶树模型仍是形态近似。 |
| [沼生栎](https://www.stonybrook.edu/arboretum/tree_collection/quercus_palustris.html) 和 [红枫](https://www.stonybrook.edu/arboretum/tree_collection/acer_rubrum.html) | 参照秋叶颜色、枝梢上下部不同的倾角，以及同树分枝间透光的差异。 |
| [校方植物园步行导览](https://www.stonybrook.edu/arboretum/walking-tour.html) | 页面内嵌 [Stony Brook Arboretum 导览图](https://www.google.com/maps/d/embed?ehbc=2E312F&mid=1lovMv8HOtHldJKXhVLMmgomICC6naGc)。只比较公开标注与现有位置的距离，未复制底图或重新定位树干。 |
| [校方校园地图](https://www.stonybrook.edu/far-beyond/downloads/pdf/maps/campus-map-1-22.pdf) 和 [Nicolls Road 绿化项目](https://www.stonybrook.edu/facilities/projects/nicolls-road-beautification.html) | 地图用于核对区域。Nicolls Road 新植屏障完工晚于项目使用的 2024 年点云，未逐株推定其位置。 |
| [校方国际招生手册，第 5 页](https://www.stonybrook.edu/undergraduate-admissions/info-for/_pdfs/23061602-Admissions%20Travel%20Piece_Brochure-International.pdf#page=5) | 手册说明中的秋季全景与树列、喷泉方位可作补充核对。网页可读文本可访问，未使用版面截图。 |

视频目录另查到 [2020 年校园虚拟导览](https://www.youtube.com/watch?v=5p2kYhPFs4U) 和 [2026 年校园导览](https://www.youtube.com/watch?v=19pnH2it9gM)。本次树冠核验只取得索引资料，未把视频当作逐帧测量证据。

2026 年 12 月 15 日用 `arboretum.py` 做了复核。导览图有 31 个地点，去掉两处花园后余 29 个树木标注。对照 492 处实测条目和 6 处补测条目，最近邻在 2 米以内的有 2 个，3 米以内有 5 个，5 米以内有 6 个，8 米以内有 12 个。最近邻的树高、冠幅或针阔叶分类有时仍与标注不符。该检验只反映两组点的邻近程度，缺少逐株鉴定和完整样本覆盖，故保留原有坐标和分类。

## 实现参考

- [M. Clasen、P. Paar 和 S. Prohaska，Level of Detail for Trees using Clustered Ellipsoids](https://webdoc.sub.gwdg.de/ebook/serien/ah/ZIB/ZR-11-41.pdf) 讨论用椭球表示枝叶聚类。这里沿用工程内已有的空间采样和树干，在着色器中投影各枝团，不依赖论文中的拟合程序。
- [E. Bruneton 和 F. Neyret，Real-time Realistic Rendering and Lighting of Forests](https://doi.org/10.1111/j.1467-8659.2012.03016.x) 讨论不同观看距离下森林的光照和遮挡。
- [Tiago Sousa，GPU Gems 3 第 16 章](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis) 介绍树干和叶尖的不同运动频率、叶片背光及透射。
- [Habel、Kusternig 和 Wimmer，Physically Based Real-Time Translucency for Leaves](https://www.cg.tuwien.ac.at/research/publications/2007/Habel_2007_RTT/) 与 [Real-Time Rendering of Plant Leaves](https://www.microsoft.com/en-us/research/publication/real-time-rendering-of-plant-leaves/) 阐述叶片正反面的反射、透射和厚度差异。浏览器近景使用自制的色素、透射率及叶脉对比度图估算这些效果，未使用论文附带的测量数据或着色器。
- [GitHub，Ctrlmonster/three-octahedral-impostor](https://github.com/Ctrlmonster/three-octahedral-impostor) 和 [ektogamat/octahedral-impostor-component](https://github.com/ektogamat/octahedral-impostor-component) 展示随视角改变的树木替身与方向图集。这里保留各株三维枝团及其相对位移。
- [GitHub，SeedThree](https://github.com/SkyeShark/SeedThree) 提供树木分级、半透明着色和叶片图集的工程示例。当前项目的光照和投影可运行在自带的 Three.js r160 WebGL 路径，无须 WebGPU 或额外运行库。

以上代码库用于查阅方法。新图集由本地程序和原项目的 CC0 叶材质生成，见 [木本植物的来源与作者](../woodland/README.md) 和 [原始文件校验值](../woodland/sources.json)。

制作叶肉的斑驳和细小表面起伏时，还采样了 [cgbookcase 的 Autumn Leaf 01](https://www.cgbookcase.com/textures/autumn-leaf-01) 叶片内部的颜色和 DirectX 法线。两张 1K 贴图的下载地址及 SHA-256 见 [增量记录](sources.json)。材料按该站 [CC0 1.0 授权](https://www.cgbookcase.com/textures) 使用。树叶轮廓仍来自项目原有的枫叶和两张橡叶扫描，不用这枚地被叶片推定校园树种。
