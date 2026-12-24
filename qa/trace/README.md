# 光照、材质和机位缩略图

普通开发使用仓库里的缓存，`npm ci && npm run build` 就能玩。只有在改动场景的门窗、家具、遮挡关系或相机预设之后，才需要重做相应资源。

## 修改几何之后

在仓库根目录安装 Node 依赖。准备能安装 [embreex](https://pypi.org/project/embreex/) 的 Python 环境，推荐使用独立虚拟环境。下面的命令从当前的几何重算整座园区。

```sh
npm ci
python -m pip install -r qa/trace/requirements.txt
npm run bake:mesh
python qa/trace/bake.py bake --cell .18 --rays 216 --bounce 336 --output game/art/light.json
npm run bake:reflections
npm run bake:tour
npm run build
npm test
```

`bake:mesh` 使用 Node 运行相同的场景代码，将在场景内保持固定的三角面、材质与发光参数写到 `bake/mesh.f32`。烘焙阶段使用 CPU，整栋楼重算需要较长时间。反射贴图和目录图需要本机有支持 WebGL 2 的 Chromium 浏览器，必要时设置 `CHROME_PATH`。

1. `ao` 是近处的遮蔽场。采样间隔 0.18 米，每格向球面上发出 216 条射线，记录遮挡距离的加权平均。
2. `light` 以 0.36 米的间隔计算来自天光、太阳、反射面和灯具的漫反射贡献。每格 336 条采样方向。显示时配合 `game/indirect.js` 中的室内补光和分时段色温。
3. 原始结果位于 `bake/`。交付时只需打包好的 `game/art/light.json`。浏览器分块解压后上传到 3D 纹理，沿法线偏移采样，减少墙背漏光。
4. `bake:reflections` 从场景生成室内及车辆反射。`bake:tour` 按 `game/stops.js` 顺序从游戏相机截取预览，拼成一张 WebP 图。

中断后可用相同的参数再次运行。换场景后先重做 `bake:mesh`。需要完全重算时给 Python 命令加 `--fresh`，或在新目录里执行。若要降低调试成本，可先生成低采样的独立文件，检查视觉效果后再重算正式资源。

## 局部修改

保留原有的完整 `bake/` 目录，在新的子目录输出场景和局部场，最后用 `patch.py` 合并。以下以三号楼客厅为例，覆盖的范围略大于实际房间。

```sh
node qa/trace/export.mjs bake/club
python qa/trace/bake.py bake/club --cell .18 --rays 216 --bounce 336 --bounds -33.44 -.8 30.24 -6.8 9.28 46.08
python qa/trace/patch.py bake bake/club --out bake/merged
```

检查输出后用 `bake/merged/complete.json` 替换 `game/art/light.json`，接着运行反射和机位命令。下界必须相对全场原点 `(-46.4, -0.8, -36)` 按较粗的 0.36 米网格对齐，范围也要在全场内。保留足够的外扩距离。大改天窗或打开外墙时，应重算全场。局部合并与从头计算在边界附近可能略有不同。

## 仅调整取景

编辑 `game/stops.js` 时保留现有的编号，分享链接按顺序定位。机位里的 `eye` 表示离楼面的高度，`yaw` 和 `pitch` 使用弧度，`fov` 使用度。`rise` 以画幅高度的一半为单位偏移光轴，可在保留竖线透视时截取高处天窗。完成后执行以下检查。

```sh
npm run bake:tour
npm run build
npm run build:dev
node qa/suite.mjs links tour presets presets:touch
```

`tour` 验证走入和起飞，`presets` 对比取景器与机位预览的相机参数。测试截图保存在 `visuals/`，可以用来比较修改前后的效果。

## 人物模型

`game/art` 已带所需的网格、纹理和缓存。改动头发、服装或人体拓扑后，可以重算角色局部遮蔽和低精度面片。先备好上文的 Python 环境和 Chrome。

```sh
node qa/trace/cast.mjs bake/people
python qa/trace/cast.py bake/people --rays 216
npm run bake:levels
npm run bake:badges
npm run build:dev
npm run test:cast
node qa/suite.mjs crew-levels seated-cast comparison studies
```

如果修改了基础发型或发片透明度，先执行 `node qa/trace/guides.mjs` 用新的头部几何生成外层发丝方向的半径表。这一步需要系统能调用 FFmpeg 和 FFprobe。`cast.mjs` 导出绑定姿态。每个顶点半球采样，结果以每顶点 4 位存入 `contacts.json`。持器材的四位角色还会导出实际握持姿势，单独计算每只手和器材间的相互遮蔽，只记录受影响的顶点。松手时按动作进度淡去，工位和午餐使用空手时的遮蔽。改过挂带、相机、遥控器或指节角度后，需要重新运行上面的人物烘焙命令。距离切换使用同一顶点和骨骼，只改索引范围。镜子、无人机和长焦各自按当前画幅里的角色高度选择面数，近距离用原始面片。工位角色沿用同一批基础骨架，分别调整脸部纹理、体型和工作动作。

### 手脚接触

`npm run test:contacts` 从骨骼变形后的顶点检查角色的手和脚。握持检查会测量指尖到相机快门、遥控器摇杆的距离，并在走路、松手、挥手和跳跃过程中分别检查双手与设备、肩带的三角面相交。坐姿检查会从手部皮肤顶点向裤腿三角面投射竖直射线，排除袖子和手表。短袖角色的前臂需要保留 `wrists.json` 中的接缝配对，改动前臂拓扑时要同时更新这份表。

午餐时通过各细节等级的索引范围收起相机、遥控器和挂带，离开后恢复。运行 `node qa/tray.mjs --all`，可以用全部 18 个角色的 1,440 个坐姿，检查手部和衣袖的三角面与桌沿、餐盘、杯子及餐具的包围盒是否相交。

人物碰撞使用连续斜坡，鞋底由 `game/footing.js` 查询台阶、木平台、门槛和地垫的实际高度。新增落脚面时，可用 `walkingBlock` 同步创建几何，或在相同的局部坐标中调用 `registerSurface`。用 `npm run test:stairs` 测试全员的鞋底和落地期间的脚踝位移。日志里的长度单位是毫米。采样检查只能覆盖设定的路线，改动楼梯尺寸后还要在游戏里试走。

对白没有配音。添加包含新汉字的台词后，可安装 `python -m pip install pypinyin==0.55.0`，在仓库根目录运行 `python qa/trace/articulation.py` 并重建。用首个读音生成口形分组，多音字和语速有误差。测试检查嘴唇闭合、张开、前突、停顿和两帧间跳变，真人相似度无法从这些数字推断。
