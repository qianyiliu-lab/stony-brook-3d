# 光落庭间 · Stony Brook 3D

[直接漫游石溪大学西校区 / Enter the campus](https://qianyiliu-lab.github.io/stony-brook-3d/)

![Academic Mall](docs/cover.jpg)

这是一份独立制作的石溪大学三维校园体验。通过「去哪里」切换 46 个视点，点击「室内漫游」进入图书馆、艺术中心、王嘉廉中心、行政楼或学生活动中心的部分公共空间。按 F 切换步行，按 L 改变光线，按 M 打开地点菜单。移动端可通过屏幕控件操作。

首次访问会加载约 142 MB 的压缩场景。推荐使用支持 WebGL 2 和硬件加速的新版桌面浏览器。分块加载使用 HTTPS、SHA-256 和 gzip。较旧或内存不足的设备可能无法加载完整场景。可在本机从 docs 目录运行 `python -m http.server 8000 --bind 127.0.0.1` 后访问 http://127.0.0.1:8000/ 。

This independent, unofficial 3D reconstruction includes estimated geometry and interiors. It is intended for visual exploration only. It is not a campus navigation service.

## 数据与许可

地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[衍生地图数据库](docs/campus.json) 依照 ODbL 1.0 提供。航测资料来自 NYS ITS 与 USGS。三维资产、音乐、字体、引擎等采用各自的许可。参阅[资料来源和许可](https://qianyiliu-lab.github.io/stony-brook-3d/credits.html)和 [Three.js MIT license](docs/THREE-LICENSE.txt)。
