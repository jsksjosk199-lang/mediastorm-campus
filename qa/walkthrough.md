# 重放实机演示

仓库里的录制脚本从游戏空档开始，按固定时间步推进 75 秒。人物、自动门、取景器、照片和放映屏全部使用游戏中的实现。介绍环境的镜头使用单独设置的相机轨迹。脚本使用临时浏览器，无法读到你的游玩存档。

在仓库根目录执行以下命令。需要本机安装 Chrome、Edge 或 Chromium。可用 `CHROME_PATH` 指定可执行文件。

```sh
npm ci
npm run build:dev
node qa/capture.mjs
```

第一次运行建议先看 `visuals/proof/`。默认只保存每个镜头开头、中间和结束附近的帧，另保留最后一帧。`replay.json` 记录经过的模式、照片、剪辑顺序和滑梯次数。

## 完整录制

```sh
node qa/capture.mjs --master
ffmpeg -framerate 60 -i visuals/master/%05d.jpg -f s16le -ar 48000 -ac 2 -i visuals/master/foley.s16le -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1" -c:v libx264 -crf 17 -g 120 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart visuals/demo.mp4
```

完整录制默认使用 1920 × 1080 的视口、1 倍设备缩放，生成 4,500 张 JPEG（60 帧每秒）以及游戏内音效，建议留出 5 GB 或更多空闲空间。录制时脚本会检查每个文件的 JPEG 头和像素尺寸。重用旧目录时还会验证已有帧。上面的第二条命令需要带有 H.264 编码器的 FFmpeg。输出是完整的实机回放，不含作者个人音色、语音模型、字幕和后期配乐。发布页另有经过配音、混音、字幕处理的版本。

首版 v1.0.0 的浏览器画布为 1920 × 1080，浏览器将页面保存成了 1536 × 864 的帧，最终编码输出为 1080p60。建议使用当前脚本进行新录制。调试录制失败时可先限制 END=10，打开前 11 张图片检查输出，再在新目录跑完整录制。

## 自定义镜头

- 在 [direction.mjs](direction.mjs) 中，`shots` 以帧为单位，每个区间包含起点，不含终点。环境轨迹包含相机坐标、朝向、俯仰与垂直视角。`tick` 负责操作输入和重放时序。
- 设定 `TAKE` 环境变量可使用不同的输出目录。仅在相同代码、画质和录制参数下用 `RESUME=1` 重跑未完成的录制。脚本从头推进游戏逻辑，跳过已有的帧文件。
- `PICKS` 可指定用逗号隔开的帧号，适用于快速检验。`STRIDE=3` 可以只捕获每三帧中的一帧，合成时使用 20 fps。
- 视口与图形设备会影响字体、抗锯齿、反射和导出编码器。录制速度取决于机器，视频时间由固定步长控制。实际游玩帧率需要单独测试。

## 选用配乐

[配乐脚本](music.py) 只用到合成波形和噪声。要单独导出伴奏，在独立 Python 环境安装 `numpy scipy soundfile` 后运行 `python qa/music.py visuals/score.wav`。如需解说，请自行录制有权使用的旁白。
