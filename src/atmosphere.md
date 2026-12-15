# 秋季近景细节

`atmosphere.js` 为网页和影片增加秋季环境细节。调用 `const autumn = addAtmosphere(THREE, flora, D)` 建立场景，在每帧调用 `autumn.update(t, night)`，时间单位为秒。运行时只使用本地几何与生成纹理。

枫叶由卷曲的三维轮廓和叶脉纹理组成。落叶、橡实依树穴、铺装带、池壁及 Staller 台阶排布，另有 18 片叶子在树下随风飘动。Roth Pond 东岸草丛沿水岸采样，给水鸟和倒影保留开阔水面。草丛、灌木、落果的种类、数量和季节变化均为美术设定。

水岸和草地轮廓参照 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 的 [Roth Pond 水面](https://www.openstreetmap.org/way/54482683) 与校园地物数据，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。喷泉和步道位置见 [景观说明](landmarks.md)。
