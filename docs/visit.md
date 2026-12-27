# 把园区放进网页

[从三栋楼上空开始](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit)　·　[主楼器材区](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-6-4)　·　[3 号楼客厅](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-3-10)　·　[5 号楼前厅](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-5-7)

站在主楼门口，怎么找到对面的展厅？打开链接，试着把相机转到红色连廊上方。

1. 用手指或鼠标拖动视角。点主楼、3 号楼或 5 号楼的楼名，屋顶标记会亮起来。
2. 在下方挑一个位置。选择「走进去」，你到达的是所选位置，可以继续走动和交互。
3. 点左上角的黄色地图回到上空。刚才的楼、地点和角度会保留。浏览器地址会记住楼和地点。复制地址给另一个人，他打开时能选到同一站。

**先看天色**　点顶部的太阳，或按 **N**，镜头会停在原地。再点一次，看看路灯和连廊。选「走进去」沿用刚才的光线。直接关闭导览会恢复原来的时间。分享房间地址时，天色由对方自己选。

| 晴日 10:24 | 夜景 20:16 |
|---|---|
| ![晴日，屋顶与停车场之间是成排的树冠](pics/visit.webp) | ![入夜后，橙色连廊下和沿街窗户的灯光](pics/visit-night.webp) |

**键盘操作**　方向键转动视角，空格停转或继续，按 6、3、5 选楼，回车进入。自由行走时按 F4 打开园区视图。角色、相册和进度都留在玩家自己的浏览器里。

## 给同事发一个取景位置

[先看一眼连桥上的两个镜头](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255)。第一格是游戏内的 17 mm 广角，第二格是 35 mm。先选 A 再选 B，身后不用站第二位摄影师。

1. 从「空间漫游」走到要拍的位置，点「试镜头」。拖动画面决定朝向，选 A、B 两个焦段，点上方画幅和机高调整构图。
2. 用「存对照」带走一张两格图。要让同伴继续调整，点「复制机位」，把得到的链接发给对方。链接可以在不同尺寸的浏览器里重开。预览框直接按选定的比例绘制。
3. 画面是场地预演。遇到狭窄区域，先退出取景，换个地方再试。实地净空、设备和镜头选择仍要现场核对。

## 选几个入口试一试

| 楼 | 可以去哪里 | 到了以后 |
|---|---|---|
| 经典主楼 | [门口](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-6-1) · [中庭](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-6-3) · [器材区](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-6-4) · [滑梯](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-6-39) | 看木台阶和中庭，去器材区挑镜头，或坐滑梯回到一楼。 |
| 3 号楼 | [入口](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-3-9) · [客厅](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-3-10) · [餐区](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-3-22) · [长廊](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-3-28) | 经过下沉客厅，沿窗看看餐区和休息长廊。 |
| 5 号楼 | [入口](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-5-6) · [前厅](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-5-7) · [剪辑室](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-5-15) · [产品部](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit-5-8) | 绕展车一圈，看看双屏工位或上楼找到树下的办公区。 |

## 接入一个网页

保留普通链接，方便访客在浏览器直接打开。页面内也可以用这段 HTML 嵌入互动导览。换掉地址末尾的地点编号，就可以在不同产品页面预选不同楼层。

```html
<section lang="zh-CN">
  <iframe
    title="开机日 · 影视飓风非官方同人园区导览"
    src="https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit"
    loading="lazy"
    referrerpolicy="no-referrer"
    allow="fullscreen"
    style="display:block;width:100%;height:clamp(380px,72svh,820px);border:0"
  ></iframe>
  <a href="https://jsksjosk199-lang.github.io/mediastorm-campus/play/#visit"
     target="_blank" rel="noopener noreferrer">单独打开导览</a>
</section>
```

浏览器需要支持 WebGL 2，首次打开会下载游戏资源。嵌入前检查网站的框架来源设置和访客浏览器的存储权限。加载有困难时可换用单独链接。

## 站在同一个机位看昼夜

[打开昼夜对照](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#day-night)，也可以先拖到想要的角度，再点导览顶部的相机或按 **K**。系统会在原地拍出晴日和夜景。拍摄时用同一个视角，图里保留了街道、屋顶和远景。两张都是游戏画面。

- 选顶栏切换[主楼门头](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#day-night-6)、[3 号楼上空](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#day-night-3)和[5 号楼玻璃山墙](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#day-night-5)。点「全景」回到自己刚才拖动的角度。
- 拖动或点一下画面，看到同一片屋顶开灯前后的样子。用键盘时，左右方向键微调，Home 和 End 到两端。
- 点「复制机位」，手机上是链接图标。比如[5 号楼竖图，晴日占三分之一](https://jsksjosk199-lang.github.io/mediastorm-campus/play/#day-night-5-v33)。只复制公开的游戏网址、机位、画幅和分割比例，接收方在自己的浏览器重拍。全景还会带上航拍角度。浏览器拒绝写入剪贴板时可选中文字手动复制。
- 点比例按钮换成 16∶9 横图或 4∶5 竖图。两种尺寸都从三维场景重新取景，再点「存为图片」导出一张 JPEG。分界线停在左端时保存夜景，右端时保存白天。滑块和楼名只在操作时显示。
- 点击「返回导览」或按 Esc 回到刚才的楼、房间和角度。原先选择的天色会保留。导出不占用游戏相册的位置，图片不会上传。

这个样例按公开影像中的建筑关系制作。夜景亮度、街道和远处建筑经过创作处理，不能代替现场勘测或照明验收。

## 交接前一起走一遍

- 确定首次打开看到哪一栋、点哪一间。报名、客户来访、展会讲解可以使用不同入口。
- 对照允许公开的实景图与平面图，逐一确认楼名、入口、顺序、可通行区域。内部通道及未公开资料留在模型外。
- 在实际使用的官网、手机、展屏逐处走完。检查碰撞、文字、返回、首次加载以及弱网中断后能否重试。
- 有讲解时，要有具体台词和授权。客户专属声音不放进公开代码。

这是练习用的非官方同人作品。建筑布局参考公开参观视频，有推测和玩法改编。导览用于展示模型和拍摄体验，不能用于现场导航。未受影视飓风委托，也不表示公司对本项目或任何商业服务的认可。
