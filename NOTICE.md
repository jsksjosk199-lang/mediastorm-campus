# 素材、原型与署名

《开机日》是爱好者创作的非官方单机游戏。影视飓风、STORMCREW 等名称用来说明参观视频和建筑原型。本项目与原型公司没有隶属关系。原型公司没有委托或背书本项目。

## 源码与美术

- 游戏程序、虚构角色与对白、任务、场景几何、程序材质、录屏与测试工具由本项目制作，采用 [MIT](LICENSE) 许可。
- 渲染库 [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) 的代码与示例模块沿用 [Three.js MIT 许可](licenses/THREE.txt)。构建的单文件保留了这份声明。
- 人物的基础面部和手部几何取自 [MakeHuman Community 的公开资源](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482)，按 [CC0 1.0](licenses/CC0.md) 使用。`game/art/crew.json` 存储经过裁剪、调整和量化的顶点及三角形。项目另行制作了发型、服饰、表情、骨架与动作。[MakeHuman 许可说明](https://static.makehumancommunity.org/about/license.html)
- `game/art/light.json` 来自场景几何的离线照明计算。`game/art/env.json`、`intro.webp` 和 `tour.webp` 从实机画面生成。相框、屏幕及内置相册示例均来自游戏自身。
- 开源许可不授予第三方的商标、名称、视频、配音或个人肖像权。分发演示视频与游戏源码分开处理，演示中的旁白基于创作者本人授权的音色由 AI 合成。代码仓库没有声音参考文件或语音模型。

## 参观依据

只按公开视频中可见的关系搭建场景。点击游戏中的「对照视频」会在浏览器另开对应的 B 站页面。视频时间可能随原作者更新而变化。

| 参照视频 | 重点比照 |
| --- | --- |
| [经典主楼](https://www.bilibili.com/video/BV1ZM411E7FY/) | 展厅台阶、挑空中庭、二楼玻璃间和滑梯转弯 |
| [五号楼](https://www.bilibili.com/video/BV1qc6iBfEPT/) | 连廊、主楼正面、金属门框、皮卡旁的圆镜、剪辑台、产品部与试衣间 |
| [三号楼](https://www.bilibili.com/video/BV115DDBkEvD/) | 三栋楼的关系、深色门洞、绿色下沉客厅、吧台、餐区和健身区 |
| [主楼探班](https://www.bilibili.com/video/BV18qHL6UEtJ/) | 中庭作品屏、木凳、陈列墙、老手机和相框 |
| [三号楼电竞房](https://www.bilibili.com/video/BV16kEC6MEWL/) | 电脑桌、座椅和顶灯 |
| [影棚参观](https://www.bilibili.com/video/BV1We411z7mo/) | 参考摄影机、灯架与灯阵的类型。游戏把演播间放进主楼，方便完成拍摄任务 |

画面来自不同年份。游戏整合了不同阶段的陈设。为方便玩耍，室内尺度、房间布局、任务路线、门和楼层连接都有设计上的改动。员工和通告均为虚构。请勿据此判断园区现状、人员安排或可通行区域。
