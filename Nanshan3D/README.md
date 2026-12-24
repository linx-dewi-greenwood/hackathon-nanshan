# 逝者如食 · 南山立体时光地图

面向第一次考虑开餐饮店的人。主线是逛片区、看一个地址换过几块招牌、再算自己开店要卖多少。经营一个月留在试算结果末尾，随时可以退出。界面采用上一版的米色纸张、朱红印章、微缩街区和时间轴，三维城市承担空间导航。故事、租金、收入和成交量是演示设定。

## 直接演示

解压后双击 **dist/index.html**。建议用 Chrome 或 Edge，演示前把页面缩放调回 100%。不需要登录、密钥、联网、Node 或 Blender。根目录的 index.html 是构建模板。

1. 拖动空地平移，滚轮或双指缩放。右键拖动旋转和俯仰，右侧箭头、指南针、俯仰和复位可代替鼠标手势。右侧“夜景”会突出灯光。
2. 点击“看一间铺的五年”。手机入口是右边的红色播放键。镜头移到科技园 037 号铺。播到 2026 年约需 13 秒。底部播放键负责年份，点某一年会暂停。观察同一台空调下三块不同的招牌。
3. 点击“接过钥匙，试着开店”，选咖啡、15 万、自己守店。开张后剩 34,600 元，按设定营业 26 天，每天卖 47 杯才够三项月开销。改成请一人是 61 杯。可以继续选玩一个月，调整销量看现金变化。
4. 回到全区切换茶饮、咖啡、火锅、甜品，点亮点查看店铺。点击书签将铺位存在本机，收藏不会上传。旧店和空铺不代表亏损。遇到演示机关闭硬件加速，帮助页会显示 CPU 软件光栅化。

## 交给下一位实现者

请先运行交付版，沿上面的路线看一遍，再看源码。保留城市总览、固定铺位 ID、时间与开店情景分离。地图上一年代表一个截面，切换时只变更租户和灯光。更新地理数据时将真实地址和来源接到独立的数据表。禁止将演示租户倒灌成真实闭店记录。没有退场原因时保留“未知”。不用修改 HTML 内的长编码。

```sh
npm ci
npm run build
npm test
```

已在 Node 24、Three.js r172、esbuild 0.25.0 环境构建。build.cjs 将本地几何、坐标、样式、图像和渲染器打进一个文件。需要部署时只放 dist 的内容。源码中的 MODEL_BYTES 和 ROOFS 由构建脚本写入。tests.cjs 校验门店增减、铺位的全局唯一性、037 案例、214,272 组经营参数和输出文件。重构函数位置时一并更新测试使用的代码片段边界。

| 文件 | 改动位置 |
|---|---|
| main.js | plots 生成 4,464 间模拟铺，samples 选出片区样本。stats 汇总，layout 将灯光与标牌投影到屏幕，hit 处理点选。homeCam 管初始构图，tour 与 story 管连续剧，archive 管单铺记录，calc 管试算 |
| engine.js | 同一份三角网格，两条渲染路径。WebGL 2 可用时走 Three.js 正交镜头、顶点色和深度缓冲。否则用逐三角形 CPU 光栅化。交互时降采样，停下恢复精度 |
| index.html、theme.css、map.css | 页面、基础控件、三维专属图层、昼夜与响应式布局 |
| sites.json、osm_index.json | 按序对应。前者是场景中的模拟定位锚点，后者依次为 OSM way ID、中心 x、中心 y、登记或按层数推算的高度、建筑名称。缺高度记为 null |
| model.bin、layers.json | 浏览器运行网格和各层的起始三角形下标。每三角形 22 字节，9 个小端带符号 16 位数表示三个 XYZ 坐标，除以 2 得场景米，之后 RGB 各一字节和一字节分组标志。颜色预烘焙，双面显示 |
| Nanshan.blend、Nanshan.glb | 可编辑的 Blender 项目与通用三维模型，均为八个网格层。GLB 为 glTF 2.0，含顶点色，无需 Draco。浏览器走 model.bin，GLB 给其他工具导入 |
| shops.webp、coins.webp | 品类卡片和纪念章图集。它们没有参与三维底图生成 |

## 从 Blender 回写网页

模型在 Blender 4.3.2 制作与回读。场景中每 Blender 单位相当于 100 个场景米，Z 向上。选中网格后进入编辑模式，按 L 可选中相连部分。顶点色名称为 Tint，类型 BYTE_COLOR，域为面角。可对地形、侧壁、公园、水面、路网、楼群、华润大厦和体育场分层编辑。两个地标采用近似造型。模型以观察为目的，未做封闭实体或打印检查。

在项目根目录运行以下命令。blender 需在 PATH 内，或用实际安装的可执行文件完整路径。修改器先应用，材质先烘焙到 Tint。脚本读取可渲染网格，取每个三角形的三角点平均色，忽略灯光、贴图、动画。新输出目录不要已有 model.bin。

```sh
blender -b -t 3 -P sync_blend.py -- Nanshan.blend baked-v2
```

保留原始文件，再用 baked-v2 内的 model.bin、layers.json 成对替换同名文件，运行 npm run build 和 npm test。若平移、删除建筑，需同步修订 sites.json 的锚点。若需同时更新 GLB，先备份再运行以下命令。

```sh
blender -b -t 3 -P export_glb.py -- .
```

## 重新构建地理数据

网页和交付模型已包含处理后的几何。只有更新城市数据时才需本节。使用 Python 3.12 与 requirements.txt，在单独的工作副本执行，以免覆盖手工修改。raw 和 ponds 是脚本自己生成的临时 pickle，勿加载外部同名文件。

1. Geofabrik [广东页](https://download.geofabrik.de/asia/china/guangdong.html) 的 OpenStreetMap 广东提取物，保存为 gd.osm.pbf。本版使用 [2026-12-23 快照](https://download.geofabrik.de/asia/china/guangdong/guangdong-261223.osm.pbf)。上游会轮换旧快照，使用新版要重新检查边界、几何数量、示例锚点和测试。
2. 依次执行下列命令。dem.py 拉取九张 Terrarium 高程瓦片，断网时使用随包的地形瓦片副本即可。最后两条会重新生成 Blender 文件与 GLB。

```sh
python -m pip install -r requirements.txt
python extract.py
python lakes.py
python dem.py
python generate.py
python finish.py
blender -b -t 3 -P blender_import.py -- .
blender -b -t 3 -P export_glb.py -- .
npm run build
npm test
```

3. base.py 将行政边界 5664195 与海岸线切分，取主陆块，未包括离岛与海域。局部原点为 113.94°E、22.55°N。x=(经度−113.94)×102900，y=(纬度−22.55)×110900。仅用于本区可视化，不能直接叠加其他坐标系。高程平滑，低地归平后增强山体，楼高视觉倍率约 3.55，比例尺仅指水平面横向。地图无测绘精度承诺。
4. 11,339 个筛选后的建筑轮廓中 4,685 个有高度或层数，其余按规则估计。建筑索引的高度在有层数但没有高度时按每层 3.3 米估算。部分建筑、桥梁、水系和公园存在遗漏或穿插。城市单一快照不随年份重建。八个片区是演示分组，没有套用法定街道边界。按最近屋顶分配模拟铺位，点位不对应真实餐饮商户。
5. 原始网格 310,483 个三角形。Blender 导入时清理零面积面和重复面，成品 310,398 面。sync_blend.py 已回写到独立目录并核对数量。GLB 已在 Blender 重新导入，8 层共 310,398 面。网页预览环境未开启 WebGL 2，实测为软件路径。上线前应在目标 GPU 和真机验证帧率及内存。

## 数据源与署名

- 地理数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，经 [Geofabrik](https://download.geofabrik.de/) 提取。随包的 OSM 衍生数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，保留数据来源与许可链接。
- [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 于 2026-12-24 访问，Mapzen / Tilezen，AWS Open Data。高程来源及许可见 [Terrain Tiles attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。图幅为 Terrarium z12，x 3343–3345、y 1783–1785。
- Three.js 许可见 THREE-LICENSE.txt。门店插图及纪念章沿用《逝者如食》上一版团队原型。未接入在线 AI、商家查询或付费地图接口。收入假设不包含税费、老板工资、折旧、平台费等，不可用作签约依据。
