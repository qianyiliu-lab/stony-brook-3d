# 室内环境遮蔽

`cast/indoor-ao.js` 提供 `RoomAmbient.snapshot` 和 `RoomAmbient.apply`。搭建场景时加载它和 `cast/sac-ambient.js`，再执行室内建模函数。`interiors/rooms.js` 在房间注册后自动查找对应的光照记录。文件名中的 SAC 沿用最早测试时的名称，当前为所有已烘焙公共空间共用的数据文件。

## 构建

使用 Node.js、Python 3.10 以上版本、NumPy、SciPy、Pillow 和 Embreex。制作时使用的是 embreex 4.4.0.post1。带 `--site` 的命令还需在 Node 模块路径中提供 Playwright，并安装 Google Chrome。运行时无需这些工具。以下命令均从项目根目录依次执行。

```powershell
python cast/bake-room.py sac --density 23 --floor-rays 44 --vertex-rays 40
python cast/bake-room.py theatre --density 19 --floor-rays 36 --vertex-rays 36
python cast/bake-room.py library --density 22 --floor-rays 40 --vertex-rays 40
python cast/bake-room.py wang --site --density 20 --floor-rays 32 --vertex-rays 32
python cast/bake-room.py admin --site --density 19 --floor-rays 32 --vertex-rays 32
```

- `cast/room-snapshot.cjs` 读取实际网格和室内行走面，在 `cast/cache/` 留下临时几何快照。SAC、剧院和图书馆有独立的 Node 构建入口。指定 `--site` 会在无头浏览器里打开完整的本地场景，适合新建筑和最终复核。
- `--reuse` 仅供几何未修改的光照对比。`--suffix=-preview` 可以先生成试算文件。正式运行会更新 `cast/sac-ambient.js`。不要并行合并多份缓存。
- `--density` 的单位是每米像素数。`--height` 可多次传入，手动选取局部楼面高度。默认从 `room.floor` 和三角面相交处筛选面积足够的水平面。未登记的顶棚与桌面不会自动收到地面投影。需要排除的网格可设 `mesh.userData.skipContact=true`。
- 新房间先调用 `D.rooms.add` 注册稳定的 `id`、`root` 和 `floor`。把上面带 `--site` 的命令中的房间名换为该 `id`，无需再增设网页资源。

## 原理和范围

Embree 做短距离余弦加权半球追踪。每个位置使用固定起始相位的分层方向，分近、远两个尺度计算衰减。对地坪单独生成高密度灰度图，使用两档滤波，在椅脚周边保留较紧的明暗交界。其余材料按已有顶点颜色乘以环境遮蔽。所有实例参与遮挡，重复实例共享一组代表位置的顶点明暗。字符、透明构件、发光体、动态人物以及标记为忽略的物体不参与室内静态追踪。

数据按室内局部空间的顶点与变换指纹核对。新增、移动或删除网格后，系统仍能使用匹配的顶点明暗。只有全套网格匹配时才显示地面图，避免旧家具影子留在地面。改动三角形拓扑、法线、门洞或行走面后都应重新计算。静态环境遮蔽是近距离补光层，不包含整栋楼的全局光照。常规网页使用全强度。模型导出模式保留 20.5% 顶点明暗变化。`export.cjs` 按 `ambient contact` 名称排除地面投影，避免 Blender 透光和阴影被平面干扰。

## 验收

```powershell
node cast/sac-check.cjs release campus audit
node cast/navigation.cjs
node interiors/navigation.cjs save
```

全站检查会打印每个房间的 `matched`、`total`、`vertices`、`floors`。加上 `audit` 会核对五处场地的网格和地坪数，向 `cast/cache/room-audit.json` 写出结果。房间缺失或匹配不完整时以非零状态退出。`missing` 记录未注册的房间，先查入口脚本。`stale` 记录须更新的房间，逐个按上方对应命令重新计算，再复测。若独立构建与全站仍有差异，给该命令加上 `--site` 从装配后的网页读取最终几何。请同时目视核实 `floors` 与实际楼层、平台或看台数量相符。更改相机、贴图和动态人物无需重算静态遮蔽。变更静态家具、墙体和楼板后先烘焙，再生成最终的 GLB 和网页发布包。

以下为这次核对的参考值。后续增减实体、楼层或看台时，数值会随之改变。

| 房间编号 | 匹配网格组 | 含遮蔽的顶点 | 地面投影 |
| --- | ---: | ---: | ---: |
| sac | 31 | 267,234 | 7 |
| library | 22 | 646,603 | 2 |
| theatre | 24 | 94,888 | 29 |
| wang | 15 | 125,880 | 2 |
| admin | 41 | 86,088 | 2 |

`node cast/navigation.cjs` 检查 SAC，四个 `Portal` 后的碰撞数组应为空，测试点应全为 `OK`。`node interiors/navigation.cjs save` 更新综合室内通行报告，去掉 `save` 可以只读复测。独立光照数据文件只在 `cast/cache/` 中作构建中间结果，网页只需要合并文件 `cast/sac-ambient.js`。
