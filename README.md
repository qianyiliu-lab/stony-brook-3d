# 光落庭间 · Stony Brook 3D

[直接漫游石溪大学西校区 / Enter the campus](https://qianyiliu-lab.github.io/stony-brook-3d/)

[90 秒横版影片 · 1920 × 1080](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/SBU-Courts-of-Light.mp4)　·　[竖版影片 · 1080 × 1920](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/SBU-Vertical.mp4)　·　[全部下载](https://github.com/qianyiliu-lab/stony-brook-3d/releases/tag/v2.0.0)

[![Academic Mall](docs/cover.jpg)](https://qianyiliu-lab.github.io/stony-brook-3d/)

这是一份独立制作的石溪大学三维校园体验。通过「去哪里」切换 46 个视点，点击「室内漫游」进入图书馆、艺术中心、王嘉廉中心、行政楼或学生活动中心的部分公共空间。按 F 切换步行，按 L 改变光线，按 M 打开地点菜单。移动端可通过屏幕控件操作。

首次访问会加载约 142 MB 的压缩场景。推荐使用支持 WebGL 2 和硬件加速的新版桌面浏览器。分块加载使用 HTTPS、SHA-256 和 gzip。较旧或内存不足的设备可能无法加载完整场景。可在本机从 docs 目录运行 `python -m http.server 8000 --bind 127.0.0.1` 后访问 http://127.0.0.1:8000/ 。

This independent, unofficial 3D reconstruction includes estimated geometry and interiors. It is intended for visual exploration only. It is not a campus navigation service.

## 数据与许可

地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[衍生地图数据库](docs/campus.json) 依照 ODbL 1.0 提供。航测资料来自 NYS ITS 与 USGS。三维资产、音乐、字体、引擎等采用各自的许可。参阅[资料来源和许可](https://qianyiliu-lab.github.io/stony-brook-3d/credits.html)和 [Three.js MIT license](docs/THREE-LICENSE.txt)。


## 光落庭间 II · 制作资料

[进入公开校园漫游](https://qianyiliu-lab.github.io/stony-brook-3d/) · [下载第二版](https://github.com/qianyiliu-lab/stony-brook-3d/releases/tag/v2.0.0) · [制作手记](Release/PROCESS.md) · [Blender 指南](Release/model/BLENDER.md)

![Stony Brook](Release/gallery/evening.jpg)

### 发行文件

- [SBU-Showcase.zip](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/SBU-Showcase.zip) 含 90 秒横竖两版宣传片、封面、英文字幕、配乐、图集、网页版与发布文案。
- [SBU-Web.zip](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/SBU-Web.zip) 是独立网页。解压后打开 index.html。
- [SBU-Source.zip](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/SBU-Source.zip) 含制作代码、打包后的运行资源、材质与剪辑记录等 1,207 个文件。仓库 src 便于查看脚本，完整制作资料请从发行包解压到独立目录。原始测绘 LAS、参考影像、工具安装包、渲染中间帧与临时缓存未纳入。
- [StonyBrook-GLB.zip](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/StonyBrook-GLB.zip) 为通用交换模型。
- Blender 4.5 LTS 原生文件有 [001](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/StonyBrook.blend.001) 与 [002](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/StonyBrook.blend.002) 两个按字节切分的卷。下载到同一目录后用 7-Zip 合并，或按下方说明恢复全部成品。
- 影片混音 master.wav、纯音乐 score.wav、漫游音乐 loop.wav 独立提供。原始许可与素材署名请见[资料来源](https://qianyiliu-lab.github.io/stony-brook-3d/credits.html)。

### 恢复完整交付目录

克隆本仓库，在仓库根目录使用已登录且有仓库访问权限的 GitHub CLI 和 Python 3.10+ 执行 `python restore.py`。脚本会下载缺少的附件并在 Restored 目录还原成品，按 SHA-256 校验全部 128 个文件。也可以先手动下载上面列出的九个附件至 downloads 子目录。请预留 14 GB 可用空间。已存在 Restored 时脚本会停止。

本仓库使用 GitHub Pages 从 main 分支的 docs 目录发布漫游。将恢复的完整交付物置于 Release 后，运行 `python publish-v2/build.py` 可重新生成分块网站。人物和部分室内布局为艺术重建，不能用于实际导航和测量。