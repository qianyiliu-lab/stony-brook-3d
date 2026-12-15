# 学生活动中心｜Student Activities Center

沿 Academic Mall 从东向西，弧形餐厅、绿顶门廊、砖楼和玻璃大厅构成一段连续的校园街景。[校方建筑简介](https://www.stonybrook.edu/commcms/studentaffairs/for/building_highlights/student_activities_center.php)提到了两座玻璃中庭。模型让访客从四个入口进入两座中庭，沿台阶或折返坡道在大厅与餐厅之间通行，还可以走上餐厅二层。

## 建筑依据

| 参考资料 | 落到模型里的细节 |
| --- | --- |
| [OpenStreetMap 建筑轮廓](https://www.openstreetmap.org/way/55446707) | 建筑基底、天井、入口与弧线。取弧段 11 个节点作最小二乘圆拟合，半径约 17.52 米，玻璃及龙骨外沿约 17.85 米。地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。 |
| [纽约州正射影像](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer)和[纽约州与 USGS 的 Long Island 2024 高程数据](https://elevation.its.ny.gov/arcgis/rest/services/DEM_2024_Long_Island/ImageServer) | 定位屋脊、玻璃屋面、天井和通风筒。由点云栅格剖面估计主楼檐口约 12 米、屋脊约 16 米，高度相对本项目高程基准。 |
| [校园广场照片](https://www.stonybrook.edu/commcms/studentaffairs/for/images/SAC%20Plaza%203.jpg)、[校方西入口近照](https://www.stonybrook.edu/res/_images/images-by-page/resident-assistant-conference/Web-Ready-CLC-Exterior-13_2x3.jpg)、[学生会秋季航拍](https://stonybrookusg.com/accounting-office)和[圆弧窗夜景](https://www.discoverlongisland.com/listing/stony-brook-university-student-activities-center-and-student-union/1339/) | 两面玻璃幕墙、白色门斗、横向分格、檐下装饰、建筑字牌、绿色雨棚、外墙窗间装饰、屋顶通风筒、广场圆环和室外遮阳桌。 |
| [2023 年场地使用指南](https://www.stonybrook.edu/commcms/studentaffairs/for/facilities/Student%20Activities%20Center%20Scheduling%20Guide%204.10.2023.pdf)及[校方室内场地介绍](https://www.stonybrook.edu/commcms/studentaffairs/for/reservations/indoor_spaces.php) | 参照 PDF 文件第 51 至 57 页、61 页和 63 页的大厅、整体关系、二层及餐厅活动布置图。以实地入口和已知弧面为锚点调整空间关系。活动图注明未按比例绘制，桌椅数量随活动而变。 |
| [校方大厅实景](https://www.stonybrook.edu/commcms/studentaffairs/for/facilities/lobbies/220923_SAC%20Lobby_007.jpg%20v3.jpg) | 双层通高空间、三列灯槽、浅赭色砖墙、彩色骑行主题浮雕、阶梯和坡道、暗色围椅、红色高背转椅、木桌及桌面电源。浮雕是用圆盘、扇片和弯折杆件重新设计的装饰。 |
| [SAC Market 实景](https://news.stonybrook.edu/oncampus/a-look-inside-the-new-sac-market/)、[餐厅改造报道](https://news.stonybrook.edu/oncampus/see-whats-new-at-sac-food-court-2/)及[校方餐饮目录](https://www.stonybrook.edu/dining/where-to-eat/retail-dining-locations.html) | 咖啡台、黄色柜台顶带、饮品冷柜、点餐屏、糕点柜、玻璃挡板与不锈钢餐盘。图形、菜单及餐品由本地程序绘制或建模，店铺布局取不同年月的公开资料综合推定。 |

## 漫游与建模

北门和西门通往有彩色骑行装饰的大厅。东侧六级台阶与折返坡道接入餐饮走廊，穿过市集可到达弧形落地窗餐厅。绿色雨棚下和圆弧东端另有门斗。沿餐厅东端的 21 级楼梯可以进入 The Loft，俯视主餐厅。

- `sac.js` 建立外墙、屋顶和场地。与 `world.js` 配合，移除基础建筑封住门洞的对应墙段。门扇、玻璃、固定侧窗、五金和门槛分别成形。
- `cast/sac-room.js` 通过 `addSACRooms` 注册双层空间、室内人物、九盏局部点光源和五个预设机位。通行面与实体构件使用同一套本地坐标。大厅、餐饮层和二层地坪在模型中的高度依次为 −0.398、0.490 和 4.074 米，这些值用于场景连接。
- `cast/indoor-ao.js` 与 `cast/sac-ambient.js` 为家具、墙角和地坪提供静态近距离光线遮蔽。烘焙结果匹配静态网格后生效。导入 Blender 的版本减弱这项影响，给真实光照留出余量。
- 在项目根目录执行 `node cast/navigation.cjs` 可复测四个门洞的水平射线，并在 16 厘米网格上检查展厅入口、坡道、梯段、餐饮区和预设视点之间的连通性。测试采用半径 25 厘米的漫游碰撞体。

照片只用于观察。公开资料覆盖不了完整室内结构，走廊、二层楼梯、机电、照明和家具尺寸有推定成分。办公区、后厨和独立活动厅未向漫游开放。该场景用于校园可视化，不用于现场导航、尺寸复核或设施管理。
