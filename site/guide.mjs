// Build two light, crawlable guide pages independently of the WebGL runtime.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { stops, archive } from '../game/stops.js'
import { icon } from '../game/icons.js'
import { translations, captions } from './translations.mjs'
const origin = 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
const repo = 'https://github.com/jsksjosk199-lang/mediastorm-campus'
const film = repo + '/releases/latest/download/open-film-campus-demo.mp4'
const target = new URL('../docs/guide/', import.meta.url)
const num = (n) => String(n).padStart(2, '0')
const sec = (n) => num(Math.floor(n / 60)) + ':' + num(n % 60)
const safe = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
assert.equal(stops.length, translations.length)
assert.equal(stops.length, 40)
assert.equal(captions.length, 39)
fs.mkdirSync(target, { recursive: true })
fs.copyFileSync(new URL('../game/art/tour.webp', import.meta.url), new URL('tour.webp', target))
const walks = [
  ['三栋楼的一天', 'Across three buildings'],
  ['沿着玻璃连桥', 'Across the glass bridge'],
  ['主楼里的旧物', 'Objects in the main hall'],
  ['五号楼的天光', 'Skylights in No. 5'],
  ['三号楼的饭点', 'Lunch at No. 3'],
  ['收工之后', 'After the shoot'],
  ['从人像到航拍', 'From faces to rooftops'],
]
const keys = [
  ['WASD', '行走，Shift 加速', 'Move, hold Shift to run'],
  ['拖动', '看四周，L 锁鼠标', 'Look around, L to lock'],
  ['空格', '跳跃或按下快门', 'Jump or take a photo'],
  ['E', '与人或设备互动', 'Talk or interact'],
  ['V', '切换视角或光圈', 'Change view or aperture'],
  ['R', '换身份或试衣服', 'Roles or outfits'],
  ['Q', '用岗位工具', 'Use your role’s tool'],
  ['I', '拍一期', 'Shoot a film'],
  ['J', '开车出外景', 'Drive to the waterfront'],
  ['K / Y', '找同事或合影', 'Find crew or pose together'],
  ['M / Z', '地图或任务带路', 'Map or auto-walk'],
  ['B', '查看通告单', 'Open the shoot brief'],
  ['G / F', '镜头工作台或取景', 'Lenses or viewfinder'],
  ['P', '看照片与短片', 'Album and films'],
  ['U', '打开勘景本', 'Open the photo walks'],
  ['5 → Q', '驾驶无人机', 'Fly a drone'],
  ['N / H', '换天色或隐藏界面', 'Time of day or hide UI'],
  ['Esc', '返回或跳过乘坐', 'Back or skip the ride'],
]
// The 75 s edit uses cuts from qa/direction.mjs. Each segment links to its closest playable stop.
const chapters = [
  [0, 39, '坐滑梯', 'Slide'],
  [497, 3, '中庭', 'Atrium'],
  [815, 11, '俯瞰园区', 'From above'],
  [984, 1, '主楼入口', 'Main doors'],
  [1107, 2, '木楼梯', 'Wooden stairs'],
  [1386, 4, '器材区', 'Gear room'],
  [1544, 37, '找阿禾', 'Meet A-He'],
  [1784, 36, '挑镜头', 'Lenses'],
  [1921, 1, '拍门头', 'First shot'],
  [2048, 14, '布灯', 'Lighting'],
  [2217, 9, '三号楼', 'Building 3'],
  [2296, 10, '下沉客厅', 'Lounge'],
  [2568, 6, '五号楼', 'Building 5'],
  [2668, 8, '产品部', 'Design studio'],
  [2752, 13, '圆镜自拍', 'Selfie'],
  [3039, 15, '剪辑室', 'Edit suite'],
  [3262, 10, '放映', 'Screening'],
  [3459, 11, '飞手', 'Drone'],
  [3864, 5, '水院', 'Courtyard'],
]
for (const en of [false, true]) {
  const tr = (zh, us) => (en ? us : zh)
  const lang = tr('zh-CN', 'en')
  const page = tr('index.html', 'en.html')
  const title = tr(
    '开机日 · 影视飓风 3D 园区游戏 | 试玩指南与实机演示',
    'Open Film Campus | Playable tour and walkthrough',
  )
  const description = tr(
    '从主楼二楼坐滑梯，在器材区试镜头，换个身份去 3 号楼看自己拍的片。40 个机位随选随玩，另有 75 秒实机演示。非官方开源同人作品。',
    'Ride two slides, try six crew roles and cut a short film in a browser. Pick a camera view or play the 75-second demo. An unofficial fan game inspired by MediaStorm.',
  )
  const home = origin + 'guide/'
  const canonical = home + (en ? 'en.html' : '')
  const labels = en
    ? ['All', 'Main', 'No. 5', 'No. 3', 'Campus']
    : ['全部', '主楼', '5 号楼', '3 号楼', '园区']
  const groups = [
    ['6号楼', '六号楼', 'main building'],
    ['五号楼', '5号楼', 'building 5'],
    ['三号楼', '3号楼', 'building 3'],
    ['园区', 'campus', 'aerial'],
  ]
  const rows = Math.ceil(stops.length / 5)
  const cards = stops
    .map((card, i) => {
      const b = card.sky || i === 4 ? 4 : card.pl < 6 ? 1 : card.pl <= 8 ? 2 : 3
      const face = tr(card.name, translations[i][0])
      const tip = tr(card.tip, translations[i][1])
      const position = (i % 5) * 25 + '% ' + (Math.floor(i / 5) / (rows - 1)) * 100 + '%'
      const find = [
        labels[b],
        ...groups[b - 1],
        card.name,
        card.tip,
        translations[i][0],
        translations[i][1],
        num(i + 1),
      ].join(' ')
      const ref = archive[card.source]
      const cite = ref
        ? `<a class="ref" target="_blank" rel="noreferrer" aria-label="${safe(tr('参照视频', 'Reference') + ' ' + num(i + 1) + ' ' + sec(card.time))}" href="https://www.bilibili.com/video/${ref.id}/?t=${card.time}">${sec(card.time)} ↗</a>`
        : `<em>${tr('游戏机位', 'In-game')}</em>`
      return `<article data-group="${b}" data-find="${safe(find)}">
   <a href="../#spot-${i + 1}" class="station" title="${safe(tip)}">
    <div style="background-position:${position}"><span>${num(i + 1)}</span><i aria-hidden="true">↗</i></div>
    <strong>${safe(face)}</strong>
   </a><small>${labels[b]}${cite}</small>
  </article>`
    })
    .join('\n')
  const help = keys
    .map(
      ([key, cn, us]) =>
        `<div><kbd>${en ? { 拖动: 'Drag', 空格: 'Space' }[key] || key : key}</kbd>${tr(cn, us)}</div>`,
    )
    .join('\n')
  const list = chapters
    .map(
      ([frame, spot, cn, us]) =>
        `<option value="${frame}" data-stop="${spot}">${sec(Math.floor(frame / 60))}　${tr(cn, us)}</option>`,
    )
    .join('\n')
  const doc = `<!doctype html>
<html lang="${lang}">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${title}</title>
 <meta name="description" content="${description}">
 <meta name="theme-color" content="#11181e">
 <link rel="canonical" href="${canonical}">
 <link rel="alternate" hreflang="zh-CN" href="${home}">
 <link rel="alternate" hreflang="en" href="${home}en.html">
 <link rel="icon" type="image/svg+xml" href="mark.svg">
 <meta property="og:title" content="${title}">
 <meta property="og:description" content="${description}">
 <meta property="og:type" content="website">
 <meta property="og:url" content="${canonical}">
 <meta property="og:image" content="${origin}share.jpg">
 <meta property="og:image:width" content="1200">
 <meta property="og:image:height" content="630">
 <meta property="og:image:alt" content="${tr('滑梯、红色展车与二层连桥', 'Steel slide, red car and bridge in the atrium')}">
 <meta name="twitter:card" content="summary_large_image">
 <link rel="stylesheet" href="guide.css">
 <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: '影视飓风 · 开机日', alternateName: 'Open Film Campus', image: origin + 'share.jpg', inLanguage: 'zh-CN', gamePlatform: 'Web browser', applicationCategory: 'GameApplication', playMode: 'https://schema.org/SinglePlayer', isAccessibleForFree: true, url: origin, description, softwareRequirements: 'WebGL 2', license: repo + '/blob/main/LICENSE', genre: tr('探索与摄影', 'Exploration and photography') })}</script>
 <script src="player.js" defer></script>
</head>
<body id="top">
<header>
 <b>${icon('logo', 34)}OPEN FILM CAMPUS</b>
 <nav aria-label="${tr('指南', 'Guide')}"><a href="#how">${tr('操作', 'Controls')}</a><a href="#views">${tr('机位目录', 'Views')}</a><a class="lang" lang="${tr('en', 'zh-CN')}" hreflang="${tr('en', 'zh-CN')}" href="${tr('en.html', 'index.html')}">${tr('English', '中文')}</a><a class="github" target="_blank" rel="noopener" href="${repo}">GitHub ↗</a></nav>
</header>
<main>
 <section class="hero">
  <button class="watch" id="show" aria-label="${tr('播放 75 秒中文实机演示', 'Play the demo with English subtitles')}" aria-haspopup="dialog">
   <img alt="${tr('主楼中庭的滑梯和红色展车', 'The atrium slide and red sports car')}" width="1440" height="810" src="cover.webp">
   <span class="play">${icon('play')}</span><span class="caption">${tr('1.2 实机演示', 'Gameplay 1.2')}<time>01:15</time></span>
  </button>
  <div class="intro">
   <div class="studio">${tr('影视飓风　/　非官方 3D 园区漫游', 'MEDIASTORM　/　FAN GAME')}</div>
   <h1>${tr('开机日', 'Open Film Campus')}</h1>
   <p>${tr('推近镜头，抓拍剪辑师回头的那一眼。<br>摇回双屏，看看他把片子停在了哪一帧。', 'Catch the moment the editor looks up. Pan back to the timeline. Which frame did he pause on?')}</p>
   <div class="action"><a href="../#desk">${icon('camera')}${tr('去抓拍', 'Take a shot')}</a><a href="../">${icon('walk')}${tr('进入园区', 'Explore')}</a></div>
   <small>${tr('浏览器本地运行　·　演示旁白使用创作者本人授权音色，由 AI 合成', 'Chinese game UI. English subtitles in the demo. AI narration uses the creator’s own authorized voice.')}</small>
  </div>
 </section>
 <details id="studio">
  <summary>${icon('role')}${tr('合伙人经营','Run the studio')}<span>${tr('两位主理人，四期节目','Two partners and four projects')}</span></summary>
  <p>${tr('按 7 操作 Tim，和导演定选题，亲自试滑计时。按 8 换李四维，谈交期、范围和尾款。手机点左下工牌。两个人共用镜头清单和账本，Q 打开工作台。试着签一次横竖双版，再回现场拍竖图。','Use 7 for Tim and 8 for Li Siwei. On mobile, tap your badge. Set the brief, negotiate delivery, then return to shoot a vertical still. Q opens the desk. The two partners share one ledger. All contracts and scores are fictional.')}</p>
  <div class="otherPaths">
    <a href="../#company"><i>01</i>${tr('选人开工','Choose a role')}<b>↗</b></a>
    <a href="../#tim-office"><i>7</i>Tim · ${tr('内容','Creative')}<b>↗</b></a>
    <a href="../#siwei-office"><i>8</i>${tr('李四维 · 商务','Li · Business')}<b>↗</b></a>
    <a href="../#duo"><i>9</i>${tr('交换相机','Swap cameras')}<b>↗</b></a>
  </div>
 </details>
 <details id="lounge">
  <summary>${icon('camera')}${tr('白沙发的右边', 'Beyond the white sofa')}<span>${tr('在 3 号楼转身选景', 'Look around Building 3')}</span></summary>
  <p>${tr('站在白沙发前，点右转箭头，看看吧台能不能入镜。点「选景单」把两面存进一张图。想再往前挪两步，点「从这里走进去」。<br>拍访谈时，先选场景，再点「切一遍」。看阿禾抬手，切到林渡，视线能接上吗？横竖版各有三台相机。复制的机位和图里的二维码会打开公开网页。', 'Start by the sofa. Turn right to see the bar. Choose 选景单 to save a pair of views, or 从这里走进去 to walk in.<br>For the interview test, choose a set and tap 切一遍. Cut from the speaker to the listener. Do the eyelines match? Try both horizontal and vertical framing. Shared links and QR codes open public pages.')}</p>
  <div class="otherPaths">
   <a href="../turn/"><i>360°</i>${tr('看白沙发', 'Face the sofa')}<b>↗</b></a>
   <a href="../turn/#look-0_1580"><i>90°</i>${tr('转向吧台', 'Face the bar')}<b>↗</b></a>
   <a href="../interview/#sofa-wide-1"><i>A</i>${tr('沙发访谈', 'Sofa interview')}<b>↗</b></a>
   <a href="../interview/#bar-wide-1"><i>B</i>${tr('吧台访谈', 'Bar interview')}<b>↗</b></a>
  </div>
 </details>
 <details id="finder">
  <summary>${icon('camera')}${tr('先试镜头', 'Try a lens')}<span>${tr('一处机位，两支镜头', 'Two lenses, one position')}</span></summary>
  <p>${tr('点「连桥取景」看 17 mm 和 35 mm 的区别。点 A、B 或按 1、2 切换。点「机高」或按 R 抬高相机，点画幅或按 X 换横幅、竖幅和 2:1。<br>点「存对照」会保存一张双镜头对照图。用「复制机位」分享当前的公开试玩链接。场景和机位参考公开视频估测。', 'Open the bridge view and tap A or B to switch between 17 and 35 mm. R changes camera height. X cycles landscape, portrait and 2:1.<br>Choose 存对照 to download a comparison sheet, or 复制机位 for an online link to both views. Camera and building dimensions are estimates in the game.')}</p>
  <div class="otherPaths">
   <a href="../#space-slide-f00_-20627_4500_-4841_62732_-4814--ca17_35h255"><i>A/B</i>${tr('连桥取景', 'Bridge view')}<b>↗</b></a>
   <a href="../#space"><i>G</i>${tr('漫游选点', 'Walk freely')}<b>↗</b></a>
  </div>
 </details>
 <details id="dayNight">
  <summary>${icon('sun')}${tr('用同一机位拍昼夜', 'Day and night from one spot')}<span>${tr('三栋楼和树下的座位', 'Three buildings and a seat under the tree')}</span></summary>
  <p>${tr('在园区上空转动视角，按 K。拖动分界线看灯光变化。可以导出横图和竖图，或复制这个机位的链接。接收方用自己的浏览器重新拍摄。<br>到 5 号楼二楼点「树下坐坐」，拉出方凳。按 V 换镜头，用 F 留张照片，按 E 起身，按 G 去找然然。', 'In the aerial tour, rotate the view and press K. Drag the divider, save a landscape or portrait image, or copy a link that re-creates the view on another device.<br>On the second floor of Building 5 choose 树下坐坐 to pull up a stool. Use V to switch shots, F to take a photo, E to stand up and G to talk to Ran.')}</p>
  <div class="otherPaths">
   <a href="../#day-night"><i>K</i>${tr('自选全景', 'Panorama')}<b>↗</b></a>
   <a href="../#day-night-6"><i>06</i>${tr('主楼入口', 'Main doors')}<b>↗</b></a>
   <a href="../#day-night-3"><i>03</i>${tr('空中看连廊', 'Skybridge')}<b>↗</b></a>
   <a href="../#day-night-5"><i>05</i>${tr('玻璃山墙', 'Glass gable')}<b>↗</b></a>
   <a href="../#spot-8"><i>08</i>${tr('树下坐坐', 'Take a seat')}<b>↗</b></a>
  </div>
 </details>
 <details id="handover">
  <summary>${icon('camera')}${tr('一张卡换个工种', 'Pass the card')}<span>${tr('037 号柜、旧手机和皮卡', 'Locker 037, phones and pickup')}</span></summary>
  <p>${tr('<b>交卡</b>　摄影师选机位，按空格拍照。拖动滑块或按 E 退卡、贴签、装盒，扫码后还到 037 号柜。到 5 号楼做剪辑师，找回那张照片。按 F 存相册。<br><b>指一指</b>　按 G 请老高帮忙。点上方机身或按 1 至 7，老高会指向那台。再点一次看特写。复制机位会保留手机编号和视图。<br><b>绕车</b>　按 V 换车头、车侧或车尾。点「走进去」，从眼前的地方出发。<br><b>听讲解</b>　手机墙和皮卡旁按 L 听老高的 AI 讲解。点「换录音」给这一件配音，点「试听」开始。刷新后清空。', '<b>Hand over a shot</b>　Pick a view, press Space and remember the shot. Drag the slider or press E to eject, label and box the card. Scan it and return it to locker 037. In Building 5, find your own take as the editor. Press F to save it.<br><b>The phone shelf</b>　Press G for Gao. Tap a handset or press 1 to 7 to have him point it out. Tap it again for a close-up.<br><b>The pickup</b>　Press V to move around the truck. Choose 走进去 to start walking from that angle.<br><b>Audio guide</b>　Press L for Gao’s AI narration in Mandarin. Choose 换录音 to attach your own clip to the selected item. Press 试听 to listen. Reloading clears your recordings.')}</p>
  <div class="otherPaths">
   <a href="../#relay"><i>037</i>${tr('摄影师交卡', 'Pass the card')}<b>↗</b></a>
   <a href="../#spot-29"><i>29</i>${tr('旧手机陈列架', 'Phone shelf')}<b>↗</b></a>
   <a href="../#point-3"><i>3</i>${tr('老高指第三台', 'Gao points to 3')}<b>↗</b></a>
   <a href="../#phone-3"><i>3</i>${tr('第三台特写', 'Phone 3 up close')}<b>↗</b></a>
   <a href="../#spot-7"><i>07</i>${tr('车头', 'Front')}<b>↗</b></a>
   <a href="../#pickup-side"><i>V</i>${tr('车侧', 'Side')}<b>↗</b></a>
   <a href="../#pickup-rear"><i>V</i>${tr('车尾', 'Rear')}<b>↗</b></a>
  </div>
 </details>
 <details id="workmates">
  <summary>${icon('camera')}${tr('给同事拍照', 'Crew portraits')}<span>${tr('5 号楼抓拍和布光台', 'Candids and studio portraits')}</span></summary>
  <p>${tr('<b>剪辑室</b>　点「齐远」或按 D。等他发现你，按快门或空格。选「存相册并上屏」，照片就会出现在右屏。按 A 看双屏，W 看全景。手机可双指变焦。<br><b>拍倒影</b>　按 G 看眼镜。左右划动，或按 W 居中。L 开关顶灯，看到 3 / 3 按快门。<br><b>布光台</b>　从 25 位同事中挑一位，拖动主灯，试试眼镜反光随灯位移动。按 E 拍照。灯位链接只记录人物编号和拍摄设置。', '<b>The edit bay</b>　Choose 齐远 or press D. Press Space when the editor looks up. The gold save button puts the shot on his right monitor. A returns to the screens and W shows the room. Pinch to zoom.<br><b>Reflections</b>　Press G for a close-up of his glasses. Slide sideways or press W to center the shot. L switches the light. Shoot at 3 / 3.<br><b>The portrait set</b>　Pick a crew member, drag the key light and press E. A shared setup only carries the character ID and lighting and pose settings.')}</p>
  <div class="otherPaths">
   <a href="../#desk"><i>F3</i>${tr('剪辑室抓拍', 'Catch his eye')}<b>↗</b></a>
   <a href="../#glint"><i>G</i>${tr('拍镜片倒影', 'Lens reflections')}<b>↗</b></a>
   <a href="../#pass"><i>F2</i>${tr('同事布光台', 'Portrait set')}<b>↗</b></a>
   <a href="../#pass-0o160q0g01"><i>25</i>${tr('给齐远布光', 'Light the editor')}<b>↗</b></a>
  </div>
 </details>
 <details id="episode">
  <summary>${icon('clap')}${tr('新片场 · 拍一期', 'Film studio · 1.3')}<span>${tr('把摩天轮装进镜头里', 'A lens becomes a Ferris wheel')}</span></summary>
  <p>${tr('<b>先试剪</b>　A 硬切或 B 叠化，按 E 定稿。到 3 号楼点「坐中间」，Z 看左边摄影，X 看右边剪辑，先听你选的那个人点评。按 R 重剪，D 导出或复制链接。<br><b>逐帧看</b>　放映时按 M，点一下画面圈出细节，按 C 复制带帧号和坐标的链接。按 H 切换新旧轮毂。<br><b>自己拍</b>　在园区按 I 开会，拿 37 号卡，拍四镜，再去 5 号楼剪辑。江岸与摩天轮是虚构外景。', '<b>Try a cut</b>　A for a hard cut, B for a dissolve. E to screen. Take the middle seat with V. Z turns left to the camera operator and X right to the editor. The person you choose comments first. R to recut, D to export or copy a link.<br><b>Mark a frame</b>　Press M during playback and tap a detail. C copies a link to the frame and the point you marked. Press H to compare wheel designs.<br><b>Shoot your own</b>　Press I on campus. Pick up card 37, film four shots and edit in Building 5. The waterfront and Ferris wheel are fictional.')}</p>
  <div class="otherPaths matchViews">
   <a href="../#match"><i>05</i>${tr('剪一刀试试', 'Try a cut')}<b>↗</b></a>
   <a href="../#seat"><i>03</i>${tr('坐在同事中间', 'Join the screening')}<b>↗</b></a>
   <a href="../#episode"><i>06</i>${tr('从策划会开拍', 'Shoot a film')}<b>↗</b></a>
  </div>
  <div class="otherPaths matchViews">
   <a href="../iris/"><i>AB</i>${tr('拖动光圈找接缝', 'Inspect the splice')}<b>↗</b></a>
   <a href="../#frame"><i>A</i>${tr('看旧轮毂', 'Original wheel')}<b>↗</b></a>
   <a href="../#iris"><i>B</i>${tr('看新轮毂', 'New wheel')}<b>↗</b></a>
  </div>
  <div class="otherPaths matchViews">
   <a href="../#drive"><i>J</i>${tr('江岸运镜车', 'Camera car')}<b>↗</b></a>
   <a href="../#river"><i>G</i>${tr('到江上航拍', 'Fly the river')}<b>↗</b></a>
   <a href="../#show"><i>L</i>${tr('夜航光阵', 'Night show')}<b>↗</b></a>
  </div>
 </details>
 <details id="how">
  <summary>${icon('help')}${tr('怎么操作', 'Controls')}<span>${tr('按 E 互动，R 换身份，F 拍照', 'E to interact, R for roles, F for the camera')}</span></summary>
  <div class="help">${help}</div>
  <p>${tr('<b>手机试玩</b>　横屏打开。左手摇杆走动，右手滑动转向，点头像选择身份。<br><b>存档</b>　从「操作和设置 → 我的存档」导出。换网址或设备后，选择空卡导入。每个存档可以收下 48 张照片。', '<b>On a phone</b>　Turn to landscape, move with the left stick, drag on the right to look and tap your portrait to switch roles.<br><b>Progress</b>　Your browser stores photos and progress locally. Use 操作和设置 → 我的存档 to export a save. On another device, import it into an empty slot. Each slot holds 48 photos.')}</p>
 </details>
 <details id="first">
  <summary>${icon('clap')}${tr('第一张通告', 'Your first shoot')}<span>${tr('从主楼门前接活，到三号楼放映', 'From the main doors to the screening room')}</span></summary>
  <p>${tr(
    '<b>01　接活</b>　找到主楼入口的制片阿禾，按 E 接下《片场的一天》。按 Z 跟着路线走，或按 B 选择「直接前往」。<br><b>02　拍摄</b>　按 3 换摄影师。用 F 取景，空格拍门头。演播间先调到 4800 K、72% 功率再拍，第三镜留给绿色的下沉客厅。<br><b>03　剪辑</b>　按 6 换剪辑师，Q 打开剪辑台。装入通告镜头，排顺序、调色、保存，到三号楼看九秒短片。<br><b>想自由逛</b>　从下方选一个机位，按 E 走进去。39、40 号再按 E 能坐滑梯。36 号可以给镜头拍特写，32 号能约全剧组看样片。',
    '<b>01　Accept a job</b>　Press E near A-He, the producer at the main doors. Choose 片场的一天. Press Z to walk to your objective or B and 直接前往 to jump there.<br><b>02　Shoot</b>　Press 3 for the camera role, F to frame the entrance and Space to shoot. In the studio, set the light to 4800 K and 72% before shooting. Take the third shot in the green sunken lounge.<br><b>03　Edit</b>　Press 6 to become the editor, then Q. Load the three shots, reorder them, grade the film and save. You can screen your nine-second film in Building 3.<br><b>Free roam</b>　Pick a view below and press E to step in. At 39 or 40 press E again to ride a slide. Try 36 for a macro shot or 32 to gather the crew.',
  )}</p>
 </details>
 <details id="locations">
  <summary>${icon('camera')}${tr('三个实拍机位', 'Three tour views')}<span>${tr('看空镜，再走进同一个位置', 'Match a shot, then walk into it')}</span></summary>
  <div class="otherPaths matchViews">
   <a href="../#compare-1"><i>03</i>${tr('主楼的滑梯', 'Atrium slides')}<b>↗</b></a>
   <a href="../#compare-2"><i>08</i>${tr('五号楼的树', 'Skylit studio')}<b>↗</b></a>
   <a href="../#compare-3"><i>10</i>${tr('三号楼的客厅', 'Sunken lounge')}<b>↗</b></a>
  </div>
  <p>${tr('在游戏画面下方点「对照视频」，可另开原片的对应时间。左右键切换空镜。点「叠图对照」，选一张自己的 16∶9 截图，拖动竖线比较。图片只在本机显示。退出叠图，再点「看工作日」让同事回到画面。', 'The link below each in-game view opens the original tour at the reference time. Use the left and right arrows to move through these three shots. Choose 叠图对照 to compare a local 16∶9 screenshot with the game by dragging the divider. The image stays on your device. Exit the comparison and choose 看工作日 to bring the crew back.')}</p>
  <p>${tr('也可以按 K 读公开作品署名。游戏作者为两张资料卡各写了一组摄影练习。', 'Press K to see public film credits. The game includes an original three-shot exercise for each reading card.')}</p>
  <div class="otherPaths studyViews">
   <a href="../#tim"><i>01</i>${tr('Tim · 从进门到开拍', 'Tim · Before a shoot')}<b>↗</b></a>
   <a href="../#siwei"><i>02</i>${tr('李四维 · 光走过的三个房间', 'Li Siwei · A day in light')}<b>↗</b></a>
  </div>
 </details>
 <details id="focus">
  <summary>${icon('camera')}${tr('摄影练习 · 把焦点移开', 'Photo exercise · Shift focus')}<span>${tr('37 号机位，同一位置的两张照片', 'Two shots from view 37')}</span></summary>
  <div class="practice">
   <div class="compare" role="group" aria-label="${tr('点击相框对焦', 'Pick a focus point')}">
    <img width="1920" height="1080" src="portrait.jpg" alt="${tr('对焦阿禾的脸，远处的墙面变虚', 'A-He in focus against a softly blurred background')}" id="faceSample">
    <img width="1920" height="1080" src="wall.jpg" alt="${tr('焦点落到灰白墙边，人物变虚', 'The wall comes into focus and the subject softens')}" id="wallSample" hidden>
    <button data-pick="face" aria-label="${tr('对焦阿禾', 'Focus on A-He')}" aria-pressed="true"></button>
    <button data-pick="wall" aria-label="${tr('对焦左侧墙面', 'Focus on the wall')}" aria-pressed="false"></button>
   </div>
   <div class="lesson">
    <b>VIEW 37　 /　 ƒ 1.4</b>
    <h3>${tr('你想让观众先看哪里？', 'Where should the eye go?')}</h3>
    <p>${tr('点阿禾的眼镜，再点左边的墙。两张照片都是在游戏里拍的，机位和光圈相同。看看哪张更像人物采访的开场。', 'Tap A-He’s glasses, then the wall to the left. Both shots were taken in the game from the same position at the same aperture. Which would you use to open an interview?')}</p>
    <div class="targets">
     <button data-pick="face" aria-pressed="true">${tr('人物', 'Face')}</button>
     <button data-pick="wall" aria-pressed="false">${tr('远墙', 'Wall')}</button>
    </div>
    <a href="../#spot-37">${tr('进 37 号机位自己拍', 'Try it at view 37')} ↗</a>
    <small>${tr('按 F 取景，点画面锁焦，空格拍照。', 'Press F, click to focus, then Space to shoot.')}</small>
   </div>
  </div>
 </details>
 <details id="scout">
  <summary>${icon('notebook')}${tr('勘景本 · 拍六张照片', 'Six-shot photo walks')}<span>${tr('选一条路线，带走一张六格拼图', 'Seven routes and a printable contact sheet')}</span></summary>
  <div class="scoutGuide">
   <a class="scoutSample" href="sheet.jpg" target="_blank" rel="noopener">
    <img src="sheet.jpg" loading="lazy" width="1620" height="2160" alt="${tr('游戏导出的六格照片，第一条路线《三栋楼的一天》', 'A six-shot contact sheet exported from the first route')}" />
    <span>${tr('看原图', 'Full size')} ↗</span>
   </a>
   <div class="scoutPaths">
    <h3>${tr('从哪儿开拍？', 'Where will you start?')}</h3>
    <p>${tr('选路线，点一张参考图，原地按空格或快门。点取景器顶部的天色可以换光。拍完六处，按 U 回到勘景本导出照片。', 'Choose a route and tap a reference photo. Press Space or tap the shutter without moving. Try changing the light at the top of the viewfinder. After six shots, press U to export your sheet.')}</p>
    <div class="routeList">
     ${walks.map(([zh, en], i) => `<a href="../#scout-${i + 1}"><i>${num(i + 1)}</i>${tr(zh, en)}<b>↗</b></a>`).join('')}
    </div>
    <a class="sharePicture" href="${repo}/discussions/1" target="_blank" rel="noopener">${tr('去讨论区晒一张片场照', 'Share a shot in Discussions')} ↗</a>
   </div>
  </div>
 </details>
 <section id="views">
  <div class="top">
   <h2>${tr('机位目录', 'Camera views')} <i id="count">40</i></h2>
   <label class="find"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="6.75"/><path d="M15.5 15.5l6 6"/></svg><input id="query" type="search" placeholder="${tr('搜地点或编号', 'Search place or #')}" aria-label="${tr('按地点或机位号搜索', 'Search by place or view number')}" autocomplete="off"></label>
  </div>
  <div class="navBar">
   <div class="filters" role="group" aria-label="${tr('筛选楼栋', 'Choose building')}">${labels.map((v, i) => '<button data-tab="' + i + '" aria-pressed="' + (i === 0) + '">' + v + '</button>').join('')}</div>
   <div id="status" aria-live="polite">${tr('点画面进游戏，按 E 走进去。时间链接可查看对应的公开视频。', 'Open a view and press E to walk in. Timestamps link to the public tours.')}</div>
  </div>
  <div id="grid">${cards}</div>
  <div hidden id="empty">${tr('这一区域里没找到匹配的机位。', 'No matches here.')}<br><button>${tr('查看所有机位', 'See all views')}</button></div>
 </section>
</main>
<footer>
 <p>${tr('非官方同人游戏。场景参考不同时期的公开参观视频搭建，空间尺寸与通道按玩法调整，经营身份用静态 AI 立绘。员工、对白与通告为虚构。<br>需要 WebGL 2。预览和游戏运行在浏览器里。', 'An unofficial fan project. The layout combines public tours from different years and approximates the interiors. The two playable partners use static AI illustrations. The staff and stories are fictional. A WebGL 2 browser is required.')}</p>
 <div class="links"><a href="${repo}/releases/latest/download/open-film-campus.html">${tr('离线游戏', 'Get offline game')} ↓</a>
 <a href="${repo}/issues/new?template=view.md">${tr('场景反馈', 'Suggest a change')} ↗</a>
 <a href="${repo}">GitHub ↗</a><a href="#top">${tr('回到开头', 'Top')} ↑</a></div>
</footer>
<dialog aria-labelledby="videotitle">
 <div class="slot"><b id="videotitle">${tr('开机日　·　实机演示', 'Open Film Campus')}</b><small>${tr('非官方同人作品　/　AI 合成旁白', 'Fan project　/　AI narration')}</small><button aria-label="${tr('关闭演示', 'Close')}" id="bye">${icon('x', 19)}</button></div>
 <video controls playsinline preload="none" poster="cover.webp" data-url="${film}" aria-label="${tr('实机演示，中文配音与内嵌字幕', 'Gameplay demo with English subtitles')}"></video>
 <div id="seekbar">
  <select id="chapter" aria-label="${tr('跳到这个片段', 'Jump to a chapter')}">${list}</select>
  <a href="../#spot-39" id="jump">${tr('进这个机位', 'Play this view')} ↗</a>
 </div>
 <p id="playerError" hidden>${tr('未能直接播放。请尝试', 'Playback unavailable. Try the ')}<a href="${film}">${tr('下载 MP4', 'MP4 download')} ↗</a></p>
</dialog>
<script type="application/json" id="captions">${JSON.stringify(en ? captions : []).replaceAll('<', '\\u003c')}</script>
</body></html>`
  fs.writeFileSync(new URL(page, target), doc)
  console.log('Wrote', page, doc.length)
}
