# 开机日 · 影视飓风园区漫游

**[打开游戏](https://jsksjosk199-lang.github.io/mediastorm-campus/)　·　[直达二楼滑梯](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-39)　·　[下载离线版](https://github.com/jsksjosk199-lang/mediastorm-campus/releases/latest/download/open-film-campus.html)　·　[看 75 秒实机演示](https://jsksjosk199-lang.github.io/mediastorm-campus/guide/)　·　[操作手册](docs/manual.md)**

<a href="https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-39">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/guide/cover.webp">
    <img src="docs/pics/ride.webp" width="100%" alt="实机回放：从主楼二楼走上滑梯，滑到中庭。点图进入 39 号机位，按 E 两次就能坐。">
  </picture>
</a>

我一直想知道，从影视飓风中庭那条滑梯滑下去，第一眼会看到什么。于是对着公开视频，把主楼、五号楼、三号楼和中间的水院做成了一个可以走进去的 Three.js 游戏。

进门找阿禾接一张通告，在器材柜前挑镜头，去演播间试灯。拍齐三个镜头，换到剪辑岗，最后跟同事一起在三号楼看成片。也可以什么都不接，逛到天黑。

这是非官方同人作品。参考画面来自不同年份，空间尺寸、相邻关系和未展示的房间按游戏需要推定。所有角色、对话和拍摄任务均为虚构。游戏界面使用简体中文。[查看原型和许可](NOTICE.md)

[**从实机演示走进游戏**](https://jsksjosk199-lang.github.io/mediastorm-campus/guide/)　播放时选一个片段，点「进这个机位」就能继续玩。比如选到「圆镜自拍」就直接到五号楼皮卡旁。指南下方有 40 个可玩视角，时间链接可以打开相应的参观视频。演示片旁白由创作者本人授权音色经 AI 合成。

[English guide and subtitled demo](https://jsksjosk199-lang.github.io/mediastorm-campus/guide/en.html) · [Release files](https://github.com/jsksjosk199-lang/mediastorm-campus/releases/latest)

试试 [37 号机位的对焦练习](https://jsksjosk199-lang.github.io/mediastorm-campus/guide/#focus)。先对焦眼镜，再试试把焦点放到墙上。对照图来自同一机位、相同光圈的两张游戏相册原图。

## 从这几处走进去

| [主楼 · 镜头与机身](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-4) | [五号楼 · 产品部](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-8) |
| --- | --- |
| [![主楼的器材柜和圆窗展墙](docs/pics/shelf.webp)](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-4) | [![天窗、树和打样桌](docs/pics/tree.webp)](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-8) |
| **[三号楼 · 下沉客厅](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-10)** | **[主楼 · 一起看片](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-32)** |
| [![绿色台阶、白沙发与放映墙](docs/pics/lounge.webp)](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-10) | [![中庭的合影](docs/pics/cast.webp)](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-32) |

- **进门**　按 **WASD** 走，拖动看四周，靠近同事或设备按 **E**。打开 **M** 看地图，按 **Z** 为当前通告带路。触屏用左摇杆和右侧滑动，建议横屏。
- **看同一个角度**　按 **T → I** 浏览 40 个机位。其中 32 个附公开参观视频的时间链接。按 **E** 走入镜头，按 **F** 从这个角度开始拍。右上角链条按钮可以复制试玩链接。
- **换岗**　按 **R** 换工作或试穿工作服。数字 **1–6** 分别是实习生、导演、摄影师、灯光师、飞手和剪辑师，**Q** 使用岗位工具。按 **5 → Q → O** 就能从空中环绕三栋楼。
- **找同事**　有 12 位能同行的同事和 13 位可在工位交谈的同事。按 **K** 找人，约对方去拍一张合影或一起吃午饭。还可以到三号楼打台球、接球或坐下玩合焦挑战。
- **拍完带走**　**G** 打开镜头工作台。取景时按 **V** 换光圈，点击画面锁焦，空格拍照。**P** 打开相册，挑三张剪成 9 秒无声短片。浏览器支持时可以下载视频。

[![摄影机与镜头工作台](docs/pics/camera.webp)](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-36)

初次进入会在本机建立场景。需要支持 WebGL 2 的现代浏览器。下载单文件后可离线打开，游戏资源都在 HTML 内。相册和进度保存在浏览器本地，换设备、换网址或清除浏览数据前，请在「设置 → 我的存档」导出。在线版和离线版不自动同步。

## 运行源码

需要 Node.js 20 或更新版本。在仓库根目录执行以下命令。

```sh
npm ci
npm run build
```

直接打开 `dist/影视飓风·开机日.html`。相同内容还会写入 `docs/index.html`，用于静态部署。修改代码后重新构建即可。光照、反射和机位图已包含在仓库里，正常构建不需要 Python 或独立显卡计算工具。

| 想了解的部分 | 从这里开始 |
| --- | --- |
| 园区和楼层 | [场景入口](game/campus.js)、[主楼](game/base.js)、[五号楼](game/crew.js)、[三号楼](game/club.js) |
| 给每件东西建模 | [材质](game/materials.js)、[批量绘制](game/kit.js)、[镜头刻度](game/primes.js)、[衣架和打样桌](game/products.js) |
| 光照、反射和景深 | [间接光](game/indirect.js)、[反射探针](game/radiance.js)、[取景器景深](game/aperture.js)、[计算说明](qa/trace/README.md) |
| 机位和自由行走 | [机位表](game/stops.js)、[碰撞与寻路](game/space.js)、[滑梯轨迹](game/slides.js) |
| 故事和同事 | [角色与地点](game/data.js)、[同行](game/companion.js)、[看片会](game/meeting.js)、[工位](game/office.js) |
| 影片和本地存档 | [剪辑与相册](game/studio.js)、[MP4 封装](game/mp4.js)、[存档卡](game/archives.js) |

### 验证改动

```sh
npm test
npm run test:production
npm run test:extended
```

第一条运行几何数据、桌球物理和全路线检查。后两条需要本机装有 Chrome、Edge 或 Chromium，可用 `CHROME_PATH` 指定程序。浏览器测试自动启动临时环境，截图输出到 `visuals/`。调试场景用 `npm run build:dev`，再打开 `qa/play.html`。

更新机位或英文标题后，运行 `npm run guide` 重新生成[两份指南](site/guide.mjs)。`npm run test:guide` 在断网状态下测试中英文目录和原片链接的目标。可选的 `WITH_VIDEO=1` 会从 GitHub Releases 获取公开视频，另测播放、英文字幕与分段跳转。

想重放演示里的滑梯、圆镜自拍和三号楼放映，可以按[录制说明](qa/walkthrough.md)跑一次固定时间步回放。

欢迎提交 [场景对照和玩法问题](https://github.com/jsksjosk199-lang/mediastorm-campus/issues/new/choose)。一条公开链接、一个时间点、一个游戏机位号，就可以帮忙对齐一个细节。[贡献说明](CONTRIBUTING.md)

## Open Film Campus

An unofficial, single-player Three.js game inspired by public tours of MediaStorm’s film studio. Explore three connected buildings, slide down from the mezzanine, change jobs, invite a crewmate to lunch, or shoot a three-shot film and screen it in the lounge. The characters are fictional and the layout is an approximation.

**[Play in your browser](https://jsksjosk199-lang.github.io/mediastorm-campus/)** or **[start at the slide](https://jsksjosk199-lang.github.io/mediastorm-campus/#spot-39)** and press **E** twice. Move with **WASD**, drag to look, press **R** to change roles, **T** then **I** to browse viewpoints, **F** for the camera, **Space** for the shutter and **P** for your album. The UI is in Simplified Chinese. WebGL 2 is required. You can run the self-contained HTML offline.

[Watch with English captions](https://jsksjosk199-lang.github.io/mediastorm-campus/guide/en.html). Pick one of 19 chapters and click **Play this view** to jump to a corresponding spot. The demo uses gameplay replay, scripted camera movement and AI narration with the creator’s own authorized voice.

Build with `npm ci` followed by `npm run build`. The game source is released under [MIT](LICENSE). See [credits and references](NOTICE.md) for third-party materials, trademarks and the separately distributed narrated demo.
