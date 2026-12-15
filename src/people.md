# 校园人群

校园里的 167 位学生、教员和工作人员均为虚构的成年角色。造型与活动是对校园日常的创作性表现，未采集在校人员的肖像、身份或真实作息。

## 场景与动作

- 全场景包括 45 位行人、37 位驻足者和 85 位就座者。其中 90 位在室内，4 位在 Roth Pond 湖边，其余分布在校内步道、草坪和建筑入口。Rec Center 门廊的两位同学按地面高程站立，轮流交谈、倾听和点头。室内角色跟随房间显示。实际加载数以 `addPeople` 返回的 `count` 为准。
- 13 个基础角色共 497,958 个顶点、744,922 个三角形。每套高精度造型有 47,270 至 70,500 个三角形，另有手持物和眼镜片。网页在约 29 米和 86 米切换至 9,374–9,400 面和 2,886–2,900 面的两级简化网格，保留顶点法线、UV 和蒙皮权重。同一基础体型用不同衣物配色、高度和表演节奏复用。
- 每人由 38 根骨骼控制，单顶点最多四个权重。双膝和双肘各有一根辅助骨骼，在深屈时保留关节外侧体积。双手的十个指根独立求解，指节内置弯曲。19 位读者的拇指按在纸面，其余手指托住下方。20 位手机使用者按设备外壳定位，另有 5 位驻足者把手搭在双肩包的织带上。
- 眼球与眼睑分别转动，叠加错峰眨眼、呼吸、说话时的下颌动作以及肩胯反向摆动。虹膜和角膜曲面分区控制反光，眉毛和睫毛依照独立的毛发生长线排布。短发、卷发、发髻和齐肩长发按头部曲面梳理，保留碎发。59 副弧面眼镜片跟随头部运动。毛衣、翻领短袖和连帽衫按前胸、腰、手肘和腕部裁切起褶，包体、口袋、缝线和调节扣沿轮廓建模。
- 5,120 × 4,096 的颜色图集把更多像素分配给脸和手，另有切线空间法线、粗糙度和材质分区。遮蔽使用每顶点 48 条半球射线。34 位室内就座者卸下背包时使用第二份不带包的遮蔽。Blender 物理照明下减弱烘焙阴影。皮肤使用 Burley 次表面散射，衣物、头发、眼睛及带减反射涂层的镜片具有独立高光响应。
- Staller 草阶使用 `D.stallerSeat` 的座面与下一级地坪。南侧草坪有两组同学。格纹毯通过 160 × 116 个网格单元拟合地面、鞋和坐姿，再求解经纬拉伸、剪切和弯曲。包边与成束流苏沿起伏的边缘垂下。书页弯曲并留有装订缝，页码、插图、海岸观察章节与四款封面均为本项目原创。喷泉外沿和图书馆长凳使用指定座高。The Brook 两侧行人按实测踏步规划落脚点，依据鞋底轮廓决定抬脚高度。
- 部分路线参考 [OpenStreetMap](https://www.openstreetmap.org/copyright) 步行线，© OpenStreetMap contributors，包括[图书馆步道](https://www.openstreetmap.org/way/544681724)、[主广场](https://www.openstreetmap.org/way/635495319)和[体育场南侧步道](https://www.openstreetmap.org/way/1046248643)。

## 运行与接入

加载 `three.min.js`、场景数据、`cast/people-data.js`、`people.js`。各室内空间及长椅先完成注册，再调用 `const people = addPeople(THREE, group, D)`。等待 `people.ready` 完成纹理解码，逐帧调用 `people.update(t, night)`。时间以秒计，可以直接跳转。网页和实时录制使用蒙皮动画。导出模式 `?model` 用同一组矩阵在 CPU 上求解高精度静态姿态，GLB 保留当帧。原生 Blender 制作流程再调用 `cast.motion.activate`，为场景添加可编辑的骨架、关键帧、五秒循环动作和六十秒路线。详细步骤见 [动画制作记录](cast/MOTION.md)。

向 `D.interiorPeople` 添加室内位置时用世界坐标，单位米。朝向角 `yaw` 为弧度，0 指向 +Z，π/2 指向 +X。`floor`、`seat` 和 `desk` 是绝对高度，省略 `seat` 表示站立。角色号 `avatar` 范围为 0 到 12，12 为成熟的服务台工作人员。

```js
D.interiorPeople.push({
  room:'library', x, z, yaw, floor, seat:floor+.463, desk:floor+.779,
  avatar:5, activity:'type'
})
```

`type`、`study`、`meal` 分别适配室内模型所提供的键盘、摊开书页与用餐桌面。`read` 和 `phone` 由人物自带书或手机。`stand`、`talk` 和 `sit` 用于驻足、交谈和就坐。桌前姿态以鞋底高度为基准，依据手部网格最下端反算手腕和肘部。可用 `clearance` 指定指尖距桌面的基础间隙。

## 资源与重建

原始数据取自 [MakeHuman Community](https://github.com/makehumancommunity/makehuman) 的 [CC0 资产](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md)和[社区资源包](https://static.makehumancommunity.org/assets/assetpacks.html)。许可副本见 [cast/LICENSE.ASSETS.md](cast/LICENSE.ASSETS.md)。制作脚本读取资产数据，不需要 MakeHuman 程序或插件。

| 构建文件 | 用途 |
| --- | --- |
| [mh.zip](https://codeload.github.com/makehumancommunity/makehuman/zip/refs/heads/master) | 基础网格、形体目标、骨骼、蒙皮和表情控制参考 |
| [system.zip](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip) | 皮肤、五官、发型、服装、鞋与纹理 |
| [shirts01.zip](https://files.makehumancommunity.org/asset_packs/shirts01/shirts01_cc0.zip) | Toigo 的 Fisherman Sweater 与 Namuhekam 的 Male Polo Shirt |
| [pants01.zip](https://files.makehumancommunity.org/asset_packs/pants01/pants01_cc0.zip) | Toigo 的 Wool Pants |
| [glasses01.zip](https://files.makehumancommunity.org/asset_packs/glasses01/glasses01_cc0.zip) | spamrakuen 的 TBM Glasses Frames 01 |

基础包置于 `cast/`。以下额外八个资源包置于 `cast/look/input/`。制作脚本检查包内 CC0 标注。只将穿好衣服的角色、可见区域的纹理和配套动画用于校内场景。文件散列与复现命令见[交付清单](cast/FILES.md)和[近景制作流程](cast/look/README.md)。

| 额外来源 | 采用的内容 |
| --- | --- |
| [eyebrows01.zip](https://files.makehumancommunity.org/asset_packs/eyebrows01/eyebrows01_cc0.zip)、[eyelashes01.zip](https://files.makehumancommunity.org/asset_packs/eyelashes01/eyelashes01_cc0.zip) | Mindfront 的眉毛和睫毛生长线 |
| [faceunits01.zip](https://files.makehumancommunity.org/functional/faceunits01.zip) | Mika Suominen 的[面部动作单元](https://static.makehumancommunity.org/assets/assetpacks/faceunits01.html)，用于嘴角、脸颊、眉弓和眼睑的细微不对称 |
| [hands01.zip](https://files.makehumancommunity.org/asset_packs/hands01/hands01_cc0.zip)、[nose01.zip](https://files.makehumancommunity.org/asset_packs/nose01/nose01_cc0.zip)、[cheek01.zip](https://files.makehumancommunity.org/asset_packs/cheek01/cheek01_cc0.zip) | Mindfront、Jujube、Habanero 和 Elvs 的手掌、指节、鼻翼和颧骨形体目标 |
| [skins01.zip](https://files.makehumancommunity.org/asset_packs/skins01/skins01_cc0.zip)、[skins02.zip](https://files.makehumancommunity.org/asset_packs/skins02/skins02_cc0.zip) | MargaretToigo、OnlyTheGhosts、callharvey3d 和 Mindfront 的肤色、雀斑、法线和光泽细节 |

分级网格使用 [meshoptimizer](https://github.com/zeux/meshoptimizer/tree/master/js)，MIT 许可见 `cast/tools/LICENSE.md`。材质实现参考 [Three.js r160](https://github.com/mrdoob/three.js/blob/r160/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js)、[Filament 的布料模型](https://github.com/google/filament/blob/main/shaders/src/surface_shading_model_cloth.fs)、[GPU Gems 的皮肤散射近似](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering)及 [Blender 4.5 Principled BSDF](https://docs.blender.org/manual/en/4.5/render/shader_nodes/shader/principled.html)。

## 验证范围

| 复查命令 | 覆盖内容 |
| --- | --- |
| `node cast/check.cjs release` | 室外主场景 120 秒，以每秒八次采样检查骨骼矩阵、人物中点间距和地表突跳。 |
| `python cast/clearance.py` | 读取上一项生成的半秒间隔轨迹。用 Shapely 检查建筑轮廓与水面，并比较树干、路灯和车辆中心的间距。 |
| `node cast/steps.cjs release` | 以每秒 24 次、总计 2,191 帧，检查 The Brook 两名行人上下楼梯时的鞋底采样点。 |
| `node cast/seating-check.cjs release` | 测试实际裤脚、座面与鞋底的相对高度。较高的长凳允许自然垂足。 |
| `node cast/lawn-check.cjs release` | 以真实蒙皮顶点对照草地野餐毯三角面，检查坐姿、鞋、书本及保温杯的接触。 |
| `node cast/desk-check.cjs release` | 对 13 个角色分别检查打字、伏案和用餐时双手相对桌面的高度。 |
| `node cast/palms.cjs all release` 然后 `python cast/palms.py` | 先按[动作说明](cast/MOTION.md)更新场景人物表。在五个时刻检查 167 人的手部网格边线和裤料三角面的交叉，共 835 组。 |

地形、座面和桌面约束只覆盖编排的位置与姿态。陡坡、急转身、指尖、头发及衣物接缝仍可能出现轻微滑动或穿插。重复造型和发片适合校园环境镜头，极近距离仍能看出数字角色的特征。
