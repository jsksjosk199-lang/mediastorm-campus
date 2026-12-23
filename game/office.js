// Colleagues at the desks. Workstation builders leave the actual chair poses,
// so occupants follow their furniture even when the room is rearranged.
import { T, V, clamp, dist, wrap, lerp } from './kit.js'
import { plantSoles } from './seating.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

// The first two numbers pick the nearest available chair in that room.
// Conversations are fictional hints for the player, not quotes.
const desks = [
  [
    -27,
    0,
    0.6,
    6,
    0x737164,
    '小程',
    '策划',
    '我在找片子的第一镜。你觉得从门外拍，还是从楼梯往下拍？两张都试试，放到剪辑台上一比就知道了。',
    '打开相机',
    'photo',
  ],
  [
    -30,
    0,
    -5,
    1,
    0x41444c,
    '南哥',
    '分镜',
    '如果先看到这块木地板，你猜得到楼上有两条滑梯吗？顺着木楼梯上去，从高处看一眼。',
    '去找滑梯',
    'slide',
  ],
  [
    -28,
    0,
    -11,
    10,
    0x835e51,
    '云云',
    '编导',
    '拍剪辑室的时候，门边那块竖玻璃就能当画框。等一个人走进来，画面就活了。',
    '借一支镜头',
    'lens',
  ],
  [
    -30,
    4.5,
    -21,
    7,
    0xa0836c,
    '许言',
    '后期',
    '视频里这几间会议室像是浮在半空。站在对面把栏杆放进近景，就很容易拍出高度。',
    '看参考机位',
    'shots',
  ],
  [
    -28,
    4.5,
    0.6,
    3,
    0x454e45,
    '阿麦',
    '场记',
    '有卷胶片落在这层楼了。往发光的木台阶那边找找，别忘了看墙边。',
    '查看胶卷',
    'rolls',
  ],
  [
    -14,
    4.5,
    -9,
    8,
    0x625757,
    '方川',
    '导演助理',
    '赶片的时候，我们会先把最想拍的三张画出来。你手上有通告吗？一起看看。',
    '看我的通告',
    'project',
  ],
  [
    -19,
    4.5,
    19,
    9,
    0x447068,
    '粒粒',
    '美术',
    '同一块玻璃，白天透过去看的是树，晚上就映着办公室的灯。你也可以试试黄昏。',
    '切换时段',
    'day',
  ],
  [
    26,
    4.5,
    -13,
    2,
    0x503f34,
    '小佑',
    '产品摄影',
    '镜头靠近样衣看看，再往后退几步。焦距越长，越方便把画面里的杂物排出去。',
    '挑镜头',
    'lens',
  ],
  [
    27,
    4.5,
    -5,
    5,
    0x625344,
    '莉枝',
    '视觉设计',
    '我在试这季工作服的配色。你也选一件？换了身份，其他岗位的颜色也会保留。',
    '看看面料',
    'board',
  ],
  [
    23,
    4.5,
    0.6,
    11,
    0x3b465c,
    '时雨',
    '平面设计',
    '站上白色过道，朝天窗拍，树冠和桌面刚好一明一暗。我特别喜欢这个角度。',
    '试试广角',
    'wide',
  ],
  [
    14,
    4.5,
    -7,
    0,
    0xaa7054,
    '知夏',
    '陈列',
    '坐在树下的长凳上，抬头能看到整道屋脊。站在侧面拍，黄色地面就是一条引导线。',
    '看看地图',
    'map',
  ],
  [
    11,
    0,
    -6,
    4,
    0x293f54,
    '小伍',
    '调色',
    '傍晚在红色连廊取景，已经有很暖的颜色了。剪的时候，记得和原色对照。',
    '开剪辑台',
    'edit',
  ],
  [
    27,
    0,
    -12,
    3,
    0x5f6468,
    '齐远',
    '剪辑',
    '一张全景、一张近景、再来一张有人的画面。只有三个镜头，也能把今天的经历讲清楚。',
    '看相册',
    'album',
  ],
]
function sharedModel(actor, tint) {
  const mesh = clone(actor.mesh)
  const base = actor.mesh.geometry,
    g = new T.BufferGeometry()
  for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, k === 'color' ? a.clone() : a)
  g.setIndex(base.index)
  const a = g.attributes.color,
    c = new T.Color(actor.desc.coat),
    d = new T.Color(tint)
  for (let i = 0; i < a.count; i++) {
    const r = a.getX(i) / c.r,
      g = a.getY(i) / c.g,
      b = a.getZ(i) / c.b
    if (r > 0.36 && r < 1.43 && Math.abs(r - g) + Math.abs(g - b) < 0.003)
      a.setXYZ(i, d.r * r, d.g * r, d.b * r)
  }
  mesh.geometry = g
  mesh.boundingSphere = new T.Sphere(V(0, 0.87, 0.15), 0.974)
  return mesh
}
export function occupants(scene, staff, root) {
  const chairs = []
  scene.traverse((o) => chairs.push(...(o.userData.workSeats || [])))
  const seated = []
  for (let i = 0; i < desks.length; i++) {
    const [x, y, z, avatar, coat, name, job, hi, skill, action] = desks[i]
    const valid = chairs
      .filter((c) => Math.abs(c.y - y) < 0.3)
      .sort((a, b) => dist(a, { x, z }) - dist(b, { x, z }))
    const chair = valid[0]
    if (!chair || dist(chair, { x, z }) > 3.95) continue
    chairs.splice(chairs.indexOf(chair), 1)
    const src = staff[avatar].actor
    const mesh = sharedModel(src, coat)
    const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
    const group = new T.Group()
    group.name = '工位 · ' + job
    group.position.set(chair.x, chair.y + 0.006, chair.z)
    group.rotation.y = chair.yaw
    group.add(mesh)
    root.add(group)
    const tall = src.look.tall
    // Pelvis rests on a 48 cm seat. Thighs and shins meet at a right angle.
    const seat = 0.552 / tall
    const eyes = 0.552 + 0.719 * tall
    const info = {
      ...chair,
      id: 'worker' + i,
      desk: true,
      icon: 'talk',
      action: 'workChat',
      index: avatar,
      angle: chair.yaw,
      name,
      job,
      hi,
      skill,
      tool: action,
      actor: { group, eyes },
      turn: 0,
      time: -1,
    }
    const b = bones
    b.root.position.set(0, seat, -0.014)
    b.root.rotation.set(0.039, 0, 0)
    plantSoles(b, tall, -0.006)
    info.pose = (t, looking, dt, player) => {
      const phase = t + 1.937 * i,
        breath = 0.009 * Math.sin(phase * 2.13)
      const a = wrap(Math.atan2(player.x - info.x, player.z - info.z) - info.yaw)
      const target = looking ? clamp(a, -1.477, 1.477) : Math.sin(phase * 0.717) * 0.079
      info.turn = lerp(info.turn, target, 1 - Math.exp(-dt * 5.5))
      const turn = info.turn
      const typing = (1 - Number(looking)) * (Math.sin(phase * 1.37) > 0.123 ? 0.023 : 0.003)
      b.spine.rotation.set(looking ? 0.011 : 0.108 + breath, turn * 0.25, -0.011 * Math.sin(phase * 1.1))
      b.head.rotation.set(
        looking ? -0.237 : -0.034 + 0.087 * Math.sin(phase * 0.753),
        turn * 0.733,
        0.025 * Math.sin(phase * 0.872),
      )
      b.jaw.rotation.x = looking ? 0.036 + 0.026 * Math.sin(phase * 21) : 0
      b.lid.position.y = 0.056 - 0.008 * clamp((0.118 - Math.abs((phase % 3.76) - 1.58)) / 0.074, 0, 1)
      for (const sign of [-1, 1]) {
        const tap = Math.cos(phase * 19.131 + sign * 1.77) * typing
        // The wrist remains above the keycaps across different body heights.
        // Roll around the length of the forearm rather than bending the wrist.
        const curve = 0.277 * (1 - tall)
        b['arm' + sign].rotation.set(-0.696 - tap, 0.035 * sign - 0.16 * turn, 0.082 * sign)
        b['elbow' + sign].rotation.set(-1.145 - curve + tap, -sign * 0.303, -sign * 0.098)
        b['hand' + sign].rotation.set(0.263 + tap * 2.52, sign * 1.241, -sign * 0.079)
      }
    }
    info.pose(0, false, 0, info)
    seated.push(info)
  }
  function render(t, camera, player, chatId) {
    for (const o of seated) {
      const d = dist(camera.position, o),
        height = camera.position.y - o.y
      o.actor.group.visible = d < 27 && height > -1.84 && height < 7.94 && (d > 0.44 || height > 1.74)
      if (!o.actor.group.visible) continue
      if (d > 13 && t - o.time < 0.164) continue
      const speaking = chatId === o.id
      o.pose(t, speaking, Math.min(0.14, t - o.time), player)
      o.time = t
    }
  }
  return { seated, render }
}
