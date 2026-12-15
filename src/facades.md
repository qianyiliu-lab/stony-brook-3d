# 从学术广场到东侧宿舍区的五栋建筑

`facades.js` 针对广场喷泉、王氏中心及周边步行视角，逐栋重建前景和中景的外立面。脚本采用与主场景一致的米制坐标。下表高度均为模型中相对各栋基底的近似高度，通常不含突出屋面的机房。

| 建筑与平面轮廓 | 模型中的体量和细部 | 目视参考 |
| --- | --- | --- |
| [Psychology A](https://www.openstreetmap.org/way/55675447) | 约 12.5 米，三层成对排列的窗组，浅色预制窗框、棕砖窗间墙。入口上方四列楼梯间玻璃，与两翼的窗式空调、支架、雨水管和沿墙绿篱分别建模。 | [主入口](https://commons.wikimedia.org/wiki/File:Psych_Building_A,_Stony_Brook_University.jpg) 与 [转角](https://commons.wikimedia.org/wiki/File:010502013PsychologyA.jpg) |
| [Psychology B](https://www.openstreetmap.org/way/55675448) | 约 12.8 米，四层单列窄窗。保留内院空洞，沿内圈构建院墙立面，另设窗台、女儿墙、管道和屋顶机组。 | [外墙及窗组](https://commons.wikimedia.org/wiki/File:01052013PsychologyB.jpg) |
| [Humanities](https://www.openstreetmap.org/way/60912001) | 基础体量 5.55 米，侧翼和门厅约 7.4 至 9.4 米。弧形入口采用四段折线，细分玻璃门、侧窗、吊杆雨篷、台阶和广场铺装环带。屋顶另设采光带及升高的设备区。 | [门厅](https://commons.wikimedia.org/wiki/File:Humanities_Building,_Stony_Brook_University.jpg) 与 [周边视角](https://commons.wikimedia.org/wiki/File:01052013Humanities.jpg) |
| [Chávez Hall 与 East Side Dining](https://www.openstreetmap.org/way/509971885) | 餐厅底座约 5.3 米，西端折面玻璃体量约 9.1 米。两座宿舍翼楼约 18.7 米，后方连接楼约 15.4 米。分段调整檐口、窗带与退进墙面。 | [翼楼](https://commons.wikimedia.org/wiki/File:Chavez_Hall,_Stony_Brook_University.jpg) 与 [入口](https://commons.wikimedia.org/wiki/File:Chavez_Hall.jpg) |
| [Tubman Hall](https://www.openstreetmap.org/way/510000932) | 约 20.5 米，沿多折角外轮廓布置两端竖向窗带、暖色砖墙及浅色石材入口，顶层采用金属面板并加深挑檐。 | [外观](https://commons.wikimedia.org/wiki/File:Tubman_Hall,_Stony_Brook_University.jpg) 与 [施工方项目照片](https://auroracontractors.com/projects/toll-drive-residence-and-dining-hall/) |

## 依据与精度

建筑轮廓来自 © OpenStreetMap contributors，遵循 [ODbL](https://www.openstreetmap.org/copyright)。用项目中的[纽约州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)和 [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) 长岛地区高程数据核对翼楼走向、屋顶高差和主要附属体量。上表照片仅作目视参考，未作为纹理打包。

窗洞数量和尺寸、标牌字体、颜色、台阶与墙高、绿化及设备位置含目测推断。不同年份的资料可能与当前校园有差异。此版本适合从室外观察。玻璃后的百叶、灯光和室内明暗使用程序纹理模拟，未重建可进入的室内空间。请勿将模型数据用于测量或施工。

## 实现与复核

- `world.js` 提供基础体量，保留 Humanities 和 Chávez 两栋的底座高度设置。上述五个 OSM 编号应继续跳过通用立面和屋顶设备生成，以避免重复。
- 在细节阶段调用 `addFacades(THREE, detail, D)`。函数返回 `group`、`triangles` 和 `glass`，其中 `glass` 的材质名为 `Campus • Detailed glazing`，供主场景控制反射与昼夜发光强度。
- 砖缝、浅色石材、百叶窗、室内灯光变化、植被与文字由脚本生成。固定随机种子使窗帘、空调与绿植分布可复现。除独立标牌外，按六类材质合并为带索引的网格。
- 已做独立模型和完整场景的浏览器试渲染。复查人文楼入口可用相机 `[141, 2.4, 65]` 朝向 `[158, 5.21, 79]`，垂直视场角 42°。复查 Psychology A 可用 `[45, 2, 31]` 朝向 `[45, 5, 54]`，垂直视场角 49°。
