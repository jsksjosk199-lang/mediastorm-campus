# 光照、材质和机位缩略图

普通开发使用仓库里的缓存，`npm ci && npm run build` 就能玩。只有在改动场景的门窗、家具、遮挡关系或相机预设之后，才需要重做相应资源。

## 用新版算法重算整座园区

方向光照场由 `transfer.py` 与 `transfer.c` 在制作阶段计算。游戏运行时只读取 `game/art/light.json`。主角、同事和移动物体在当前坐标取样，随走动接收不同方向的光。移动物体本身不会改变已计算的反弹光。

以下流程使用 Python 3.12、NumPy、[Intel Embree 4.4.0 CPU SDK](https://github.com/RenderKit/embree/releases/tag/v4.4.0) 和支持 C11 的编译器。这里是 Windows x64 PowerShell 的例子。将官方 `embree-4.4.0.x64.windows.zip` 解到工作区以外，把 `EMBREE_DIR` 指向含有 include、bin、lib 的目录。可使用 [Zig 0.14.1](https://pypi.org/project/ziglang/0.14.1/) 提供的 C 前端。测试时 Python 与库需同时为 64 位。

```powershell
npm.cmd ci
python -m pip install "numpy>=1.24,<3" ziglang==0.14.1
npm.cmd run bake:mesh
$e = $env:EMBREE_DIR
$dest = "bake/sdk"
New-Item -ItemType Directory -Force -Path $dest
Copy-Item "$e/bin/embree4.dll", "$e/bin/tbb12.dll" -Destination $dest
python -m ziglang cc -shared -std=c11 -O3 -I "$e/include" qa/trace/transfer.c "$e/lib/embree4.lib" -o "$dest/transfer.dll"
python qa/trace/transfer.py bake --library "$dest/transfer.dll" --test
python qa/trace/transfer.py bake --library "$dest/transfer.dll" --cell .18 --rays 384 --bounce 768 --depth 3 --workers 4 --output game/art/light.json
npm.cmd run bake:reflections
npm.cmd run bake:tour
npm.cmd run build:dev
node qa/suite.mjs floorlight salon
npm.cmd run build
npm.cmd test
```

Linux 下可以将编译一步换为 `cc -O3 -std=c11 -fPIC -shared qa/trace/transfer.c -lembree4 -lm -o bake/transfer.so`，并将 `--library` 指向生成的文件。动态库和 SDK 留在构建环境中。Windows 是本次验证环境。

- 间距 18 厘米的遮蔽场保存从球面采样的距离分布加权平均值。着色时结合表面反照率估计暗角里能留下多少漫反射。
- 间距 36 厘米的光照场记录天空、太阳反弹、灯具与表面色偏。程序沿每个初始方向最多继续追踪三次漫反射，主太阳直射单独交给实时阴影图。
- `incoming` 存的是光照按方向加权的平均向量。方向从空间采样点朝向光源。离线时先滤波再量化，着色器用法线点积区分向阳和背光面。若改太阳位置，请同步修改 `game/lighting.js`、`transfer.c` 与 `bake.py`。
- 计算分块按固定次序写盘，换线程数可续算。每块数据的输入散列、程序版本和采样参数需要匹配。改几何或内核后请用新目录导出。调试时可指定 `--bounds x0 y0 z0 x1 y1 z1` 缩小空间范围，保持输出文件与正式场分离。
- `--only ao`、`--only light`、`--only pack` 分别执行遮蔽、间接光和压缩步骤。临时原始数据保留在 `bake` 下。
- 缓存按通道、高度、纵深、水平逐层压缩。这样相邻楼面落在同一段压缩字典内。`game/field-bytes.js` 在解码时恢复三维纹理的顺序。`node --test qa/field-bytes.test.mjs` 检查各通道、尺寸和兼容格式。
- 在 3 号楼放映时，`game/ep-house.js` 将画面缩到 12 × 8，按四个区域估计发出的光。银幕外的墙面、人物与桌椅根据距离、表面方向和当前片段接受不同颜色的光。只在放映室的绘制过程中生效，不会写入输出的影片。
- 普通和最高画质白天、黄昏会给可见人物和第一人称玩家生成局部阴影图，最高画质在画面焦点附近另做一次更精细的投影。采样不同深度的可见度来区分鞋底与远端，静止镜头不加随时间变化的噪声。在省电档、雨夜与纯建筑对照中关闭。用 `node qa/cast-shadow.mjs` 检查恢复精度、图层切换与第一人称。
- 支持浮点帧缓冲的桌面设备复用线性场景颜色，最后一步做显示转换。普通和省电档跳过辉光、空气和接触阴影后期。触屏小设备以及部分显卡继续使用直接显示。`node qa/crew-levels.mjs` 轮换三档画质并在同一帧检查画面。
- 最高画质的五处地面还使用实时平面反射，按反射像与地面的距离调节模糊半径。普通画质复用静态环境贴图。镜头进入厂房时，最高画质也会沿主相机视线在太阳阴影图上积分空气散射。

可参照 [Ramamoorthi 与 Hanrahan 的环境辐照度表示](https://graphics.stanford.edu/papers/envmap/)、[Filament 的多次反射遮蔽说明](https://google.github.io/filament/main/materials.html)、[Wronski 关于体积雾的讲义](https://www.advances.realtimerendering.com/s2014/wronski/bwronski_volumetric_fog_siggraph2014.pdf)。本项目按浏览器内存和采样预算采用简化模型。

## 江岸外景照明

潮生里共用一份几何尺寸表。编辑 `game/quay-plan.js` 及其依赖后，运行以下步骤重算静态漫反射。采用上文的 Embree 4 环境。Python 还需安装 Pillow，以 WebP 编码数值场。

```powershell
node qa/trace/quay.mjs bake/pier
python -m ziglang cc -shared -std=c11 -O3 -I "$e/include" qa/trace/quay-light.c "$e/lib/embree4.lib" -o "$dest/pier.dll"
python -B qa/trace/quay-pack.py bake/pier --library "$dest/pier.dll" --samples 12 --rays 48 --bounces 1 --workers 4
Copy-Item -LiteralPath bake/pier/quaylight.json -Destination game/art/quaylight.json
```

`quay-light.c` 引入公共内核，只编译一个源文件。Linux 可参照上文换成 cc 和 so。输出的布局标记与几何不一致时，游戏会回到疏采样光场。导出器检查区块重叠、像素边界和无效顶点。游戏按每张表的实际大小采样，保留两像素扩边，只做双线性过滤。动态物体和灯带动画不写进静态反弹。算法参考 [表面分区](https://dev.epicgames.com/documentation/unreal-engine/understanding-lightmapping-in-unreal-engine) 和 [矩形光源采样](https://pbr-book.org/3ed-2018/Light_Transport_I_Surface_Reflection/Sampling_Light_Sources)。

纹理可用 `node qa/trace/masonry.mjs <文件夹>` 从 NOTICE 中列出的四种 CC0 材料重新打包。每种都使用 1K 的 diff、nor_gl、arm 和 disp 四个 JPG。已内置结果，游玩时不会发出下载请求。

## 旧版标量光照

在仓库根目录安装 Node 依赖。准备能安装 [embreex](https://pypi.org/project/embreex/) 的 Python 环境，推荐使用独立虚拟环境。下面的纯 Python 流程可在没有独立 Embree SDK 的机器生成兼容的两组体积纹理。游戏会自动关闭方向采样。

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

### 标量场的局部修改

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

如果修改了基础发型或发片透明度，先执行 `node qa/trace/guides.mjs` 用新的头部几何生成外层发丝方向的半径表。这一步需要系统能调用 FFmpeg 和 FFprobe。接着执行 `node qa/trace/hairline.mjs bake/hairline`，将 `bake/hairline/hairline.json` 复制到 `game/art` 下。它会在帽子、发梢都完成变形后逐角度找出头发与脸的交界。请保留上一个版本的轮廓文件，构建导出器时会导入它。

`game/silk.js` 将半透明细发分成 32 组，按头部在当前相机里占的像素逐渐显示。头发随头骨转动，长发还按发梢骨骼的姿态弯曲。`node qa/groom.mjs` 检查分组、索引、复制及动态跟随，`node qa/eye-line.mjs` 检查转头前后的瞳孔位置和明暗反应。两者都使用虚构的成年人物。不同光线下的发际线、睫毛和衣物穿插还需要在实机中看。

`cast.mjs` 导出绑定姿态。每个顶点半球采样，结果以每顶点 4 位存入 `contacts.json`。持器材的四位角色还会导出实际握持姿势，单独计算每只手和器材间的相互遮蔽，只记录受影响的顶点。松手时按动作进度淡去，工位和午餐使用空手时的遮蔽。改过挂带、相机、遥控器或指节角度后，需要重新运行上面的人物烘焙命令。距离切换使用同一顶点和骨骼，只改索引范围。镜子、无人机和长焦各自按当前画幅里的角色高度选择面数，近距离用原始面片。工位角色沿用同一批基础骨架，分别调整脸部纹理、体型和工作动作。

### 手脚接触

`npm run test:contacts` 从骨骼变形后的顶点检查角色的手和脚。握持检查会测量指尖到相机快门、遥控器摇杆的距离，并在走路、松手、挥手和跳跃过程中分别检查双手与设备、肩带的三角面相交。坐姿检查会从手部皮肤顶点向裤腿三角面投射竖直射线，排除袖子和手表。短袖角色的前臂需要保留 `wrists.json` 中的接缝配对，改动前臂拓扑时要同时更新这份表。

午餐时通过各细节等级的索引范围收起相机、遥控器和挂带，离开后恢复。运行 `node qa/tray.mjs --all`，可以用全部 18 个角色的 1,440 个坐姿，检查手部和衣袖的三角面与桌沿、餐盘、杯子及餐具的包围盒是否相交。

人物碰撞使用连续斜坡，鞋底由 `game/footing.js` 查询台阶、木平台、门槛和地垫的实际高度。新增落脚面时，可用 `walkingBlock` 同步创建几何，或在相同的局部坐标中调用 `registerSurface`。用 `npm run test:stairs` 测试全员的鞋底和落地期间的脚踝位移。日志里的长度单位是毫米。采样检查只能覆盖设定的路线，改动楼梯尺寸后还要在游戏里试走。

对白没有配音。添加包含新汉字的台词后，可安装 `python -m pip install pypinyin==0.55.0`，在仓库根目录运行 `python qa/trace/articulation.py` 并重建。用首个读音生成口形分组，多音字和语速有误差。测试检查嘴唇闭合、张开、前突、停顿和两帧间跳变，真人相似度无法从这些数字推断。
