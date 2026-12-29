# 给片场添点东西

最有用的反馈是告诉我们在哪儿、看向哪儿、发生了什么。可以用中文或英文。

## 场景不太像

在游戏内按 **T → I**，记下最接近的机位号。在 issue 里附上可公开访问的视频链接、分秒和**游戏画面**。比如「机位 07，01:20，红色圆镜离右墙过远」。没有参照的设计也欢迎讨论，请说明是玩法提案。

避免上传他人视频、人物声像、办公文件、私有地图、未发布内容、账号信息或存档原件。使用自己有权分发的几何、贴图与音频，写明来源和许可。

### 屋檐和相机要分开检查

对同一栋楼，找两个能看到同一檐角的公开时间点。先用周围没有改过的物件固定相机，留几个点判断误差。核实标记在同一个立面后再改模型。比如五号楼正面的玻璃山墙会伸到红色外墙前方，两个边角在远处容易混淆。进楼后再看天窗、过道和楼梯。屋顶的参数及回归用例见 [roof-bays.js](game/roof-bays.js) 和 [roof-bays.test.mjs](qa/roof-bays.test.mjs)。

## 遇到问题

1. 记录浏览器、操作系统、画质档位，以及用键盘还是触控操作。
2. 写下从启动或读档开始的最短重现步骤，说明实际结果与预期。
3. 有条件时切到空白槽复试。重置前先导出自己的存档。无需删除原来的存档。

## 手机浏览器与连廊测试

用 `node qa/touch-clearance.mjs` 检查 34 种窗口、两种模拟浏览器浮层和六种界面（含园区航拍）。用 `node qa/early-walk.mjs walk-check new spot-10 full` 在实际 WebGL 游戏里验证进入机位、横竖屏操控、镜头、相册、对话和三号楼连廊。模拟检查不能代表所有真机浏览器。

园区连廊在 `game/arcade-plan.js` 维护六块顶棚和南北入口组的柱位。顶棚的渲染、相机避让和地图共用跨度。南门过街线、路牌和互动点由 `game/approaches.js` 提供。增加热点要追加到 `spots` 尾部，保留已有编号。

`node --test qa/overhead.test.mjs qa/riverway.test.mjs` 检查柱网尺寸、净空、相机缓动、玻璃与池边、两条过街线和航船路线。先执行 `npm run build:dev`，再用 `node qa/suite.mjs shore-hop shore-hop:touch` 实测从 11 号机位换到江面并返回、两个步行入口和被阻挡时的提示。

构建后执行 `node qa/arrival-choice.mjs load-check spot-10 walk`。用 `cancel` 测取消，`change` 测载入中更换机位，`layout` 测首屏。脚本仅启动临时本地服务，不访问真实用户存档和账号。

执行 `npm run test:previews`，用局部下载模拟检查 40 个机位、其他入口和多种视口。`site/online.mjs` 按写入顺序记录每段的编号和长度，构建时逐段断言位置。浏览器在校验完成的第一个分块里读取预览图，再逐块重建。`npm run test:online` 覆盖中断恢复、重试和完整重建。

## 修改代码

- 先执行 `npm ci` 和 `npm run build:dev`，打开 `qa/play.html`。
- 只需 Node.js 的基础测试用 `npm test`。变更涉及移门、桌椅、楼梯时，检查 `qa/visits/paths.json` 中的失败项，再实走一次。
- 改动相机或触控后，用 `node qa/suite.mjs tour presets presets:touch aperture fitting` 检查。浏览器测试会创建全新的临时上下文。
- 代码沿用两空格、单引号。模型按米建造，Y 轴向上。人物局部造型用毫米，写入网格时统一转换。
- 新建筑构件若影响可通行空间，同步维护 `game/space.js` 使用的碰撞数据。能复用 `Batch` 和已有材质时，避免为每件道具单建绘制调用。
- 大改遮挡结构后，按[灯光说明](qa/trace/README.md)重算。普通交互改动无需重算。
- 提交前执行 `npm run build`，核对 `docs/index.html`。请保留源文件修改，不要只提交构建结果。
