// The two built-up embankments straighten through the city and open into
// meanders beyond the bridges. The water mesh and town lots use one survey.
import { T, V, random, clamp } from './kit.js'
import { Faces, up, ink, litVertex, surface, finish, sundown } from './stagecraft.js'
import { BANK_A as a, BANK_B as b } from './traceway.js'
import { airShader } from './atmosphere.js'

const knots = Array.from({ length: 34 }, (_, i) => 832 + i * 34.81)
const ticks = [...knots.map((x) => -x).reverse(), ...knots]
export function bend(x) {
  const u = clamp((Math.abs(x) - 832) / 728, 0, 1)
  const v = u * u * (3 - 2 * u)
  return v * (x < 0 ? -464 : 362)
}
export function strip(b, z0, y0, z1, y1, skin) {
  for (let i = 1; i < ticks.length; i++) {
    const a = ticks[i - 1],
      x = ticks[i],
      c = bend(a),
      d = bend(x)
    b.face(
      V(a, y0, z0 + c),
      V(x, y0, z0 + d),
      V(x, y1, z1 + d),
      V(a, y1, z1 + c),
      skin,
      x - a,
      Math.hypot(z0 - z1, y0 - y1),
      null,
      a,
      0,
    )
  }
}
export function outskirts(parent, uniforms) {
  const bld = new Faces()
  const r = random(546391)
  // Low blocks at the turns and a settlement behind the camera. Individual
  // lots snap to sloping terraces, avoiding straight cuts across the river.
  function home(x, z, width, depth, storeys) {
    const deck = 3.09 * storeys + 1.94
    const skin = ink(r() < 0.4 ? 0xb9a691 : 0xb6c0c1, 1, r() * 300, width, deck)
    bld.block(x, deck * 0.5 - 1, z, width, deck, depth, skin)
    if (r() < 0.22) bld.block(x, deck - 0.137, z, width * 0.485, 1.923, depth * 0.61, ink(0x777978))
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = k * (844 + 36 * i)
      const centre = bend(x)
      const bank = Math.abs(bend(x + 22) - centre)
      for (const side of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          if (r() < 0.21) continue
          const z = centre + (side > 0 ? b : a) + side * (60 + bank + 44 * j)
          const h = 2 + Math.floor(11 * r() ** 2) + Math.floor(5 * Math.sin(i * 0.56) ** 2)
          home(x, z, 17 + 14 * r(), 15 + 16 * r(), h)
        }
      }
    }
    // Low ochre housing on the outside of the turn. Room lights soften
    // into the foothills. Keep the campus directly opposite open.
    for (let i = 0; i < 17; i++) {
      const x = k * (230 + i * 37.2)
      for (let j = 0; j < 6; j++) {
        const z = -425 - 38 * j
        if (r() > 0.28) home(x, z, 22 + 9 * r(), 21 + 11 * r(), 4 + Math.floor(r() ** 1.74 * 16))
      }
    }
  }
  const topo = new Faces()
  for (const k of [-1, 1]) {
    for (const s of [-1, 1]) {
      let prev
      for (let i = 0; i <= 126; i++) {
        const x = k * (800 + 7.28 * i),
          c = bend(x)
        const rise = Math.min(clamp((i - 6) / 49, 0, 1), clamp((124 - i) / 33, 0, 1))
        const peak =
          rise *
          rise *
          (3 - 2 * rise) *
          (43 + 15 * Math.sin(i * 0.083 + 4 * s) + 4 * Math.sin(i * 0.406) + 6 * r())
        const next = []
        for (let j = 0; j <= 15; j++) {
          const d = 61 + j * 42 + r() * 11
          const envelope = Math.exp(-(((j - 8.5 + 0.86 * Math.sin(i * 0.14)) / 3.45) ** 2))
          const h = peak * envelope * (0.92 + 0.13 * r()) - 3.7
          const p = V(x, h, (s > 0 ? b : a) + s * d + c)
          const id = topo.vertex(p, up, x, d, ink(0x273834, 0, 0, 0.69 + r() * 0.4))
          next.push(id)
          if (j && i) topo.index.push(prev[j - 1], prev[j], id, prev[j - 1], id, next[j - 1])
        }
        prev = next
      }
    }
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: litVertex,
    fragmentShader:
      surface +
      airShader +
      sundown +
      `
    void main(){
      vec3 n=normalize(vNorm);
      float sun=max(.0,dot(weatherSun,n));
      vec3 c=vInk*(skylight()*.521+sunLight()*sun*.793);
      if(vPart.x>.5 && abs(n.y)<.07){
        vec2 cell=vec2(vUv.x/2.53,vWorld.y/3.09);
        vec2 diff=abs(fract(cell)-.5);
        float light=hash21(floor(cell)+vPart.y);
        vec2 size=max(vec2(.001),fwidth(cell));
        float area=stripe(diff.x,.267,size.x)*stripe(diff.y,.282,size.y);
        float glow=lampPower*smoothstep(.69,.975,light);
        c*=.671+.317*hash21(vec2(vPart.y,12.15));
        c*=1.-.741*area;
        c+=area*mix(vec3(.65,.716,1.),vec3(1.,.535,.225),step(.79,light))*glow*1.281;
      }else if(abs(n.y)>.72){
         c*=.53+.148*noise2d(.117*vWorld.xz);
      }
    ` +
      finish,
  })
  bld.mount(parent, mat, '河湾 · 岸上人家', 54)
  topo.mount(parent, mat, '河湾 · 林地', 55)
}
