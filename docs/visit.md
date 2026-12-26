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

## 交接前一起走一遍

- 确定首次打开看到哪一栋、点哪一间。报名、客户来访、展会讲解可以使用不同入口。
- 对照允许公开的实景图与平面图，逐一确认楼名、入口、顺序、可通行区域。内部通道及未公开资料留在模型外。
- 在实际使用的官网、手机、展屏逐处走完。检查碰撞、文字、返回、首次加载以及弱网中断后能否重试。
- 有讲解时，要有具体台词和授权。客户专属声音不放进公开代码。

这是练习用的非官方同人作品。建筑布局参考公开参观视频，有推测和玩法改编。导览用于展示模型和拍摄体验，不能用于现场导航。未受影视飓风委托，也不表示公司对本项目或任何商业服务的认可。
