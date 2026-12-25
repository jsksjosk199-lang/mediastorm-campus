import { T, canvas, texture, txt, cn, en } from './kit.js'
import { Faces, ink, litVertex, surface, finish, sundown } from './stagecraft.js'
import { airShader } from './atmosphere.js'
import { steel, lumen, enamel } from './fixtures.js'
import { offset } from './traceway.js'

const white = '#fcfbec'
const lines = [
  ['长镜桥', 'Changjing Bridge', '01', '200 m'],
  ['江岸片场', 'Riverside Lot', '02', '150 m'],
  ['流光隧道', 'Liuguang Tunnel', '03', '160 m'],
  ['弦月桥', 'Xianyue Bridge', '04', '150 m'],
  ['影棚南门', 'South Gate', '05', '260 m'],
  ['沿江环路', 'River Loop', 'C', ''],
  ['长镜桥', 'Changjing Bridge', '01', ''],
  ['影棚南门', 'South Gate', '05', ''],
  ['弦月桥', 'Xianyue Bridge', '04', ''],
  ['江岸片场', 'Riverside Lot', '02', ''],
]
function roadSigns() {
  const tile = canvas(2048, 1536, (g, w, h) => {
    function panel(x, y, w, h, r, fill, stroke, thick = 4) {
      g.beginPath()
      g.roundRect(x, y, w, h, r)
      g.fillStyle = fill
      g.fill()
      if (stroke) {
        g.lineWidth = thick
        g.strokeStyle = stroke
        g.stroke()
      }
    }
    for (let [i, [name, roman, num, meters]] of lines.entries()) {
      g.save()
      g.translate((i % 2) * 1024, Math.floor(i / 2) * 256)
      const green = [0, 2, 3, 5, 6, 8].includes(i)
      const base = green ? '#006655' : '#164990'
      panel(2, 2, 1020, 252, 9, base)
      panel(12, 12, 1000, 232, 10, base, white, 5)
      panel(40, 41, 131, 137, 11, white)
      txt(g, 'S' + num, 106, 113, 65, base, 'center', en, 750, 116)
      txt(g, '环线', 106, 208, 35, white, 'center', cn, 600)
      txt(g, name.split('').join(' '), 433, 95, 86, white, 'center', cn, 690, 456)
      txt(g, roman, 433, 182, 48, white, 'center', en, 520, 458)
      if (meters) txt(g, meters, 789, 137, 58, white, 'center', en, 620, 174)
      else {
        g.fillStyle = white
        g.fillRect(772, 74, 25, 122)
        g.beginPath()
        g.moveTo(785, 44)
        g.lineTo(736, 104)
        g.lineTo(833, 104)
        g.fill()
      }
      g.fillStyle = white
      g.fillRect(929, 76, 25, 121)
      g.beginPath()
      g.moveTo(941, 44)
      g.lineTo(894, 104)
      g.lineTo(988, 104)
      g.fill()
      g.restore()
    }
    g.save()
    g.translate(0, 1280)
    panel(0, 0, 1024, 256, 3, '#101a24')
    txt(g, '流 光 隧 道', 444, 112, 122, '#ffcd64', 'center', cn, 650, 754)
    txt(g, 'L I U G U A N G    T U N N E L', 445, 218, 26, '#ffe8b7', 'center', en, 570, 715)
    txt(g, '221 m', 890, 139, 66, '#f4e5bd', 'center', en, 740, 200)
    g.translate(1024, 0)
    panel(0, 0, 1024, 256, 4, '#142627')
    txt(g, '摄影车道    保持车距', 512, 123, 87, '#ffc75b', 'center', cn, 670, 940)
    for (let y = 0; y < 256; y += 6) {
      g.fillStyle = 'rgba(0,0,0,.12)'
      g.fillRect(-1024, y, 2048, 1.25)
    }
    g.restore()
  })
  return texture(tile)
}
export function streetmarks(parent, structure, route, flashes, U) {
  const b = new Faces(),
    panels = new Faces()
  const metal = steel(0x777f7e),
    body = steel(0x45484b),
    light = lumen(0xfff6e7, 1.814, 0.066, 0.461)
  const m = route.marks
  const board = new T.ShaderMaterial({
    uniforms: { ...U, legends: { value: roadSigns() } },
    vertexShader: litVertex,
    fragmentShader:
      surface +
      airShader +
      sundown +
      `
  uniform sampler2D legends;
  void main(){
    vec2 p=(clamp(vUv,.008,.992)+vPart.xy)/vec2(2.,6.);
    vec3 source=texture2D(legends,p).rgb;
    float slat=abs(fract(vUv.x*12.)-.5);
    float flood=(.641+.462*lampPower)*(.81+.19*cos(vUv.x*18.84956));
    vec3 c=source*(.143+flood*.577+irradiance(vNorm)*.63);
    if(vPart.z>1.)c=source*1.58;
    c+=source*pow(abs(dot(vNorm,normalize(vWorld-cameraPosition))),7.)*.113;
  ` +
      finish,
  })
  const mount = (station, dir, plate, reverse, level) => {
    const a = route.sample(station)
    const p = (x, y, z = 0) => offset(a, x * dir, y, z * dir)
    const block = (x, y, z, w, h, l, c) => b.box(p(x, y, z), w, h, l, c, a.r, a.up, a.f)
    const sign = (side, index, h = 6.161, depth = 0.38, w = 8.073, d = 2.113) => {
      block(side, h, depth, w + 0.086, d + 0.072, 0.193, body)
      const l = side - 0.5 * w,
        r = side + 0.5 * w,
        lo = h - d * 0.5,
        hi = h + d * 0.5,
        z = depth - 0.111
      const tag = ink(0xffffff, index % 2, 5 - Math.floor(index / 2), index >= 10 ? 2 : 1)
      panels.face(p(l, lo, z), p(r, lo, z), p(r, hi, z), p(l, hi, z), tag, 1, 1)
      if (index >= 10) return
      for (let j of [-1, 0, 1]) {
        const u = side + j * w * 0.322
        block(u, h, depth + 0.139, 0.096, d, 0.129, metal)
        block(u, hi, depth - 0.447, 0.076, 0.066, 1.211, body)
        block(u, hi, depth - 0.973, 0.533, 0.16, 0.238, body)
        block(u, hi - 0.094, depth - 0.969, 0.489, 0.042, 0.228, light)
        flashes.add(p(u, hi - 0.163, depth - 0.947), 0xb9e3ff, 0.729, 0.197, 1.2)
      }
      for (let j of [-1, 1]) block(side, h + j * d * 0.29, depth + 0.153, w, 0.076, 0.1, metal)
    }
    if (plate === 10) {
      sign(0, 10, 8.702, -0.897, 9.364, 1.937)
      return
    }
    for (let k of [-1, 1]) {
      for (let z of [0.876, 1.836]) {
        b.rod(p(k * 9.982, 0, z), p(k * 9.982, 7.287, z), 0.155, metal, 8, 0.133)
        block(k * 9.982, 0.476, z, 0.475, 0.939, 0.476, body)
        block(k * 9.982, 1.197, z, 0.351, 0.398, 0.355, enamel(0xffb854, 1.13))
      }
      for (let y of [2.381, 5.31, 6.719]) block(k * 9.982, y, 1.353, 0.204, 0.204, 1.087, body)
    }
    for (let z of [0.819, 1.871]) {
      for (let y of [5.814, 6.81]) b.rod(p(-10.114, y, z), p(10.114, y, z), 0.107, metal, 6)
      for (let i = -10; i < 10; i++) {
        const bottom = i % 2 === 0
        b.rod(p(i, bottom ? 5.814 : 6.81, z), p(i + 1, bottom ? 6.81 : 5.814, z), 0.056, metal, 5)
      }
    }
    for (let j = -5; j <= 5; j++) block(j * 2, 5.65, 1.331, 0.113, 0.111, 1.448, metal)
    if (plate !== 11) {
      sign(4.451, plate, 6.497)
      // The other two lanes run in the opposite direction.
      dir = -dir
      sign(4.451, reverse, 6.497, -2.277)
    } else sign(0, 11, 6.241, 0.38, 9.241, 1.421)
  }
  mount(m.eastStart - 200, 1, 0, 5)
  mount(m.finance - 150, 1, 1, 6)
  mount(m.tunnelIn - 160, 1, 2, 9)
  mount(m.tunnelIn, 1, 10)
  mount(m.tunnelOut, -1, 10)
  mount(m.westStart - 150, 1, 3, 5)
  mount(route.length - 260, 1, 4, 8)
  mount(m.ferry - 107, 1, 11)
  panels.mount(parent, board, '环线指路牌', 4)
  b.mount(parent, structure, '路牌龙门架', 7)
}
