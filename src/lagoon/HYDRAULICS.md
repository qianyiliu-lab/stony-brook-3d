# Academic Mall 的喷泉与七段跌水

[喷泉照片一](https://commons.wikimedia.org/wiki/File:Sbufountain.jpg)和[照片二](https://commons.wikimedia.org/wiki/File:Stony_Brook_University_fountain.jpg)用于观察格栅、分股的侧喷口、喷射高度和石面湿痕。步道组织参照[景观工程项目页](https://vertexeng.com/projects/suny-at-stony-brook-academic-mall/)。台阶、槽中心线和水池边界还用到了项目中的航测剖面。照片只作观测依据。

## 运动

- 以米为单位，重力加速度取 9.81 m/s²。喷口时间由起射高度、抛物线顶点与落点高差决定。Blender 侧用几何节点计算每滴水的时间、位移和速度方向。动画慢放到 0.42 倍。
- 主喷泉的抛射终点根据拱形铜格栅、凹面石材重新求高。用落点分布生成二次反弹和一张打包的冲击密度图。石面泡沫和亮湿斑随落点改变。半径从喷口沿流向变化，液柱表面有随水流传播的周期扰动。
- 跌水按七个标高分段。近似把各道堰唇的水平出流速度定为 0.926 m/s，取实际落差计算飞行时间。水幕的参数轴对应通过堰顶后的时间，纹理沿这条轴移动，越接近下端，水纹拉得越长。
- 下游水面含波长从 4.2 到 40.3 厘米的行波。形态键使用成对的正弦与余弦基，驱动器控制相位，法线贴图补充毛细波。冲击带、泡沫消退、横向卷流和气泡边缘分开计算。
- 飞沫的短轨迹由瞬时速度和相当于 24 fps、约 116° 快门的曝光时间估计。它们是带有散射、衰减和覆盖率的定向椭球，避免在粒子寿命回绕时产生跨越整个画面的长线。连续的大水面有反射、折射和粗糙度变化。细小气泡的光传输只做单次散射近似。

## 复现与限制

主文件通过 `blender_spray.add_spray` 和 `lagoon.runoff.install` 接入动画。打开 .blend 后在时间轴拖动即可查看，无需运行随文件提供的 Python 脚本。网页使用 `flow.js`、`cascade.js`、`spray.js` 独立计算水体和镜面。GLB 交换文件保留一个静态水花状态。不同引擎的波形和飞沫数量会有差别。

这些流速、波谱和喷量为视觉拟合。没有对校园管网进行实测，也没有解耦合的三维输运方程。建模参考了 [Blender FLIP Fluids](https://github.com/rlguy/Blender-FLIP-Fluids) 对泡沫、飞沫与喷雾的分工、[Godot Waterfall Shader](https://github.com/CaptainProton42/GodotWaterfallShader) 对流向和遮挡的处理、[SideFX 的白水文档](https://www.sidefx.com/docs/houdini/fluid/sopwhitewater.html)及[湿泡沫研究](https://alexey.stomakhin.com/research/siggraph2022_whitewater.pdf)。本项目的函数、着色器和数据在本地独立编写，不依赖这些项目运行。
