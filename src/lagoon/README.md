# Roth Pond 水鸟与水面

## 造型

身体基于 Mint 的 [Mallard Duck](https://mint.gg/free-3d-models/mallard-duck) 和 [Canada Goose](https://mint.gg/free-3d-models/canada-goose)。两个原始 GLB 采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。`measure.py` 会先校验原始文件的 SHA-256。

我根据以下参考重建游姿、颈部轮廓、喙的弧度、雄鸟卷曲的中央尾羽和雌鸟的眉纹。参考照片不打包，也没有投影到模型上。

- 康奈尔鸟类学实验室的 [绿头鸭识别](https://www.allaboutbirds.org/guide/Mallard/id) 和 [加拿大雁识别](https://www.allaboutbirds.org/guide/Canada_Goose/id)
- Macaulay Library 的 [308743051](https://macaulaylibrary.org/asset/308743051) 和 [60021841](https://macaulaylibrary.org/asset/60021841)
- [Birds of New York 的绿头鸭观察照片](https://birdsofnewyork.com/mallard/)
- [Stavenga 等关于绿头鸭结构色的研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC5582130/)

`wildfowl.js` 在身体表面按面积和部位分配轮廓羽。鸭的轮廓羽为每只 24,400 片，加拿大雁为每只 18,742 片。羽根、眼睛和覆羽共享转头、俯身、划水与起伏的形态键。绿色反射根据观察角近似变化。原始站姿、性别、羽色、羽层和运动节奏都经过调整。它们是演示用的动物个体，无法据此推断校园实际鸟类数量或种群结构。

## 水体

`surface.js` 用 448 × 448 个单元求北侧近水区的二维波动，步长为 1/24 秒。11 只鸟都有独立的首波、双侧波纹和划水扰动。移动端降低水面网格密度。平面反射使用当前天空与建筑，通过观察角和水面法线调制。

Blender 版在 `meniscus.py` 中生成可编辑的几何节点组。用鸟的局部坐标移动高度场，细化网格沿运动轨迹分布，最近的名义采样间距为 18 毫米。`studio.py` 负责水光、细小涟漪、石面润湿及羽毛节点。短波细节是着色近似。水鸟和水面之间没有求解完整流体动力学。喷泉、溢流堰和水滴分开建模。

另参考 [Feather Painter](https://github.com/neohh/feather-painter)、[Blender Wing Generator](https://github.com/l768350/blender_wing_generator) 及 [Kelvin Wake Pattern Simulation](https://github.com/MarcBresson/kelvin-wake-pattern-simulation) 的问题拆分。程序没有引入这些项目的模型资产。

## 复现

运行位置是项目根目录。维护纹理时将两份原始文件放入 `contextual/refs`，文件名和校验值见 `measure.py`。发行版已经有导出后的几何和材质，可直接浏览。

1. 依次用 Python 运行 `lagoon/measure.py`、`lagoon/coats.py`、`lagoon/primaries.py`。三者生成 `birds-data.js` 与 `primaries.js`。
2. 用 `node lagoon/specimen.cjs` 检查三种身体、眼睛、覆羽和轮廓羽的各级网格。运行 `python lagoon/check.py` 以 10 Hz 对一小时内的航迹做离散净距和岸线检查。
3. 通过根目录的 `capture.cjs export` 导出动画及 `lagoon/pose.json`。改动航迹或岸线后用 `python lagoon/wavegrid.py` 重建自适应网格。
4. 在 Blender 重建工程后以后台模式运行 `proof/live_timing.py`，复查时间轴、实际水位和移动部件。
