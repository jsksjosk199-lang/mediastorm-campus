import { guestCards } from './exchange.js'
import { gaoTake } from './guide-lines.js'
import { ExhibitGuide } from './exhibit-guide.js'
import { mountTruck, readTruckView, switchTruck, truckViews } from './vehicle-view.js'
import { copyStation, syncStationAddress } from './station-address.js'
import { phoneAddress, readPhoneAddress } from './phone-link.js'
import { playAtTable } from './table-match.js'
import { inspector, shelfStrip, browsePhone, setPhoneView } from './phone-view.js'
import { breakShot } from './opening-shot.js'
import { clamp, dist } from './kit.js'
import { roles, people, places, spots, reels, briefs } from './data.js'
import { levelOf } from './space.js'
import { zone, projectGoal, shotPlace, stars, progress } from './story.js'
import { openGlass } from './reference-glass.js'
import { archive, stops, comparison } from './stops.js'
import { mapDraw, mapClick } from './map.js'
import { $, btn, tool, kicker, badge, notes, pad } from './hud.js'
import { icon } from './icons.js'

const headerNav = (active) =>
  `<nav class="tabs">${[
    ['project', '拍摄', 'clap'],
    ['map', '地图', 'map'],
    ['people', '同事', 'talk'],
    ['rolls', '收藏', 'film'],
    ['stars', '成就', 'star'],
  ]
    .map(([key, label, ic]) => btn(key, label, active === key ? 'active' : '', ic))
    .join('')}</nav>`
const menuButton = (a, hint, label, ic, key) =>
  `<button data-act="${a}" class="rowbtn"><i>${icon(ic)}</i><span><strong>${label}</strong><small>${hint}</small></span>${key ? '<kbd>' + key + '</kbd>' : icon('right', 16)}</button>`
export const Menus = {
  roles() {
    this.open('roles')
    const html = roles
      .map((o, i) => {
        const on = !this.operator && i === this.state.role
        return `<button class="roleCard${on ? ' selected' : ''}" style="--hue:${o.color}" data-act="role:${i}"><div class="roleHead">${badge(this.portraits[i], 87)}<div><small>${o.en}</small><h2>${o.name}</h2></div><kbd>${i + 1}</kbd></div><p>${o.tip}</p><div class="roleSkill">${icon(o.icon, 17)} ${o.skill}<i>${on ? '当前身份' : icon('right', 13)}</i></div></button>`
      })
      .join('')
    this.hud.modal(
      '今天想做什么？',
      '剧组工牌  /  即时换岗',
      `${guestCards(this.operator)}<div class="roleGrid">${html}</div>`,
      'rolesPage',
      'role',
      `<span>数字键 1 到 6 换岗，按 Q 使用随身工具。</span>${btn('board', '试穿工作服', 'outline', 'role')}`,
    )
  },
  projectPage() {
    this.open('project')
    const p = this.p,
      g = projectGoal(p),
      b = briefs[p.brief],
      count = progress(p)
    const top = headerNav('project')
    let html = ''
    if (b) {
      html = `<section class="briefSummary"><div><small>本次主题</small><h2>${b.name}</h2><p>${b.caption}</p></div></section>
    <div class="timelineRow">${b.labels
      .map((s, i) => {
        const img = this.gallery.find(p.shots[i])
        return `<button data-act="take:${i}" class="shotThumb ${img ? 'filled' : ''}"><div>${img ? '<img src="' + img.thumb + '" alt="">' : icon('camera', 24)}<i>${pad(i + 1)}</i></div><b>${s}</b><small>${img ? '重新取景' : '前往机位'} ${icon('right', 12)}</small></button>`
      })
      .join('')}</div>`
    } else {
      html = `<div class="intro"><h2>欢迎来片场。</h2><p>在门口找阿禾接一张通告。拍三个镜头，进剪辑室排好顺序，再去三号楼给同事们放映。想先自己逛逛，随时可以离开。</p>
    <div class="deck">${['选题', '拍摄', '剪辑', '放映'].map((x, i) => '<span>' + icon(['clap', 'camera', 'film', 'play'][i], 19) + x + '</span>').join(icon('right', 13))}</div></div>`
    }
    const status = `<section class="callout"><i>${icon(g.icon, 23)}</i><div><small>${g.step === 7 ? '收工以后' : '下一步  ·  ' + pad(count[0]) + ' / ' + pad(count[1])}</small><h3>${g.title}</h3><p>${g.sub}</p></div>${btn('advance:walk', '步行带路', 'primary', 'walk')}</section>`
    this.hud.modal(
      '今日通告',
      '开机日  /  摄制组',
      top +
        `<button class="epEnter" data-act="ep:book">${icon('clap', 21)}<b>拍一期 · 把摩天轮装进镜头里</b> ${icon('right', 17)}</button>` +
        html +
        status,
      'mediumPanel projectPage',
      'clap',
      `${btn('shots', '视频机位', 'plain', 'focus')}<span class="spacer"></span>${b ? btn('brief', '换个主题', 'outline', 'swap') : btn('brief', '直接选题', 'outline', 'clap')}${btn('advance:warp', '直接前往', 'primary', 'forward')}`,
    )
  },
  brief() {
    this.open('brief')
    const p = this.p
    const html = `<p class="introText">每个故事有三镜。可以步行找机位，也可以跟着通告直接前往。</p>
  <div class="startGrid">${briefs
    .map(
      (b, i) => `<button data-act="briefPick:${i}" class="startCard" style="--hue:${b.color}">
   <div><span>TAKE 0${i + 1}</span><em>${p.brief === i && !p.released ? '正在拍摄' : p.done.includes(i) ? '已放映' : i === 0 ? '推荐首拍' : '自由用光'}</em></div>
   <h2>${b.name}</h2><p>${b.caption}</p><ol>${b.labels.map((s, index) => '<li><em>0' + (index + 1) + '</em>' + s + '</li>').join('')}</ol>
   <strong>${p.brief === i && !p.released ? '继续拍摄' : '接下通告'} ${icon('forward', 16)}</strong></button>`,
    )
    .join('')}</div>`
    this.hud.modal('挑一个故事', '制片组  /  两个选题', html, 'mediumPanel', 'clap')
  },
  pickBrief(i, discard = false) {
    const p = this.p
    if (!briefs[i]) return
    if (!discard && p.brief === i && !p.released) return this.projectPage()
    if (!discard && p.brief !== -1 && !p.released && (p.light || p.shots.some(Boolean))) {
      this.open('discard')
      return this.hud.modal(
        '换一张通告？',
        '保留原来的照片',
        `<p>切换后，当前通告的机位和灯光进度会重置。已经拍好的照片和保存过的短片都留在相册。</p>`,
        'compact',
        'swap',
        btn('project', '继续原通告') + btn('discard:' + i, '换成《' + briefs[i].name + '》', 'primary'),
      )
    }
    Object.assign(p, { brief: i, shots: [null, null, null], cut: null, released: false, light: false })
    this.hud.sync()
    this.keep()
    this.projectPage()
  },
  map(index = null, floor) {
    const a = this.state
    const g = this.goal()
    if (this.mode !== 'map') this.open('map')
    const zn = zone(a)
    const l = floor ?? (index == null ? levelOf(a.y) : levelOf(places[index].y))
    const choices = places.map((v, i) => ({ ...v, i })).filter((o) => levelOf(o.y) === l)
    const id =
      index ?? choices.find((v) => v.i === zn)?.i ?? choices.find((v) => v.i === g.place)?.i ?? choices[0].i
    this.mapSelection = id
    this.mapFloor = l
    const o = places[id]
    const last = $('destList')?.scrollTop
    const paths = this.space.route(a, o)
    this.previewRoute = paths
    const length = paths.reduce((n, b, j) => n + dist(j ? paths[j - 1] : a, b), 0)
    const html =
      headerNav('map') +
      `<div class="plan"><div class="atlas"><canvas width="1000" height="1000" id="atlas" aria-label="园区平面图"></canvas><div class="mapLevel">${btn('floor:0', '一层和室外', l ? '' : 'selected')}${btn('floor:1', '二层', l ? 'selected' : '')}</div></div><div class="destColumn"><div id="destList">${choices.map((t) => `<button data-act="location:${t.i}" class="dest ${t.i === id ? 'selected' : ''}"><span>${pad(t.i + 1)}</span><b>${t.name}</b><small>${t.floor}</small>${this.p.visits.includes(t.id) ? icon('check', 14) : icon('right', 14)}</button>`).join('')}</div></div></div>`
    this.hud.modal(
      '园区地图',
      '到访 ' + this.p.visits.length + ' / ' + places.length,
      html,
      'mapPage',
      'map',
      `<div class="mapNote"><b>${o.name} <small>${paths.length ? '步行约 ' + Math.round(length) + ' 米' : '可以直接前往'}</small></b><p>${o.tip}</p></div>${id === 7 && !this.flight ? btn('desk', '抓拍', 'outline', 'camera') : ''}${btn('mapWalk', '步行带路', 'outline', 'walk')}${btn('mapGo', '直接前往', 'primary', 'forward')}`,
    )
    const cv = $('atlas')
    mapDraw(cv, this, this.p, g, true, id, l)
    cv.onclick = (e) => {
      const n = mapClick(cv, e, l)
      if (n >= 0) this.map(n, l)
    }
    const scroll = $('destList')
    if (scroll) {
      if (last != null) scroll.scrollTop = last
      const child = scroll.querySelector('.selected')
      if (child && getComputedStyle(scroll).flexDirection !== 'row') {
        const rect = child.getBoundingClientRect(),
          parent = scroll.getBoundingClientRect()
        if (rect.bottom > parent.bottom || rect.top < parent.top)
          scroll.scrollTop += rect.top - parent.top - 16
      }
    }
  },
  people() {
    this.open('people')
    const html =
      headerNav('people') +
      `<div class="crewByline"><div><b>创作者手记</b><span>公开署名与三镜练习</span></div>${btn('duo:0', '交换相机', 'primary', 'camera', '9')}${btn('credits:0', 'Tim', 'outline', 'notebook')}${btn('credits:1', '李四维', 'outline', 'notebook')}</div><p class="introText">下方是游戏里的虚构剧组。点工牌找人，选「一起走走」同行，按 Y 合影。</p>${this.buddy ? `<div class="crewNow">${btn('company', this.buddy.name + ' · 同行安排', 'outline', 'walk')}${btn('together', '合影', 'primary', 'camera', 'Y')}${btn('dismiss', '结束同行', 'plain')}</div>` : ''}<div class="castGrid">${this.staff
        .map(
          (o, i) => `<button class="person" data-act="find:${i}">
   ${badge(this.faces[i], 55)}<span><b>${o.byline}<small>${o.name !== o.byline ? o.name + ' · ' : ''}${o.job}</small></b><em>${this.p.partners.includes(o.id) ? icon('camera', 13) : ''}${o === this.buddy ? '正在同行' : o.returning ? '回程中' : places[o.place].name}</em></span>${this.p.met.includes(o.id) ? icon('check', 16) : icon('right', 16)}</button>`,
        )
        .join('')}</div>`
    this.hud.modal(
      '剧组通讯录',
      '已认识 ' +
        this.p.met.length +
        ' / ' +
        people.length +
        '　合影之约 ' +
        this.p.partners.length +
        ' / ' +
        people.length,
      html,
      'widePanel',
      'talk',
    )
  },
  rolls() {
    this.open('rolls')
    const p = this.p
    const html =
      headerNav('rolls') +
      `<p class="introText">集齐六卷胶片，在剪辑台解锁「老胶片」调色。实习生能在小地图上看到附近的胶卷。</p><div class="rollList">${reels.map((r, i) => `<button class="rowbtn" data-act="rollHint:${i}"><i>${icon(p.reels.includes(i) ? 'check' : 'film')}</i><span><strong>${r.hint}</strong><small>${places[r.place].floor} · 胶卷 ${pad(i + 1)}</small></span>${p.reels.includes(i) ? '已找到' : icon('right', 16)}</button>`).join('')}</div>`
    this.hud.modal('胶卷收集册', '拾光  /  ' + p.reels.length + ' · 06', html, 'mediumPanel', 'film')
  },
  guideReel(i) {
    if (this.p.reels.includes(i)) return this.rolls()
    this.open('findRoll')
    const r = reels[i]
    this.hud.modal(
      '胶卷 ' + pad(i + 1),
      '老高的提示',
      `<div class="clue"><i>${icon('film', 54)}</i><h2>${r.hint}</h2><p>到达后，靠近悬浮的胶卷按 E 拾取。</p></div>`,
      'compact',
      'film',
      btn('reelWalk:' + i, '步行带路', 'outline', 'walk') +
        btn('reelGo:' + i, '直接前往', 'primary', 'pin'),
    )
  },
  stars() {
    this.open('stars')
    const all = stars(this.p)
    const html =
      headerNav('stars') +
      `<div class="awards">${all.map(([ic, name, n, c]) => `<article class="${n >= c ? 'done' : ''}">${icon(ic, 23)}<div><b>${name} <small>${n} / ${c}</small></b><span><i style="width:${clamp(n / c, 0, 1) * 100}%"></i></span></div></article>`).join('')}</div>`
    this.hud.modal(
      '片场纪念册',
      '已达成 ' + all.filter((a) => a[2] >= a[3]).length + ' / ' + all.length,
      html,
      'mediumPanel',
      'star',
    )
  },
  help() {
    this.open('help')
    const s = this.p.settings
    const range = (id, name, value, min, max, step) =>
      `<label class="control"><b>${name}</b><input data-touch type="range" min="${min}" max="${max}" step="${step}" id="${id}" value="${value}"><output id="${id}Out">${Math.round(value * 100)}%</output></label>`
    const toggle = (name, label) =>
      btn(
        'setting:' + name,
        label + ' · ' + (s[name] ? '开' : '关'),
        s[name] ? 'outline selected' : 'outline',
      )
    const html = `<div class="settingsGrid"><div class="settingSection"><h3>自由探索</h3>
   ${menuButton('walkSpace', '在当前位置切换视角和人物显示', '空间漫游', 'view')}
   ${menuButton('ep:book', '立项、出外景、剪片与交付', '拍一期', 'clap', 'I')}
   ${menuButton('cardRun', '从器材区送到 5 号楼，换个身份找回样片', '跟一张卡', 'film')}
   ${menuButton('desk', '5 号楼 · 齐远发现镜头的瞬间', '抓拍第一眼', 'focus', 'F3')}
   ${menuButton('headshot', '换灯、换表情、换工牌照片', '人像台', 'camera', 'F2')}
   ${menuButton('stations', '沿着实拍视角游览和对照', '视频机位', 'focus', 'T')}
   ${menuButton('map', '步行带路或直接前往', '园区地图', 'map', 'M')}
   ${menuButton('people', '到同事身边开始一段对话', '剧组通讯录', 'talk', 'K')}
   ${menuButton('lens', '拆装镜头，对比不同焦距', '镜头工作台', 'camera', 'G')}
   ${menuButton('stars', '查看收集、通告和小游戏', '片场纪念册', 'star')}
   ${menuButton('keys', '行走、交谈、取景与航拍', '操作指南', 'help', '?')}
   ${menuButton('about', '重建依据、开源和存档说明', '关于游戏', 'logo')}
   </div><div class="settingSection"><h3>画面与操作</h3>
   <div class="seg">${['流畅', '标准', '高清'].map((v, i) => btn('quality:' + i, v, s.quality === i ? 'selected' : '')).join('')}</div>
   <p class="note">流畅和标准会按帧率调节渲染分辨率。高清保留更多细节。</p>
   ${range('look', '转向灵敏度', s.look, 0.35, 2.2, 0.05)}
   <div class="switchRow">${btn('scout', '取景册', 'outline', 'notebook', 'U')}${toggle('sound', '音效 0')}</div>
   <div class="switchRow">${toggle('invert', '反转纵轴')}${toggle('reduce', '减弱晃动')}</div>
   <div class="switchRow touchClearance">
    <button type="button" data-act="setting:liftControls" aria-pressed="${s.liftControls !== false}" class="outline${s.liftControls !== false ? ' selected' : ''}">抬高按键 · ${s.liftControls !== false ? '开' : '关'}</button>
    <small>避开底部网址栏</small>
   </div>
   <div class="switchRow">${btn('lock', '锁定鼠标', 'outline', 'mouse', 'L')}${btn('fullscreen', '全屏', 'outline', 'full')}</div>
   <div class="settingsFoot">${btn('home', '回主楼入口', 'plain', 'home')}${btn('saves', '我的存档', 'outline', 'album')}</div></div></div>`
    this.hud.modal(
      '操作和设置',
      '影视飓风 · 开机日',
      html,
      'settingsPage',
      'menu',
      `<span>进度和照片保存在本机浏览器</span>${btn('close', '继续探索', 'primary', 'play', 'Esc')}`,
    )
    $('look').oninput = () => {
      s.look = Number($('look').value)
      $('lookOut').textContent = Math.round(s.look * 100) + '%'
    }
  },
  keys() {
    this.open('keys')
    const rows = [
      ['W A S D', '移动，按住 Shift 加速'],
      ['鼠标拖动 / 方向键', '环顾四周'],
      ['空格', '跳跃或接球'],
      ['E', '对话、拾取或操作设备'],
      ['I', '拍一期，从立项、领卡到剪辑、看片'],
      ['J', '前往江岸外景，开车或航拍'],
      ['试剪台 A / B', '对比硬切和叠化，E 定稿看片'],
      ['看片 Z / X', '看向摄影或剪辑，选谁先点评'],
      ['看片 D / R', '保存短片、复制链接或回去重剪'],
      ['R / 1 到 6', '切换身份'],
      ['Q', '当前岗位的工具'],
      ['F2 / F3', '人像台 / 去 5 号楼抓拍剪辑师'],
      ['M / Z', '打开地图或为通告带路'],
      ['B / K', '通告和通讯录'],
      ['Y', '和同行的同事合影，方向键换角度，V 挥手'],
      ['V', '切换第一人称、跟随和高位视角'],
      ['F', '取景或退出取景，滚轮变焦'],
      ['G', '镜头工作台，用左右键切换焦距，V 拆装'],
      ['空格 / 快门', '在取景器里拍照，关闭光圈时也可单击画面'],
      ['取景时按 V', '切换光圈，点选画面锁焦，按 Q 恢复自动对焦'],
      ['P / C', '打开相册或保存当前画面'],
      ['U', '打开勘景本，收集同机位照片'],
      ['N / H', '切换光照或隐藏界面'],
      ['T / L', '视频机位或锁定鼠标'],
      ['机位里按 I / F', '浏览全部机位或用当前构图取景'],
      ['5 然后 Q', '无人机 · 空格升高，J 下降，X 返航'],
      ['园区航拍 G', '切到江面，按 J 回到园区原机位'],
      ['Esc', '关闭面板或跳过乘坐过程'],
    ]
    this.hud.modal(
      '操作指南',
      '键盘、鼠标与触屏',
      `<div class="keyList">${rows.map((r) => notes(...r)).join('')}</div><p class="note">手机上拖左侧摇杆移动，右侧划动看四周。点头像换身份，点地图到达指定地点。横屏能看见更完整的场景。</p>`,
      'widePanel',
      'help',
      btn('help', '返回设置') + btn('close', '开始探索', 'primary', 'play'),
    )
  },
  about() {
    this.open('about')
    const links = archive
      .map(
        (item) =>
          `<a href="https://www.bilibili.com/video/${item.id}/" target="_blank" rel="noopener noreferrer">${item.name} ↗</a>`,
      )
      .join('')
    this.hud.modal(
      '影视飓风 · 开机日',
      'OPEN FILM CAMPUS  /  1.2',
      `<div class="about">
   <p>一个非官方的 3D 园区漫游游戏。三栋楼参考影视飓风不同时期公开视频搭建。家具、尺寸和部分房间位置按画面推断，Tim 和李四维为第一人称经营身份，静态形象为 AI 同人插画。互动员工、项目和账目均为虚构。</p>
   <h3>重建参考</h3><div class="linkList">${links}</div>
   <h3>合伙人经营</h3><p>7 选 Tim 做内容，8 选李四维谈商务。Q 查本期工作，E 找同事，9 交换相机。</p><div class="linkList">${btn('office', '去工作台', 'primary', 'notebook')}</div>
   <h3>创作者手记</h3><div class="linkList">${btn('duo:0', '交换相机', 'outline', 'camera', '9')}${btn('credits:0', '潘天鸿 · Tim')}${btn('credits:1', '李四维')}</div>
   <h3>本地存档</h3><p>进度和照片自动保存在当前浏览器，隐私模式或清理网站数据可能使存档丢失。在「设置 → 我的存档」导出文件，就能带到另一台设备或网页版本。</p>
   <h3>开源与署名</h3><p>原创代码采用 MIT 许可。3D 渲染使用 Three.js，人物、服装和头发使用 MakeHuman 的 CC0 素材，皮肤包含 AI 生成的虚构脸部纹理。品牌归各自权利人所有。</p>
   <div class="linkList"><a href="https://github.com/jsksjosk199-lang/mediastorm-campus" target="_blank" rel="noopener noreferrer">GitHub 源码 ↗</a></div></div>`,
      'mediumPanel',
      'logo',
      btn('help', '返回设置') + btn('stations', '查看视频机位', 'primary', 'focus'),
    )
  },
  tourIndex(group = this.tourFilter || 0) {
    if (this.mode !== 'stops' && this.mode !== 'tourIndex') return
    const selecting = this.mode === 'stops',
      focus = this.focus
    this.open('tourIndex')
    this.focus = focus
    const labels = ['全部', '主楼', '5 号楼', '3 号楼', '园区']
    this.tourFilter = group
    const rows = Math.ceil(stops.length / 5)
    const nav = labels
      .map(
        (name, i) =>
          `<button class="${i === group ? 'active' : ''}" data-act="tourFilter:${i}" aria-pressed="${group === i}">${name}</button>`,
      )
      .join('')
    const cards = stops
      .map((card, i) => {
        const building = card.sky || i === 4 ? 4 : card.pl < 6 ? 1 : card.pl <= 8 ? 2 : 3
        if (group && group !== building) return ''
        const active = this.stopNo === i
        const meta = archive[card.source]
          ? pad(Math.floor(card.time / 60)) + ':' + pad(card.time % 60)
          : '内景'
        const pos = (i % 5) * 25 + '% ' + (Math.floor(i / 5) / Math.max(1, rows - 1)) * 100 + '%'
        return `<button class="tourCard" data-act="tourPick:${i}" aria-current="${active}">
    <span class="tourImg" style="background-position:${pos};background-size:500% ${rows * 100}%"><em>${pad(i + 1)}</em>${active ? '<i>当前</i>' : ''}</span>
    <b>${card.name}</b><small>${labels[building]} <i>${meta}</i></small>
   </button>`
      })
      .join('')
    this.hud.modal(
      '机位目录',
      `视频机位　${pad(this.stopNo + 1)} / ${stops.length}`,
      `<div class="tourGrid">${cards}</div>`,
      'tourIndex',
      'focus',
    )
    const el = $('overlay')
    el.style.setProperty('--tour-bg', 'url("' + $('tourSheet').src + '")')
    el.querySelector('header').insertAdjacentHTML(
      'afterend',
      `<nav class="tabs" aria-label="选择区域">${nav}</nav>`,
    )
    if (selecting) el.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
  },
  stop(i = 0, clean = false, { forScout = false, phone = null } = {}) {
    this.open('stops')
    this.stopNo = (i + stops.length) % stops.length
    const card = stops[this.stopNo],
      s = card.view
    const order = comparison.indexOf(this.stopNo),
      compare = clean && order >= 0
    if (card.rack) this.breakShot = breakShot(this)
    if (card.rally) this.tableMatch = playAtTable(this, true)
    const marker = compare
      ? '空镜对照　' + (order + 1) + ' / 3'
      : '视频机位　' + pad(this.stopNo + 1) + ' / ' + stops.length
    const switcher =
      order >= 0
        ? btn(
            'compareMode',
            compare ? '看工作日' : '空镜对照',
            'compareMode' + (compare ? ' daylight' : ''),
          )
        : ''
    const toggles = switcher
      ? '<div class="stopToggles' +
        (card.island ? ' treeButtons' : '') +
        '">' +
        switcher +
        (compare ? btn('glassOpen', '叠图对照', 'compareMode glassOpen') : '') +
        (card.island ? btn('treeSit', '树下坐坐', 'rackNext', 'coffee', 'G') : '') +
        '</div>'
      : ''
    const hint = compare
      ? ['按早期画面收起看片屏和木凳', '看天窗的斜线如何落在树冠两侧', '从玻璃门外对齐沙发和两盏黄灯'][
          order
        ]
      : card.tip
    this.focus = card.phones
      ? inspector(s)
      : {
          x: s.x,
          y: (s.y || 0) + (s.eye ?? 1.61),
          z: s.z,
          pitch: s.pitch,
          yaw: s.yaw,
          fov: s.fov,
          rise: s.rise,
          phonePan: card.phonePan,
          compare,
        }
    for (const d of this.world.doors) d.sync(s.x, s.z, s.y || 0, 0, true)
    // A fieldbook photo only borrows the stop's camera. Mounting the
    // interactive exhibit here also changes the URL and the selected angle.
    if (forScout) {
      this.cameraPose(0, true)
      return
    }
    const link = archive[card.source]
    const desc = link
      ? `<a target="_blank" rel="noopener noreferrer" href="https://www.bilibili.com/video/${link.id}/?t=${card.time}">对照视频 ${pad(Math.floor(card.time / 60))}:${pad(card.time % 60)} ↗</a>`
      : '游戏内景'
    const el = $('overlay')
    el.className = 'stopsback'
    el.hidden = false
    el.innerHTML = `<section class="station"><button class="seeFrame" aria-label="隐藏或显示机位界面 (H)" data-act="quiet"></button><div class="stopHead${switcher ? ' hasCompare' : card.rack || card.garden ? ' withRack' : card.phones ? ' caseHead' : ''}">${kicker('focus', marker)}${toggles}${card.garden ? btn('benchRoute', '去长凳', 'rackNext', 'coffee', 'G') : ''}${card.rack && !this.p.settings.reduce ? btn('rerack', '换一杆', 'rackNext', 'refresh', 'V') : ''}${btn('tourIndex', '目录', 'tourOpen', 'album', 'I')}${tool('stopLink', 'link', '复制机位链接')}${tool('close', 'x', '返回')}</div>
  ${card.phones ? shelfStrip() : ''}<footer><div><h2>${card.name}</h2><p>${hint}</p><small>${desc}</small></div><div class="stopActions">${tool('stopPrev', 'back', '上一处')}${tool('stopNext', 'forward', '下一处')}${tool('stopPhoto', 'download', '下载画面')}${btn('atMark', '同机位拍', 'outline', 'camera', 'F')}${btn('stopEnter', card.sky ? '自由航拍' : '走进去', 'primary', 'walk')}</div></footer></section>`
    if (this.stopNo === 6) mountTruck(this, el, s)
    else if (card.phones) setPhoneView(this, card, phone?.handset ?? 0, phone?.guide ?? false, el)
    else if (readTruckView(location.hash) >= 0 || readPhoneAddress(location.hash))
      syncStationAddress(compare ? '#compare-' + (order + 1) : '#spot-' + (this.stopNo + 1))
    if (this.stopNo === 6 || card.phones) this.exhibitGuide = new ExhibitGuide(this, el, gaoTake)
    this.cameraPose(0, true)
  },
  cycleView(delta) {
    if (this.focus?.compare) {
      const index = (comparison.indexOf(this.stopNo) + comparison.length + delta) % comparison.length
      this.stop(comparison[index], true)
    } else this.stop(this.stopNo + delta)
  },
  async copyStop() {
    const station = $('overlay').querySelector('.station')
    if (!station) return
    const root =
      location.protocol === 'https:'
        ? location.origin + location.pathname
        : 'https://jsksjosk199-lang.github.io/mediastorm-campus/'
    const current = () => {
      const view = this.focus
      if (view?.pickup !== undefined) return truckViews[view.pickup].url
      if (view?.handset !== undefined) return phoneAddress(view.handset, view.guide)
      if (view?.compare) return '#compare-' + (comparison.indexOf(this.stopNo) + 1)
      return '#spot-' + (this.stopNo + 1)
    }
    await copyStation(
      station,
      () => root + current(),
      (same) => {
        this.hud.hint(same ? '已复制此机位的试玩链接' : '已复制刚才的机位。新机位请再点一次。', 'link')
      },
    )
  },
  fromMark() {
    if (this.mode !== 'stops') return
    const card = stops[this.stopNo],
      rackView = this.breakShot?.camera() || this.tableMatch?.entrance?.camera(),
      v = rackView
        ? { ...rackView, y: card.view.y, eye: rackView.y - card.view.y }
        : this.focus?.view || card.view
    const compare = this.focus?.compare
    const hold = this.tableMatch?.entrance?.exposure()
    this.stepIn(true, v)
    const mm = clamp(
      (10.125 * (rackView ? Math.max(1, 16 / 9 / this.camera.aspect) : 1)) /
        Math.tan((v.fov * Math.PI) / 360),
      14,
      135,
    )
    this.photo(mm)
    // stepIn closes the tour and restores the players' tools. Rebuild
    // the frozen pose after opening the photographer's own camera, so
    // manual exposure, zoom and walking are still available.
    if (hold) this.tableMatch = playAtTable(this, true, hold)
    if (!card.sky)
      this.presetEye = { x: v.x, z: v.z, y: (v.y || 0) + (v.eye ?? 1.61), rise: v.rise, compare }
    if (card.iris) {
      this.iris.f = card.iris
      this.showIris()
    }
    this.cameraPose(0, true)
    if (this.stopNo !== 6 || v === card.view) this.rememberAngle(this.stopNo)
    this.photoFrame()
    this.hud.hint(
      hold
        ? '动作已定格，调好焦距按快门'
        : card.iris
          ? '点画面锁焦，按快门拍照'
          : '点上方天色换光，原地按快门',
      'focus',
      2160,
    )
  },
  stepIn(mark = false, source = null) {
    const card = stops[this.stopNo],
      view = source || (this.focus?.pickup !== undefined && this.focus.view) || card.view
    this.close()
    if (card.sky) {
      this.flight = { x: view.x, y: view.eye, z: view.z, yaw: view.yaw, pitch: view.pitch }
      this.hud.sync()
      return
    }
    this.flight = null
    const eye =
      mark || !view.rise
        ? view
        : { ...view, pitch: view.pitch - Math.atan(view.rise * Math.tan((view.fov * Math.PI) / 360)) }
    const entry = !mark && card.enterFacing ? { ...eye, ...card.enterFacing } : eye
    if (!this.warp(entry)) this.warp(places[card.pl])
    this.hud.sync()
    // The visitor explicitly stepped in. A reload before the six-second
    // autosave should return to that mark and not the previous room.
    this.keep()
  },
  async menuAction(key, n, arg, extra, event) {
    switch (key) {
      case 'roles':
        this.roles()
        break
      case 'brief':
        this.brief()
        break
      case 'project':
        this.projectPage()
        break
      case 'briefPick':
        this.pickBrief(n)
        break
      case 'discard':
        this.pickBrief(n, true)
        break
      case 'advance':
        this.advance(arg)
        break
      case 'take': {
        const pt = shotPlace(n, this.p.brief)
        if (this.p.brief === 0 && n === 1 && !this.p.light) {
          this.go(spots[3], 'warp', () => this.lightPage())
          break
        }
        this.go(pt, 'warp', () => this.photo(24))
        break
      }
      case 'map':
        this.map()
        break
      case 'floor':
        this.map(null, n)
        break
      case 'location':
        this.map(n)
        break
      case 'mapWalk':
      case 'mapGo':
        this.go(places[this.mapSelection], key === 'mapGo' ? 'warp' : 'walk')
        break
      case 'people':
        this.people()
        break
      case 'find':
        this.go(this.staff[n], 'warp', () => this.talk(this.staff[n]))
        break
      case 'rolls':
        this.rolls()
        break
      case 'rollHint':
        this.guideReel(n)
        break
      case 'reelGo':
      case 'reelWalk':
        this.go(
          this.pins.find((v) => v.id === 'r' + n),
          key === 'reelGo' ? 'warp' : 'walk',
        )
        break
      case 'stars':
        this.stars()
        break
      case 'stations':
      case 'shots':
        this.stop(this.stopNo || 0)
        break
      case 'tourIndex':
        this.tourIndex()
        break
      case 'tourFilter':
        this.tourIndex(n)
        break
      case 'tourPick':
        this.stop(n)
        break
      case 'glassOpen':
        openGlass(this)
        break
      case 'compareMode':
        this.stop(this.stopNo, !this.focus?.compare)
        break
      case 'sayLine':
        this.exhibitGuide?.toggle()
        break
      case 'shelf':
        browsePhone(this, stops[this.stopNo], n, $('overlay'))
        break
      case 'rerack':
        if (this.breakShot && !this.p.settings.reduce) {
          const other = !this.breakShot.trick
          this.breakShot.leave()
          this.breakShot = breakShot(this, other)
          this.redraw = true
        }
        break
      case 'stopNext':
        this.cycleView(1)
        break
      case 'stopPrev':
        this.cycleView(-1)
        break
      case 'truckView':
        switchTruck(this, n, stops[6].view)
        break
      case 'benchRoute':
        if (this.mode === 'stops' && stops[this.stopNo]?.garden) {
          this.stepIn()
          this.approachGarden()
        }
        break
      case 'treeSit':
        if (this.mode === 'stops' && stops[this.stopNo]?.island) {
          this.stepIn()
          this.approachIsland()
        }
        break
      case 'stopEnter':
        this.stepIn()
        break
      case 'atMark':
        this.fromMark()
        break
      case 'stopLink':
        await this.copyStop()
        break
      case 'stopPhoto':
        this.screenshot()
        break
      case 'help':
        this.help()
        break
      case 'keys':
        this.keys()
        break
      case 'about':
        this.about()
        break
      case 'quality':
        this.setQuality(n)
        this.help()
        break
      case 'home':
        this.go(places[0], 'warp')
        break
      case 'setting': {
        const top = $('overlay').querySelector('.settingsPage .content')?.scrollTop ?? 0
        this.p.settings[arg] = !this.p.settings[arg]
        this.hud.sync()
        this.keep()
        this.help()
        const pane = $('overlay').querySelector('.settingsPage .content')
        if (pane) pane.scrollTop = top
        break
      }
      case 'saves':
        this.saves()
        break
      case 'saveFile':
        $('archiveFile')?.click()
        break
      case 'saveExport':
        await this.exportSave()
        break
      case 'commitSave':
        await this.finishImport()
        break
      case 'slot':
        this.useSlot(n)
        break
      case 'drop':
        this.confirmDrop(n)
        break
      case 'dropOK':
        await this.dropSlot(n)
        break
      case 'reset':
        this.open('reset')
        this.hud.modal(
          '清空当前存档？',
          '本机存档',
          `<p>这会永久删除当前存档的进度、照片和短片。其他存档将保留。</p>`,
          'compact',
          'help',
          btn('saves', '保留存档') + btn('resetOK', '确定清空', 'danger fill'),
        )
        break
      case 'resetOK':
        await this.reset()
        break
      default:
        return false
    }
    return true
  },
}
