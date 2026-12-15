# Melville 图书馆局部反射与 Cycles 材质

网页在 `interiors/library.js` 末尾自带渲染用的着色器与压缩光照。浏览者无需另行下载贴图。模型导出参数 `?model` 跳过这组效果。桌面版加载九张局部环境图，触控版加载七张并降低入口图的分辨率。若浏览器不支持 WebP，页面沿用原有的立面反射。

## 从场景重新采集

九个机位都来自项目自己的三维网格。入口、室内隔断、灯罩和屋面使用分区反射，近距离视差根据门洞、遮棚、地板和房间边界估算。图像记录的是一个固定日照状态，夜间亮度跟随日照控制。移动的人与车不在预采集的反射中。掠射角、遮挡关系和夜景亮度仍会与完整光线追踪有差异。

从包含 `index.html` 的完整校园工程根目录执行。所需工具是 Node.js、可由 Node.js 加载的 Playwright、本机 Chrome 和带 libwebp 的 FFmpeg。首次重建不依赖之前的环境图缓存。若运行时将 Playwright 放在独立模块目录，先将本机的 `NODE_PATH` 指向该目录。仓库需有对应的场景资产和反映最新几何的室内遮蔽数据。`capture.cjs` 使用 `?render&melvilleCapture` 关闭上一批局部反射，确保入口玻璃不会反复叠加自身。

```powershell
node --v8-pool-size=1 interiors/radiance/capture.cjs
& '.\interiors\radiance\encode.ps1'
node interiors/radiance/build.cjs
node interiors/radiance/verify.cjs
```

若 FFmpeg 不在工程 `.tools/imageio_ffmpeg/binaries` 或系统 PATH 中，可用 `-Encoder` 指定可执行文件位置。先检查 `interiors/radiance/_work/entryA/radiance/probes.json` 与 `interiors/radiance/_work/entryHD/radiance/probes.json` 的亮度、位姿和分辨率。采集过程只使用一个 Chrome 浏览器。打开本地站点后，脚本在各机位将半浮点立方体投影为经纬图，使用线性颜色立方根和三通道 RGB565 编码。低分辨率及高分辨率共采集十二张图，另将南门内侧图缩小供移动端使用。编码和构建仅写入 `_work`。不同显卡、浏览器与着色器版本的像素可能略有差别。

`verify.cjs` 在 Node.js 检查裸模型导出、重新采集、桌面、触控与缺少 WebP 解码支持这五种模式的资源绑定。它不替代浏览器实景检查。核对生成的 `_work/library.js` 后，可将该文件替换到 `interiors/library.js`。现有的 `index.html` 引用路径保持不变。可在浏览器查看 `D.rooms.registry.get('library').radiance`。完整模式应返回 9 张图和 13 种材质，触控模式应返回 7 张图和 10 种材质。

## Blender 工程

在 Blender 4.5 内，待模型导入、公共空间灯具和玻璃初始处理完成后调用 `interiors/optics.py` 中的函数。参数 `height.project(u,v)` 沿用工程主流程将场地坐标转为平面坐标。重复调用不会重复增加灯源和节点。

```python
from interiors.optics import library_optics

glazing(s)
library_optics(s, height)
```

成片渲染如果启用了分区裁剪，北阅览室内向外看时需保留北窗外的真实地面、树木和建筑。在 `picture/plates.py` 的出片进程设 `FILM_WINDOWS=1`。本轮验证使用 `FILM_GROVE=6` 和 `FILM_ORCHARD=48`。这些参数只影响镜头测试和出片，无需为此重新导出 GLB。

网页分发保留完整校园站点，图书馆这部分更新只需替换 `interiors/library.js`。原生工程复建保留 `interiors/optics.py`、此目录脚本及完整建模资料。网页分发时可省略 `interiors/proto/`、`interiors/radiance/` 与任何 `_work/` 或预览文件。
