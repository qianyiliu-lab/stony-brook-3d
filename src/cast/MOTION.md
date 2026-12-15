# Blender 原生人物动作

在 `StonyBrook.blend` 中打开时间线。视口里把播放范围设为第 1 至 1,440 帧，24 帧每秒。选中 `Campus | Character rigs` 集合中的某个 `Rig`，切换到姿态模式，即可调整人物。动作、骨骼、权重和手持物轨迹已嵌入 Blender 文件。播放和渲染无需插件、联网或逐帧 Python 回调。

## 镜头与剪辑

- 45 位行人各有一分钟的路线，包含地面转折、楼梯和朝向。动作编辑器中 `Route` 是根物体的移动和偏航。末尾第 1,441 帧给最后一帧提供插值边界。跨接长镜头时请核对路线的起点与终点。
- 122 位就座或驻足人物使用各自的五秒 NLA 片段，每段长 120 帧，连续重复十二次。末半秒在关节局部空间完成过渡。39 件书和手机另有 `Handheld` 动作。剪辑手部动作时要同步移动道具的片段。
- 骨架按体型共享 13 份静止骨架数据。各角色独立控制 38 根骨骼，分为 `Body`、`Face`、`Hands` 和 `Bend corrections` 四组。进入编辑模式改变静止骨架，会同时影响同体型角色。仅改变某一人的姿态时使用姿态模式。
- 动作编辑器中搜索 `Campus loop` 可找到五个独立片段。分别为站立 `Stand`、坐姿 `Sit`、交谈 `Talk`、打字 `Type` 和原地步行 `Walk`。片段的 `actor_profile` 属性给出匹配的体型。试用时在骨架副本上静音原有的 NLA 轨道，按场景的椅高、桌高和地面调整位置。
- 网页按实时公式连续求解动作。Blender 中人物由采样动作驱动，主要供成片和进一步编辑。五秒循环的呼吸、眨眼和交谈节奏会重复。遇到急转身或非常近的手部镜头，仍应检查衣料、鞋底和物件之间的间隙。

## 在场景中恢复动作

项目的 `blender_scene.py` 在制作阶段已自动调用下列接口。输入为包含高精度静态人物的配套 `StonyBrook.glb`、`cast/motion.py` 和 `cast/motion.npz`。GLB 单独使用时保留定格姿态。以下示例适用于在空场景中从项目根目录运行的 Blender Python。

```python
from pathlib import Path
import sys
import bpy

root = Path.cwd()
sys.path.insert(0, str(root))
from cast import motion

bpy.ops.import_scene.gltf(
    filepath=str(root / "StonyBrook.glb"),
    import_pack_images=True,
    import_shading="NORMALS",
    merge_vertices=False,
    import_select_created_objects=False,
)
scene = bpy.context.scene
scene.render.fps = 24
scene.render.fps_base = 1
scene.frame_start, scene.frame_end = 1, 1440
report = motion.activate(scene, root)
print(report)
```

激活过程按编号、名字与三角面顺序查验角色，重新写入静止姿态、法线和逐顶点权重，并保留原材质、颜色和 UV。建模单位为米。网页的 `(x,y,z)` 对应 Blender 的 `(x,-z,y)`。请保留人物的对象名称、分离的三角面和原始缩放，直到绑定结束。成功后场景自定义属性 `campus_motion` 中会记录统计。对同一场景重复调用将返回已有记录。需要替换动作源时从配套的静态模型重新生成。

## 更新镜头中的人群

更改室内座位、地形、沿湖长椅、角色网格或动作求解器后，先按[人物制作记录](../people.md)更新网页资产，再在项目根目录执行。使用 Node.js、Playwright、Google Chrome、Python 3.10 或以上版本与 NumPy。测试采用 Blender 4.5.17 LTS。

```powershell
node cast/look/trace.cjs live record
node cast/sample-motion.cjs
python cast/key-motion.py --error .25
```

第一步读取整座校园实际装配后的座位、室内人物和各门廊的额外高程，输出 `cast/cache/scene-actors.json`。本次 60 秒内记录了 282,504 个不同的落脚高度查询位置，其中 6,605 个位置需按组装后的建筑铺装修正。原有的 `sac-check.cjs ... trace` 不记录这些高程修正。第二步以网页骨骼求解器逐帧采样，核对组装位置并输出 `joints.bin` 和 `joints.json`。第三步先去除父骨骼运动，统一四元数符号，随后按各部位的位移或旋转误差自适应删减关键帧。`--error` 表示容差倍数。减小数值会增加保留的关键帧。程序将静止网格、权重和动作曲线打入约 27.34 MB 的 `cast/motion.npz`。如有网格或道具变化，应使用同一版本的网页重新制作 GLB。

## 验证与误差

制作环境采用 Blender 4.5.17 LTS、24 帧每秒。167 位人物共有 211 个动作、20,499 条曲线和 5,571,774 个 Blender 关键帧。数量包括 39 件手持物和 5 个独立示例。颜色属性 `Dressed portrait zones` 将皮肤、布料、发丝和角膜响应映射到同一个人体网格。59 副镜片各有独立的头部绑定和减反射材质。

[近景制作流程](look/README.md)中的内存测试会在空场景中从真实人物顶点和曲线搭建全部角色，复核 15 个指定帧。它使用手持物的变换节点，不加载整座校园，适合开发阶段核对动作。三个指定帧各抽查约三分之一的角色，每隔 53 个顶点取样一次。循环首尾另行比较。

| 检查项 | 本次抽样最大误差 |
| --- | --- |
| 关节世界坐标 | 0.859 毫米 |
| 手持物局部位置 | 0.146 毫米 |
| 蒙皮顶点局部位置 | 0.707 毫米 |
| 循环首尾关节位置 | 0 毫米 |

动作压缩器另以正向运动学逐帧重建，所有样本的关节最大误差为 1.040 毫米，脚踝为 0.673 毫米，手腕为 0.855 毫米。这些数据衡量动作传递精度。人物接触、穿插与表演自然度仍须查看实拍机位下的画面。内存测试不经过 glTF 导入器。生成配套校园场景后，可运行下列命令独立核对最终的 `StonyBrook.blend`。核对读取项目根目录中的 Blender 文件与 `cast/cache/joints.bin`。

```powershell
blender --background --factory-startup --python-exit-code 1 --python cast/verify-motion.py -- campus release
```
