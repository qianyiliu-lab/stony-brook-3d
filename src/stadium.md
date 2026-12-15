# Kenneth P. LaValle Stadium 与相邻运动区

球场、看台、训练馆和相邻运动区由 [stadium.js](stadium.js) 离线生成。场地高差、建筑高度和室外通道沿用校园的米制坐标。照片用于比对颜色、轮廓、材料和细节布置，项目内的表面纹理均由程序绘制。

## 从球场到看台

- 从拉瓦勒体育场的漫游起点可以进入草坪。草坪原先就可通行，新增了西南下穿通道、上方平台、下层看台过道与东看台上层的环路。
- 从东边的下层环廊穿过悬挑看台下方，在入口转身面向场地，沿楼梯上行。到第一道护网后向侧面转，沿入口外侧的短梯折回，再经转角平台进入中央阶梯。
- 航拍和室外漫游可看到媒体楼、两侧楼梯塔、南侧蓝色斜顶、北侧服务楼、两块显示屏、七座场灯塔、东侧入口台阶和南侧门廊。看台的混凝土台阶、金属长凳、红色独立座椅、扶手和网片都是三维构件。
- 上层通道和西南桥面根据当前脚下高度选择楼层。通过已有的户外碰撞查询处理其余区域，保留校园交通、人行道、建筑入口及室内登记表。媒体包厢、更衣室和训练馆内部没有开放。

## 定位与实测

局部原点位于西经 73.123°、北纬 40.915°，X 向东、Z 向南、Y 向上。球场中心是 (−109.4775, −431.255)，绕 Three.js 的 Y 轴旋转 −0.1601376 弧度。建模使用了 [OpenStreetMap 场地](https://www.openstreetmap.org/way/365689147)、[草坪](https://www.openstreetmap.org/way/365689146)、[看台内边界](https://www.openstreetmap.org/way/365689139)和[场馆外边界](https://www.openstreetmap.org/way/835693485)。地图数据 © OpenStreetMap contributors，见 [ODbL 说明](https://www.openstreetmap.org/copyright)。

在 [纽约州正射图服务](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer) 和州级高程资料上复核场地相对位置。原始点云与高程索引见 [LiDAR 资料](lidar/README.md)。主场地形细化范围是 X 从 −204 到 −6 米，Z 从 −546 到 −318 米。该范围内用间距 2 米的 11,500 个节点替换校园 6 米网格。地形和行走使用同一组三角面，边缘对齐到原有校园地面，毫米量化带来的接缝误差小于 0.5 毫米。阶梯下方和隧道开口根据模型断面整平，无法从航拍直接读出这些位置的全部地表。

西侧灯头在自动提取树冠时被识别为三棵树。浏览器在生成地形和树木实例前将这三条记录移到实测树冠空缺处，同时调整树高，保留树列顺序和分类。三座西灯塔与该组调整后的树干中心最近距离约为 6.60、5.95 和 7.81 米。

后续按西侧 4,233 个植被回波复核了 49 处局部高点，筛得 15 处补充树冠。高度约 3.85 至 8.99 米，长短轴与朝向由水平点集估算。树形按点云轮廓和正射颜色推测，未确认具体树种。15 条记录已核对并合入共享植被数据，灯塔旁的 3 条迁移也已同步到原生工程生成逻辑。下文的整校图像检查在这批补树前完成，未再次用整校显卡渲染核对新增树冠。

## 场地与建筑依据

- [校方场馆介绍](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/lavalle-stadium.php)中的[全景航拍](https://www.stonybrook.edu/commcms/conference-event-services/_images/hero/athleticfields240502-drone-002.jpg)、[东看台视角](https://www.stonybrook.edu/commcms/conference-event-services/_images/site/lavallestadium-field.JPG)和[入口照片](https://www.stonybrook.edu/commcms/conference-event-services/_images/site/lavallestadium-entrance.JPG)用于定位场地端区、看台入口、场灯、南侧屋面和植栽。
- [校体育部](https://stonybrookathletics.com/facilities/lavalle-stadium/6)、[结构顾问](https://www.severud.com/academic/stony-brook-university-kenneth-p-lavalle-stadium/)、[北侧扩建承包商](https://www.fortunato.us/lavallestadium)和[历史看台照片](https://stadiumandarenavisits.com/visitsreviews/163-lavalle-stadium/)用于辨认预制台阶、立柱、窗带、入口回折楼梯和服务楼。相对场心，下层环廊约高 4.34 米，东上层看台约高 7.52 至 14.81 米，媒体楼主屋面约高 24.47 米，楼梯塔约高 27.47 米，灯塔顶部约高 33.6 至 35.6 米。
- [校务委员会命名决议](https://www.stonybrook.edu/sbcouncil/resolutions/kehoe-scoreboard.html)和[2023 赛季说明](https://stonybrookathletics.com/news/2023/8/25/football-whats-new-at-lavalle-stadium-this-season.aspx)用于核对南北屏幕布置。记分牌采用自绘的开场数字，场心采用普通字体的 SBU，不复刻狼头、校徽、赞助商图案或现场媒体。
- [校田径场资料](https://stonybrookathletics.com/sports/2016/8/25/facilities-ston-10-track-html.aspx)给出 8 条宽 42 英寸的跑道和两端直道。[校网球场资料](https://stonybrookathletics.com/sports/2016/8/25/facilities-ston-10-courts-html.aspx)用于核对场地数量。跑道、跳远区和两组网球场按正射图分区，旧场地用褪色表面区分。投掷场地与校园保留的[服务道路](https://www.openstreetmap.org/way/1046248640)相交处做了缩减。
- [Dubin 训练馆设计方](https://www.rvapc.com/works/stony-brook-university-dubin-family-indoor-training-facility/)和[校体育部](https://stonybrookathletics.com/facilities/dubin-family-indoor-training-center/18)用于核对膜结构与附属用房。按模型坐标旋转和拟合 15,999 个屋面点后，拟合子集的绝对高度残差中位数约 1.5 厘米，第 90 百分位约 3.8 厘米。这只描述被选屋面点与拟合曲面的吻合程度，不代表建筑或校园的绝对定位精度。

## 离线运行与灯光

[stadium.js](stadium.js) 在地形生成前加载。脚本向共享地形追加 2 米测量补丁，用 replacesAthletics 排除两处被精细模型替换的原有外壳。addStadium(THREE, group, D) 负责创建模型，纹理在本地生成。浏览器沿用校园日夜控制，夜景按七组灯塔的方位给场地和看台做局部照明近似。近处直线环廊利用太阳方向和网片间距计算细影。网片使用 [Three.js 的透明度测试与多重采样](https://threejs.org/docs/pages/Material.html)。

在 Blender 工程生成脚本中，先执行 [arena.terrain.inject](arena/terrain.py) 再构造 Ground，确保场地和树根取到同一高程。导入 GLB 后执行 [arena.studio.apply](arena/studio.py)，生成 7 组随场地移动的聚光灯并调整表面。场景自定义属性 lavalle_floodlights 在 0 到 1 之间连续调光。日景默认关闭，设为 1 开启夜场灯，脚本赋值后调用 scene.update_tag()。独立 GLB 保留几何体、颜色、网片、法线和文字，浏览器特有的着色逻辑不随 GLB 保存。

## 验收范围

| 项目 | 原场馆 | 当前场馆与相邻运动区 |
| --- | ---: | ---: |
| 几何批次 | 8 | 17 |
| 三角面 | 46,616 | 229,615 |
| 顶点 | 92,524 | 313,303 |
| 顶点及索引字节 | 3,610,496 | 15,012,402 |

以上只计场馆对象，不含全校地形、树木和额外阴影通道。独立 GLB 约 24.37 MB，15 张内嵌图像。按每像素 4 字节估算，原始纹理约 58.93 MB，未计多级贴图。2 米地形补丁单独使共享地面净增加 20,064 个三角面。

在整校 45 个视图中核对了日夜景、运动区、低机位和两帧摄影机画面。原有 10 条测试路线和 8 条新增路线的双向测试共 26 次到达目标。对 2,030 个采样位置和独立 GLB 做了净空检查，采用 0.233 米身体半径，未发现阻挡或脚下缺面。后续网影着色调整另用 8 个视图单独核对。Blender 独立导入测试确认贴图内嵌及七组灯光的关闭、半亮、全亮和再次关闭。

源码工程可在项目根目录使用下列命令复测。前两步需要 Node、Playwright 和本机 Chrome，后两步需要 NumPy 与 Pillow。测试结果写入 arena/proof 的本地目录。

~~~text
node arena/check.cjs quick check seatfront rung wire finish high
node arena/check.cjs model model
python arena/audit.py arena/proof/model/venue.glb
python arena/clearance.py arena/proof/model/venue.glb
~~~

[survey.py](arena/survey.py)、[ground.py](arena/ground.py) 和 [courts.py](arena/courts.py) 用于从本地测量资料恢复断面和坐标。[references.py](arena/references.py) 单独获取参考图，仅在重新校准时需要网络。浏览与渲染不依赖参考照片。场地外观以测绘和资料拍摄时段为准，后续施工可能改变局部布局。座号、分区牌、护栏尺寸、灯头结构和亮度为视觉估计，不能作为售票、无障碍或工程设计依据。
