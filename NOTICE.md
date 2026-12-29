# 素材、原型与署名

《开机日》是爱好者创作的非官方单机游戏。影视飓风、STORMCREW 等名称用来说明参观视频和建筑原型。本项目与原型公司没有隶属关系。原型公司没有委托或背书本项目。

## 源码与美术

- 游戏程序、虚构角色与对白、任务、场景几何、程序材质、录屏与测试工具由本项目制作，采用 [MIT](LICENSE) 许可。
- 渲染库 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 的代码与示例模块沿用 [Three.js MIT 许可](licenses/THREE.txt)。构建的单文件保留了这份声明。
- 「白沙发的右边」选景单用 [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) 在本机生成二维码，保留 [MIT 许可](licenses/QRCODE.txt)。客厅全景来自同一时刻、同一站位的六个游戏视角，由游戏场景渲染。
- 访谈试镜用本项目的阿禾和林渡布置机位。两种布景各有横竖两套镜头，12 幅画面均由本项目的 3D 模型渲染。吧台前的椅子为预演额外摆放。生成代码见 [布景和角色姿势](qa/interview-rig.mjs) 与 [渲染脚本](qa/pack-interview.mjs)。
- 人物以 [MakeHuman Community](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482) 的基础网格和 [官方素材包的 CC0 版](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 为起点，按 [CC0 1.0](licenses/CC0.md) 使用。素材涉及头、手、肤色底图、发型、衣裤和鞋。项目对它们重新裁剪、拟合、绑定、着色和量化，结果保存在 `game/art/` 的 `crew`、`dermis`、`fibres`、`crown` 和 `textiles` 等数据文件中。`wrists.json` 记录了同一拓扑上手部与前臂共用的顶点，供拼合腕部使用。[许可说明](https://static.makehumancommunity.org/about/license.html)
- `pigment`、`nuances` 和 `ensemble` 保存了用 AI 生成的虚构成年角色面部纹理。游戏按三维顶点投射肤色，眼球、镜框和动作由程序控制。工牌照片从着装后的游戏角色渲染。
- 离线制作低面数网格使用 [meshoptimizer](https://github.com/zeux/meshoptimizer)（MIT）。开发时用 [pypinyin](https://github.com/mozillazg/python-pinyin) 归类台词口形，结果只记录发音动作分类。游玩时无需连接这两项工具，也不需要麦克风。
- `game/art/light.json` 来自场景几何的离线照明计算。`game/art/env.json`、`intro.webp` 和 `tour.webp` 从实机画面生成。相框、屏幕及内置相册示例均来自游戏自身。`game/art/takes.webp` 是用 3D 场景渲染的 144 帧剪辑代理画面，`game/art/badges.json` 是游戏内头像。原片图像和人物肖像均未嵌入。
- 开源许可不授予第三方的商标、名称、视频、配音或个人肖像权。分发演示视频与游戏源码分开处理，演示中的旁白基于创作者本人授权的音色由 AI 合成。代码仓库没有声音参考文件或语音模型。

- `site/preview/` 中的四张 WebP、`docs/pics/card-handoff.webp` 和 `docs/pics/shelf-guide.webp` 来自游戏本身渲染的画面。旧手机机背、摄影机和场记签由代码建模。陈列架的尺寸与角度根据参观视频估测，机身上的光圈图案为游戏原创。

## 江岸外景与植被

影棚大门外的环线、建筑轮廓、桥梁、码头、隧道和地名为原创虚构场景。道路与园区的相接方式服务于游戏拍摄。请勿用于实地导航。道路几何、楼窗、交通设施与灯光均由程序构建。

以下素材来自 [Poly Haven](https://polyhaven.com/license)，均为 CC0。随仓库分发的派生纹理与树木网格沿用 CC0。来源页和制作者如下。

- 天空光照采用 [Kloofendal](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 的 Greg Zaal 与 Jarod Guest、[Wasteland Clouds](https://polyhaven.com/a/wasteland_clouds_puresky) 的 Sergej Majboroda 与 Jarod Guest、[Belfast Sunset](https://polyhaven.com/a/belfast_sunset_puresky) 的 Dimitrios Savva、Greg Zaal 与 Jarod Guest 的环境贴图。程序再根据时段和太阳方位计算光照。
- 江畔外景使用 Jan Burghardt 的 [Brick Wall 006](https://polyhaven.com/a/brick_wall_006) 与 [Pavement 04](https://polyhaven.com/a/pavement_04)、Amal Kumar 的 [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04)，以及 Dimitrios Savva、Rico Cilliers 的 [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001)。`qa/trace/masonry.mjs` 把扫描数据打包成 `game/art/masonry.json`。
- 道路表层使用 Rob Tuytel 的 [Asphalt 02](https://polyhaven.com/a/asphalt_02)。
- 驾驶舱的表面纹理来自 Rob Tuytel 的 [Brown Leather](https://polyhaven.com/a/brown_leather)，以及 colormass 摄影、Rico Cilliers 处理的 [Scuba Suede](https://polyhaven.com/a/scuba_suede)。`qa/trace/trims.mjs` 将 1K 漫反射与 OpenGL 法线贴图的细节打包到 `game/art/trims.json`，颜色和光照由游戏计算。
- 树木来自 Rob Tuytel 与 Rico Cilliers 的 [Island Tree 01](https://polyhaven.com/a/island_tree_01)、[02](https://polyhaven.com/a/island_tree_02)、[03](https://polyhaven.com/a/island_tree_03)，以及 Rico Cilliers 的 [Tree Small 02](https://polyhaven.com/a/tree_small_02)。
- 低矮植被来自 James Ray Cock 与 Jenelle van Heerden 的 [Wild Rooibos Bush](https://polyhaven.com/a/wild_rooibos_bush)，以及 Rico Cilliers 的 [Grass Bermuda 01](https://polyhaven.com/a/grass_bermuda_01)。

开发工具 `qa/trace/weather.mjs` 将上半球天空光照与沥青表面编码为 `game/art/weather.json`。`qa/trace/nursery.mjs` 从原始 glTF 采样枝叶分布、简化枝干和生成远景图集，输出 `game/art/nursery.json`。程序运行时使用已打包的结果。

## 江面光阵

鲸、光圈和花火使用项目自制点阵与动画。只供游戏中的图形渲染使用。

夜景月面贴图采用 [NASA Scientific Visualization Studio 的 CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/)（#4720，Ernie Wright / USRA，LRO / LROC），以原始 [lroc_color_poles_1k.jpg](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_1k.jpg) 的字节打包至 `game/art/moon.json`。来源说明见 [SVS 内容使用说明](https://science.nasa.gov/svs/svs-faq/) 和 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)。NASA 未参与或背书本项目。

## 游戏内音效

`game/art/foley.json` 中的 35 段环境音、车辆声和动作声使用 OpenAI 的 Sound 工具为本项目生成，经人工选段、均衡、循环接缝和电平处理，以 MP3 内嵌。其中 5 段用于剪辑室的轻敲、空格键停片和续播，8 段用于球杆、台球碰撞、落袋、乒乓球和地板反弹。这些拟音为模拟创作，未采集现场录音、人物声音或歌曲。项目按本仓库许可分发这些音效。游戏通过 Web Audio 播放，无需授权麦克风，首次操作后可用 0 静音。

### 可选的展品讲解

`game/art/guide-lines.json` 保存了为虚构的器材管理员老高设计的 11 句普通话合成配音，使用 OpenAI Sound 制作，经过剪辑、响度处理和口形标记。仅包含游戏台词和驱动口形的节奏数据。声音与台词按本项目许可随游戏提供。玩家可选用浏览器标为本地的中文语音，或选择自己有权使用的本机音频。游戏不采集麦克风，个人录音不随存档、分享链接和离线包分发。可用的音色与格式取决于设备。

## 创作者手记

姓名按 [《一个百大UP主的创业故事》公开署名](https://www.youtube.com/watch?v=sXDwR0r_4-I) 记录，另参考 [北京国际电影节对潘天鸿（Tim）的介绍](https://www.bjiff.com/ztlt/dsb_19490/202604/t20260409_192359_ext.html) 和 [Tim、李四维的探班访谈](https://www.bilibili.com/video/BV1HUckzCEwg/)。署名只对应相关作品。手记里的两组摄影练习由游戏作者设计。园区里能同行、合影、聊天的角色都是虚构人物。

合伙人经营模式的创作与商务分工还参考了[团队早期专访](https://www.digitaling.com/articles/766352.html)及[频道原片的编导署名](https://www.bilibili.com/video/BV1Bb4y1R7WQ/)。玩法没有复述一份现实岗位清单。所有拍摄项目、合作方、价格、时间、分数和会议提案均为游戏虚构。滑梯时间来自游戏物理模型。人物没有参与本项目、配音或为游戏背书的含义。

`guest-plates` 和 `fourth` 是为本游戏生成的静态 AI 同人插画。视觉参考包括[电影节工作照](https://www.bjiff.com/ztlt/dsb_19490/202604/t20260409_192359_ext.html)、[影视飓风的李四维篇](https://www.bilibili.com/video/BV1hFX6BFECi/)和本游戏渲染的主楼中庭。游戏包不含上述第三方参考照片或视频文件。两位身份使用第一人称操作，没有绑定到动态员工的身体。代码许可不授予人物、商标或品牌代言权。

江岸公路、潮生里和天鲸夜航是游戏虚构的外景。工业街区选材参考 [杭州小河公园项目](https://kkaa.co.jp/project/hangzhou-xiaohe-park/?language=en)。摩天轮高度和舱数参考 [Dutch Wheels 项目介绍](https://www.dutchwheels.com/en/portfolio/the-baku-wheel-baku)。车展区的两辆车为手工编写的近似几何，分别参考了[银色车尺寸](https://www.tesla.com/ownersmanual/cybertruck/en_us/GUID-12A976DD-EB60-431B-AFF1-5A37E95006DB.html)、[红色车照片](https://weibo.com/2/detail/5345208712564254)和[初代说明书](https://service.tesla.com/docs/Roadster/Owner/Roadster_2008_Owners_Manual.pdf#page=111)。展车的内饰、车轮和遮挡处有艺术加工。可驾驶的摄影车为原创设计。

## 参观依据

只按公开视频中可见的关系搭建场景。点击游戏中的「对照视频」会在浏览器另开对应的 B 站页面。视频时间可能随原作者更新而变化。「叠图对照」仅读取玩家主动选取、拖入或粘贴的本机截图。游戏与离线包都不含参观视频的画面和音轨。

| 参照视频 | 重点比照 |
| --- | --- |
| [经典主楼](https://www.bilibili.com/video/BV1ZM411E7FY/) | 展厅台阶、挑空中庭、二楼玻璃间和滑梯转弯 |
| [五号楼](https://www.bilibili.com/video/BV1qc6iBfEPT/) | 连廊、主楼正面、金属门框、皮卡旁的圆镜、剪辑台、产品部与试衣间 |
| [三号楼](https://www.bilibili.com/video/BV115DDBkEvD/) | 三栋楼的关系、深色门洞、绿色下沉客厅、吧台、餐区和健身区 |
| [主楼探班](https://www.bilibili.com/video/BV18qHL6UEtJ/) | 中庭作品屏、木凳、陈列墙、老手机和相框 |
| [三号楼电竞房](https://www.bilibili.com/video/BV16kEC6MEWL/) | 电脑桌、座椅和顶灯 |
| [影棚参观](https://www.bilibili.com/video/BV1We411z7mo/) | 参考摄影机、灯架与灯阵的类型。游戏把演播间放进主楼，方便完成拍摄任务 |
| [2024 年工作流分享](https://www.bilibili.com/video/BV13QzbYuEWr/?t=841) | 黄标签存储卡、透光格柜和后期工位的公开画面 |

画面来自不同年份。游戏整合了不同阶段的陈设。为方便玩耍，室内尺度、房间布局、任务路线、门和楼层连接都有设计上的改动。员工和通告均为虚构。请勿据此判断园区现状、人员安排或可通行区域。
