# 人物、学生活动中心与室内光照交付清单

下列路径均从项目根目录算起。本清单列出人物、学生活动中心、阅览室家具及室内环境遮蔽相关文件。校园其余资源和完整程序入口请一同保留。

## 网页与模型

| 交付内容 | 文件 |
| --- | --- |
| 网页人物 | `people.js`、`cast/people-data.js`。模型、颜色、法线和粗糙度图集都已嵌入。野餐毯的遮蔽数据也在人物脚本中。 |
| 学生活动中心 | `sac.js`、`cast/sac-room.js` |
| 图书馆家具和阅览室 | `interiors/joinery.js`、`interiors/reading.js`，由 `interiors/library.js` 调用 |
| 室内环境遮蔽 | `cast/indoor-ao.js`、`cast/sac-ambient.js`。同一份数据包含王中心、行政楼、学生活动中心、剧院和图书馆。 |
| 静态模型与原生动画 | `StonyBrook.glb` 保留静态人物，`StonyBrook.blend` 封装原生动作。重新制作 Blender 场景时使用 `blender_scene.py`、`cast/motion.py` 和 `cast/motion.npz`，同时保留项目其他制作模块。播放已制作完成的 Blender 场景无需再加载 NPZ。 |
| 来源和使用说明 | [人物](../people.md)、[学生活动中心](../sac.md)、[MakeHuman 许可](LICENSE.ASSETS.md)、[动作](MOTION.md)、[环境遮蔽](INDOOR.md)与本清单。请保留相对目录和校园总说明中的地图来源与许可。 |

沿用 `index.html` 的资源顺序。基础依赖包括 `three.min.js`、`data.js`、`relief/grade.js`、`world.js`、`fabric.js`、`interiors/rooms.js` 和各建筑的场景构建脚本。地形、室内位置与 Roth 湖畔座位注册完成后再创建人群。网页发布目录通常无需包含 `cast/` 中的其它脚本、开发副本、压缩包、演示图片、缓存网格和测试场景。

## 制作源文件

| 功能 | 需保留的源文件 |
| --- | --- |
| 近景制作分支 | [制作说明](look/README.md)列出的 `cast/look/` 源文件、`input/` 和 `contacts/`。保留 `cast/look/people.js` 作为审阅版本，网页实际加载 `people.js`。其余 `cache/` 和图片为可再生成的中间结果。 |
| 编译基础及分级网格 | `cast/compile.py`、`cast/fitting.py`、`cast/charts.py`、`cast/cloth.py`、`cast/lod.mjs`、`cast/tools/meshopt_simplifier.mjs`、`cast/tools/LICENSE.md` |
| 姿态和草坪 | `cast/look/people.js`、`cast/look/drape.py`、`cast/look/bake-blanket.py`、`cast/look/lawn-check.cjs`。正式网页加载根目录的 `people.js`。用 `cast/look/promote.py --apply` 同步至根目录及 `cast/people-dev.js`。 |
| 场景快照与室内光照 | `cast/sac-check.cjs`、`cast/room-snapshot.cjs`、`cast/bake-room.py`。正式核对请使用 `release campus` 参数。 |
| Blender 动作制作与核对 | `cast/look/trace.cjs`、`cast/replay.cjs`、`cast/sample-motion.cjs`、`cast/key-motion.py`、`cast/motion.py`、`cast/motion.npz`、`cast/native-test.cjs`、`cast/fitting.html`、`cast/verify-motion.py`。测试用 GLB 导出另需根目录 `GLTFExporter.js`。核对时使用 `release` 参数。 |
| 网页姿态、接触与通行复测 | `cast/check.cjs`、`cast/clearance.py`、`cast/steps.cjs`、`cast/seating-check.cjs`、`cast/desk-check.cjs`、`cast/palms.cjs`、`cast/palms.py`、`cast/navigation.cjs`、`interiors/navigation.cjs`。路线净空检查还要读取根目录的 `campus.json`。 |

`cast/cache/` 与 `cast/look/cache/` 按需再生成。编译环境使用 Node.js、Playwright、Chrome、Python、NumPy、Pillow、SciPy、Embreex 与 Shapely。原生测试使用 Blender 4.5.17 LTS。角色来源链接在[人物制作记录](../people.md)。上游更新后，可用下列 SHA-256 检查是否仍与本次使用的文件相同。

| 构建输入 | SHA-256 |
| --- | --- |
| mh.zip | `D1EDA624CC0F5A13F23AC6A938FC3DD58F0819121BA086D6D98DAF89A758F486` |
| system.zip | `B542127A8E25547C7C29C19F2D1D2ADB9A664C80396ECD694095DBC8028A0107` |
| shirts01.zip | `A5A723B0E84A109BB190FCFEAC7F1DE4138D875DA3E30FE5B3340EAC9F38BCD3` |
| pants01.zip | `E4E0EC60DB34F279BE291A83CFD7B342A7C5CF09BB7676682A5F39F4F6AC4AD9` |
| glasses01.zip | `F215C58E09E31B7EE568C814067CB47704CEE6DA1F6FC01CFFB8E9FCA37BAFDD` |
| look/input/cheek01.zip | `EE96E19850878BBACAA8AC2B6A8EA871B667D36B21CA079E74062385B8FAE1E9` |
| look/input/eyebrows01.zip | `5425891DCE613BEF85C7117F7843CD49D57D1FB28127E76D77D2A2EACCB4FE78` |
| look/input/eyelashes01.zip | `B7B5EB97CFB930D93E8C067885801443BCAB2DCBBE6C2C2CFFF7AD87992077E8` |
| look/input/faceunits01.zip | `D113107BD7EB59F3AF4DF6FC0EC29BFCC593F496D0B336AEC14F086A80CE7146` |
| look/input/hands01.zip | `B874210DC3A9A179B73A3DD04976BC27521F47F985D106CE46FB45A480EE1701` |
| look/input/nose01.zip | `21AB5BBD05EC3F1CCAD44FF2D7A679CF8F2D8E8B368F5B7367BA00C7701DB906` |
| look/input/skins01.zip | `7495AB99287053BD19FF1636114E64B608994D9F7437FEA6CC75EA387F96DBA9` |
| look/input/skins02.zip | `1613F1EF3AFCA53094511D26620ED7CF1D2DEDC29ED3D384D60BDEBE250698AE` |

## 制作顺序

1. 确认建筑、桌椅、草坪和座位几何已更新。执行 `node cast/sac-check.cjs release campus audit`。按[环境遮蔽说明](INDOOR.md)逐个重算改过的房间，再执行一次核对。
2. 人物或地形如有调整，执行 `node cast/look/trace.cjs live record` 以获取当前装配表。按[人物制作记录](../people.md)复查手部、台阶、座面、毯面及净空。
3. 若改变了人物、动作或路线，执行 `node cast/sample-motion.cjs` 和 `python cast/key-motion.py --error .25`。依[动作说明](MOTION.md)核对独立测试场和完整校园。
4. 从最终网页生成 GLB，使用同一组数据制作 Blender 文件。再运行 `blender --background --factory-startup --python-exit-code 1 --python cast/verify-motion.py -- campus release`，对照未压缩的原始关节样本。重新发布网页时一并替换已更新的合并缓存。
