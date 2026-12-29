import { roles, places, people, spots, reels, briefs, elevators } from './data.js'
import { inside, entryLevel } from './space.js'
import { dist } from './kit.js'
export { storage } from './progress.js'
export const times = [
  ['sun', '10:24', '晴日'],
  ['sunset', '17:38', '黄昏'],
  ['moon', '20:16', '夜景'],
]
export const unique = (arr, n) => {
  if (!arr.includes(n)) {
    arr.push(n)
    return true
  }
  return false
}
export const ratioNames = ['原色', '琥珀', '冷调', '黑白', '老胶片']
export function zone(a) {
  const b = inside(a.x, a.z, 0.18)
  if (b?.id === 'base') {
    if (a.y > 2.353) return 5
    if (a.z < -14.69) return 4
    if ((a.z < 3.494 && a.x > -16.264) || (a.z < -0.812 && a.x > -16.701)) return 3
    if (a.z < 6.724 && !(a.z >= 3.61 && a.x > -14.091)) return 2
    return 1
  }
  if (b?.id === 'crew') return a.y > 2.353 ? 8 : a.z < 2.5 ? 7 : 6
  if (b?.id === 'club') {
    if (a.y > 2.353 && a.x >= -30.84 && a.x <= -21.74 && a.z >= 33.69 && a.z <= 41.53) return 14
    return a.y > 2.353 ? 11 : a.x < -29.7 ? 10 : 9
  }
  if (a.z < -0.57 && Math.abs(a.x) < 9.3) return 12
  if (a.z > 21.9 && a.x > 6.8 && a.x < 31.8 && a.z < 33.4) return 13
  if (a.x < -32 || a.x > 31 || a.z > 34.5 || a.z < -26) return 15
  if (a.z > 22) return 16
  return 0
}
export const zones = [
  '主楼入口',
  '主楼 · 展厅',
  '主楼 · 中庭',
  '主楼 · 器材区',
  '主楼 · 演播间',
  '主楼 · 创意区',
  '5 号楼 · 前厅',
  '5 号楼 · 剪辑室',
  '5 号楼 · 产品部',
  '3 号楼 · 下沉客厅',
  '3 号楼 · 餐区',
  '3 号楼 · 运动区',
  '水院',
  '5 号楼 · 山墙',
  '3 号楼 · 电竞房',
  '园区外环',
  '红色连廊',
]
export const shotPlace = (i, k) => briefs[k].targets[i].view
export function checkLocation(pt, t) {
  const id = inside(pt.x, pt.z, 0.04)?.id
  if (t.zone === 'out') return !id && pt.y < 14
  if (t.zone === 'stage') return id === 'base' && pt.z < -14.24 && pt.y < 2.5
  if (t.zone === 'gear') return id === 'base' && pt.z > -14.55 && pt.y < 2.5
  if (t.zone === 'five') return id === 'crew' && pt.y < 2.5
  if (t.zone === 'product') return id === 'crew' && pt.y > 3.25
  return id === 'club' && pt.y < 2.5
}
export function projectGoal(p) {
  const k = p.brief
  if (k < 0)
    return {
      title: '片场报到',
      sub: '找制片阿禾领取通告',
      target: people[0],
      place: 0,
      icon: 'clap',
      point: 'he',
      step: 0,
      verb: '和阿禾聊聊',
      role: 1,
    }
  const s = briefs[k]
  const i = p.released ? -1 : p.shots.findIndex((x) => !x)
  if (!p.light && k === 0 && i !== 0)
    return {
      title: '点亮演播间',
      sub: '进主楼，找大岩调灯',
      place: 4,
      target: spots[3],
      icon: 'sun',
      point: 's3',
      step: 2,
      verb: '调试灯光',
      role: 3,
    }
  if (i !== -1) {
    const w = shotPlace(i, k)
    return {
      title: '拍摄 · ' + s.labels[i],
      sub: [
        '对准主楼的发光招牌',
        '将主台和背板收入画面',
        '拍下沉客厅的放映屏',
        '去五号楼拍银色皮卡',
        '拍主楼的整面镜头柜',
        '找到产品部天窗下的树',
      ][i + k * 3],
      target: w,
      place: w.pl,
      point: 'frame',
      icon: 'camera',
      step: i + (k === 0 && i > 0 ? 2 : 1),
      shot: i,
      verb: '到推荐机位',
      role: 2,
    }
  }
  if (!p.cut && !p.released)
    return {
      title: '剪出三镜短片',
      sub: '到五号楼找剪辑师秋秋',
      place: 7,
      target: spots[4],
      icon: 'film',
      point: 's4',
      step: 5,
      verb: '前往剪辑台',
      role: 5,
    }
  if (!p.released)
    return {
      title: '去客厅看片',
      sub: '到三号楼把短片投上大屏',
      place: 9,
      target: spots[8],
      icon: 'play',
      point: 's8',
      step: 6,
      verb: '去放映区',
      role: 5,
    }
  const r = reels.findIndex((v, i) => !p.reels.includes(i))
  if (r !== -1)
    return {
      title: '寻找遗失的胶卷',
      sub: '已找到 ' + p.reels.length + ' / 6 卷',
      target: reels[r],
      place: reels[r].place,
      point: 'r' + r,
      icon: 'film',
      step: 7,
      verb: '寻找下一卷',
      role: 0,
    }
  return {
    title: '自由探索',
    sub: '短片已放映，和大家聊聊',
    target: people[0],
    place: 0,
    point: 'he',
    icon: 'spark',
    step: 7,
    verb: '回到主楼入口',
    role: 1,
  }
}
export const progress = (p) =>
  p.brief === -1
    ? [1, 7]
    : p.released
      ? p.brief === 0
        ? [7, 7]
        : [6, 6]
      : [
          Math.min(
            p.brief === 0 ? 7 : 6,
            2 + (p.brief === 0 && p.light ? 1 : 0) + p.shots.filter(Boolean).length + (p.cut ? 1 : 0),
          ),
          p.brief === 0 ? 7 : 6,
        ]
export function captures(p, pt, cam, game) {
  const list = []
  if (p.brief < 0 || p.released) return list
  const brief = briefs[p.brief],
    W = innerWidth,
    H = innerHeight,
    frameW = Math.min(W, (H * 16) / 9),
    frameH = (frameW * 9) / 16
  brief.targets.forEach((t, i) => {
    const q = game.project(t.x, t.y, t.z)
    const near = dist(pt, t) <= t.r && checkLocation(pt, t)
    if (!near) return
    const ratio = Math.max(Math.abs(q.x - W / 2) / frameW, Math.abs(q.y - H / 2) / frameH)
    const sight = game.space.trace(cam.position, t, true, 0.01, -0.8, true)
    const dark = p.brief === 0 && i === 1 && !p.light
    const ok = !q.behind && ratio < 0.41 && sight > 0.925 && dist(pt, t) > 1.08 && !dark
    list.push({
      ok,
      t,
      i,
      q,
      score: ratio,
      point: shotPlace(i, p.brief),
      label: brief.labels[i],
      why: ok
        ? '构图就绪'
        : dark
          ? '先调好演播间的灯'
          : dist(pt, t) <= 1.08
            ? '后退一步，拉开距离'
            : sight < 0.925
              ? '前方有遮挡，换个角度'
              : '把标记移到画面中间',
    })
  })
  list.sort((a, b) => +b.ok - +a.ok || +!!p.shots[a.i] - +!!p.shots[b.i] || a.score - b.score)
  return list
}
export function pinOfGoal(goal, a, staff) {
  const tar = staff.find((p) => p.id === goal.point) || goal.target
  const src = entryLevel(a),
    dst = entryLevel(tar)
  if (src === dst) return tar
  const stop = elevators.find((e) => e.id === (src || dst))
  return stop ? spots[stop.index + (src ? 1 : 0)] : tar
}
export function visit(a, p) {
  const i = zone(a),
    place = places[i]
  if (!place || dist(a, place) > ([0, 12, 13].includes(i) ? 7.5 : 23)) return false
  return unique(p.visits, place.id)
}
export function stars(p) {
  return [
    ['role', '全能剧组', p.actors.length, roles.length],
    ['talk', '片场熟面孔', p.met.length, people.length],
    ['coffee', '饭桌老友', p.meals?.length || 0, people.length],
    ['camera', '合影之约', p.partners?.length || 0, people.length],
    ['pin', '园区漫游者', p.visits.length, places.length],
    ['film', '拾光者', p.reels.length, reels.length],
    ['clap', '双片导演', p.done.length, briefs.length],
    ['game', '六杆清台', Math.min(p.poolBest || 0, 3), 3],
    ['game', '接球高手', Math.min(p.best, 3), 3],
    ['target', '眼疾手快', Math.min(p.focusBest || 0, 350), 350],
    ['paw', '焦糖的朋友', +p.cat, 1],
    ['down', '滑梯体验员', Math.min(p.slideRides, 1), 1],
  ]
}
