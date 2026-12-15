# 近景人物构建与复测

在项目根目录运行。Python 3.10 或更高版本需包含 NumPy、Pillow、SciPy、Embreex，限制线程时另需 psutil。网页测试用 Node.js、Playwright 和 Chrome。原生测试采用 Blender 4.5.17 LTS。

## 从资源包生成候选版本

基础输入和 CC0 下载地址见[人物制作说明](../../people.md)，校验码见[交付清单](../FILES.md)。本目录使用 `../compile.py` 的骨架、地图图块与拟合函数。直接执行旧的 `compile.py` 只会生成早期角色。本版区域肤质、服装、毛发和辅助骨骼的入口是 `build.py`。

1. `face.py`、`anatomy.py` 处理形体目标、眉睫、曲面眼球、牙齿和镜片。 `groom.py`、`haircut.py`、`sweep.py`、`nape.py` 依照各头部的射线交点生成发型、发髻和散发。
2. `tailor.py` 自适应细分衣裤，补足膝、肘、领口、腰边、纽扣与帽兜体积。`satchel.py` 拟合织带、拉链、侧袋和包底。`surfaces.py` 分配颜色、法线和粗糙度图集。
3. `contacts/` 保存人工核对后的握持约束，单位米。书页和手机的坐标系跟随手持物。肩带使用胸部局部坐标。若替换网格，`hands.py`、`device.py` 和 `strap_fit.py` 可重新拟合候选解。先运行一次 `build.py`，再运行对应求解器。初步解写入 `cache/`，使用 `build.py --package` 试装。用 `node cast/look/straps.cjs` 获取站姿矩阵，然后可执行 `python cast/look/strap_fit.py --calibrate` 和 `python cast/look/build.py --package` 细调。重新检查姿态并保留通过测试的约束。`--reference` 使用已核对的三份解。
4. `drape.py` 及 `bake-blanket.py` 拟合毯面和环境遮蔽。前者调整 18,837 个采样点的高度，后者以 3,616,704 条射线计算毯面与放置物之间的接触暗部。两者只改动本目录的 `people.js`，不改网页入口。
5. `staging.py` 按正式测试脚本生成独立验证脚本。 `character_shader.py` 中的 Blender 材质逻辑嵌入本目录的 `motion.py`。角色数据、测试输入和数值报告均在 `cache/`，曲线存档位于本目录的 `motion.npz`。

```powershell
$env:SBU_CAST_THREADS='4'
$env:OPENBLAS_NUM_THREADS='2'
python cast/look/build.py --atlas --reference
python cast/look/staging.py
python cast/look/drape.py
python cast/look/bake-blanket.py
python cast/look/staging.py --native --lod
node cast/look/lod.mjs --staging
node cast/look/trace.cjs
node cast/look/sample-motion.cjs
python cast/look/key-motion.py --error .25
node cast/look/colours.cjs
```

## 复查接触、通行和骨骼

```powershell
node cast/look/check.cjs release
node cast/look/steps.cjs release
node cast/look/seating-check.cjs release
node cast/look/desk-check.cjs release
node cast/look/lawn-check.cjs dump
node cast/look/hold-check.cjs
node cast/look/phone-check.cjs
node cast/look/straps.cjs
python cast/look/satchel-check.py
node cast/look/palms.cjs all
python cast/look/palms.py
blender --background --threads 4 --factory-startup --python-exit-code 1 --python cast/look/verify-memory.py -- release full
```

街景按 120 秒采样，步道另测两名上下阶行人。19 位读者共复测 2,318 个手腕位置，20 位手机使用者共复测 1,220 个手腕位置，两类握持约束与附件的相对位移在数值精度内一致。肩带检查在 5 位驻足者的 16 个动作时刻测试手与衣物、包带的相交情况。此检查未包含头发与衣领等所有可能的接触。

## 网页与 Cycles 的匹配镜头

```powershell
node cast/look/preview.cjs final lite pair pair@0 hands67 page67 face7 face9 body9 rec strap166
blender --background --threads 4 --factory-startup --python-exit-code 1 --python cast/look/render.py -- final face7 face9 body9 --memory --studio --high
```

Web 样片由本机 Chrome 使用正式着色器和道具生成，`lite` 表示读取含两档简化网格的完整候选数据。近景仍渲染高精网格。`--memory` 的 Blender 样片从真实角色数组加载人物。独立舞台的道具使用接触代理，适合检查眼睛、头发与服饰的响应。书本、流苏和杯身细节应检查 Web 样片或整场景镜头。

## 集成

`python cast/look/promote.py` 只核对版本、网格散列、动作、时间戳和测量报告。核对通过后，`python cast/look/promote.py --apply` 将已检验的网页、原生与测试文件同步到父目录，并在 `cache/previous` 中保留首版脚本副本。此脚本不会导出 GLB 或保存 Blender 场景。切换后执行 `node cast/look/trace.cjs live check` 比较正式网页中的人物位置。之后按[动画制作说明](../MOTION.md)使用匹配的静态模型重建原生场景。发布网页无需携带本制作目录。
