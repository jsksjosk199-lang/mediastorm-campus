// Three silhouettes for the supporting vehicles. Their physical sizes
// match the broad-phase footprint in trafficflow. Model origin = road plane.
import { T, V, lerp, TAU } from './kit.js'
import {
  Coach,
  black,
  rubber,
  glass,
  metal,
  chrome,
  graphite,
  alloy,
  lacquer,
  spline,
  seam,
  light,
  add,
  mid,
  sides,
} from './coach.js'
import { up, ink } from './stagecraft.js'
import { skyShader } from './atmosphere.js'
import { surface, finish, sundown } from './stagecraft.js'

export const fleetPalette = [
  0xe3e3dd, 0x31383f, 0x476782, 0xcac7c2, 0x85312d, 0x8c8f8f, 0x2b534f, 0x19222d, 0xabb5c5,
].map((c) => new T.Color(c))
const lamp = light(0xd9ecff, 3.486, 1),
  tail = light(0xff1b0e, 1.623, 2)
const indicator = light(0xff871a, 0.76, 1),
  rim = ink(0xc4c6c7, 10)
const specs = [
  // half length, half width, axle, tyre, hood, waist, roof, screen foot,
  // screen top, backlight top, backlight foot
  [2.246, 0.927, 1.356, 0.326, 0.793, 0.961, 1.467, -1.249, -0.435, 0.767, 1.643],
  [2.246, 0.941, 1.346, 0.351, 0.932, 1.046, 1.717, -1.315, -0.574, 1.474, 2.004],
  [2.49, 0.984, 1.544, 0.353, 0.971, 1.113, 2.09, -2.057, -1.418, 2.258, 2.449],
]
export function dimensions(model) {
  const [l, w, axle, tyre, nose, belt, roof, front, A, C, back] = specs[model]
  return { l, w, axle, tyre, nose, belt, roof, front, A, C, back }
}
export function fleetGeometry(model) {
  const { l, w, axle, tyre, nose, belt, roof, front, A, C, back } = dimensions(model)
  const b = new Coach(),
    van = model === 2,
    suv = model === 1
  const toe = tyre * 0.59
  const profile = spline([
    [-l, nose - 0.046, w * 0.863],
    [-l + 0.22, nose + 0.017, w * 0.989],
    [-axle, nose + 0.051, w],
    [0, belt - 0.051, w * 0.984],
    [axle, belt, w],
    [l - 0.21, belt - 0.014, w * 0.981],
    [l, belt - 0.066, w * 0.886],
  ])
  const width = (z) => profile(z, 2),
    rise = (z) => profile(z, 1)
  const lip = (m, z) => V(m * width(z) * 0.928, rise(z), z)
  const f = V(0, 0, -1),
    rear = V(0, 0, 1)
  const point = (u, z) => V(u * width(z) * 0.928, rise(z) + 0.046 * (1 - u * u), z)

  const top = (n, from, to) => b.patch(6, n, (u, t) => point(u * 2 - 1, lerp(from, to, t)), lacquer, up)
  top(6, -l, front)
  top(4, back, l)
  const R = tyre + 0.04,
    zs = [-l, -l + 0.19]
  for (let z of [-axle, axle]) {
    zs.push(z - R - 0.041)
    for (let j = 0; j <= 10; j++) zs.push(z - R * Math.cos((Math.PI * j) / 10))
    zs.push(z + R + 0.041)
  }
  zs.push(l - 0.19, l)
  for (const k of sides) {
    const dir = V(k, 0, 0)
    const border = (i, row, extra = 0) => {
      const z = zs[i],
        a = Math.abs(Math.abs(z) - axle)
      const low = a <= R + 0.001 ? tyre + Math.sqrt(Math.max(0, R * R - a * a)) : toe
      const y = rise(z)
      const [ratio, height] = [
        [0.956, low],
        [0.999, Math.max(low + 0.012, y * 0.794)],
        [0.99, y - 0.073],
        [0.928, y],
      ][row]
      return V(k * (width(z) * ratio + extra), height, z)
    }
    b.patch(zs.length - 1, 3, (u, t, i, j) => border(i, j), lacquer, dir)
    b.patch(zs.length - 1, 1, (u, t, i) => border(i, 0, -0.243 * t), rubber, dir)
    b.block(
      k * (w - 0.082),
      toe + 0.012,
      0,
      0.126,
      0.078,
      2 * axle - R * 2 - 0.06,
      suv || van ? rubber : graphite,
    )
    // Screen, pillars, glazing and a distinct cargo panel on the truck.

    const bow = van ? 0.808 : 0.746
    const high = (t, m = 1) =>
      V(
        k * m * w * (bow + 0.049 * Math.sin(t * Math.PI)),
        roof - 0.101 + 0.042 * Math.sin(Math.PI * t),
        lerp(A, C, t),
      )
    const low = (t) => lip(k, lerp(front, back, t))
    const corner = (t, v, d = 0) => {
      const p = mid(low(t), high(t), v)
      p.x += k * (d + 0.033 * Math.sin(v * Math.PI))
      return p
    }
    for (let [start, end, tone] of van
      ? [
          [0, 0.33, glass],
          [0.33, 1, lacquer],
        ]
      : [[0, 1, glass]]) {
      b.patch(7, 3, (u, t) => corner(lerp(start, end, u), t), tone, dir)
    }
    for (let t of [0, van ? 0.33 : 0.509, 1]) {
      b.patch(
        1,
        4,
        (s, v) => corner(t + (s - 0.5) * (t === 1 ? 0.065 : 0.039), v, 0.016),
        t === 0.509 ? black : lacquer,
        dir,
      )
    }
    if (suv) b.beam(corner(0.822, 0, 0.026), corner(0.822, 1, 0.008), 0.08, 0.038, rubber, dir)
    b.hose(8, (t) => corner(t, 0, 0.015), 0.019, van ? rubber : chrome, 4)
    b.hose(7, (t) => corner(t, 1, 0.009), 0.038, lacquer, 4)
    b.patch(
      7,
      2,
      (t, u) =>
        mid(high(t), V(0, roof + 0.034 * Math.sin(Math.PI * t), lerp(A, C, t)), u).addScaledVector(
          up,
          0.051 * Math.sin(u * Math.PI),
        ),
      lacquer,
      up,
    )
    if (suv) {
      b.beam(
        V(k * 0.646, roof + 0.062, A + 0.06),
        V(k * 0.646, roof + 0.08, C - 0.071),
        0.034,
        0.048,
        alloy,
      )
      for (let z of [A + 0.09, C - 0.091]) b.block(k * 0.646, roof - 0.009, z, 0.058, 0.156, 0.148, alloy)
    }
    if (van) {
      b.block(k * 0.808, 1.548, 2.383, 0.11, 0.627, 0.138, tail)
      b.block(k * 0.89, 1.147, -0.519, 0.136, 0.057, 0.222, black)
    }
    const joins = van ? [-0.455, 0.73] : [0.208, 0.973]
    for (let z of joins) {
      b.block(k * (width(z) * 0.994), rise(z) - 0.139, z - 0.158, 0.052, 0.038, 0.19, van ? rubber : chrome)
      if (Math.abs(z) < axle - R - 0.01)
        b.patch(
          1,
          2,
          (s, t, i, j) => {
            const sx = [0.961, 0.999, 0.99][j]
            const y = [toe + 0.086, rise(z) * 0.794, rise(z) - 0.073][j]
            return V(k * (width(z) * sx + 0.008), y, z + (s - 0.5) * 0.009)
          },
          seam,
          dir,
        )
    }
    b.beam(corner(0.069, 0.05), corner(0.108, 0.148, 0.173), 0.044, 0.07, black)
    b.squash(corner(0.099, 0.149, 0.169), 0.136, 0.064, 0.093, van ? rubber : lacquer, 7, 4)
    b.squash(corner(0.105, 0.151, 0.179).addScaledVector(rear, 0.064), 0.107, 0.052, 0.033, glass, 6, 3)
    for (let z of [-axle, axle]) {
      const centre = V(k * (w - 0.144), tyre, z)
      const p = add(centre, 0.117 * k)
      b.rod(add(centre, -k * 0.126), p, tyre, rubber, 16)
      b.disk(p, dir, tyre, rubber, 16, tyre * 0.743)
      b.disk(add(p, k * 0.003), dir, tyre * 0.757, chrome, 16, tyre * 0.711)
      b.disk(add(p, k * 0.006), dir, tyre * 0.756, rim, 16)
      b.disk(add(p, k * 0.011), dir, tyre * 0.186, alloy, 8)
      // The wheel tub closes the cut-out above the rubber.
      b.disk(add(centre, -k * 0.136), dir, tyre + 0.073, seam, 14)
    }
  }
  b.block(0, 0.29, 0, w * 1.576, 0.271, l * 1.91, rubber, 63)
  for (let end of sides) {
    const z = end < 0 ? front : back,
      over = end < 0 ? A : C
    const normal = end < 0 ? f : rear
    const cap = end * l,
      lo = end < 0 ? nose : belt
    const window = (s, t) => {
      const u = s * 2 - 1,
        top = V(u * w * (van ? 0.808 : 0.746), roof - 0.105 * u * u, over)
      return mid(point(u, z), top, t).addScaledVector(normal, 0.066 * (1 - u * u) * Math.sin(t * Math.PI))
    }
    b.patch(7, 3, window, glass, normal)
    b.hose(6, (s) => window(s, 1), 0.037, lacquer, 5)
    b.hose(5, (s) => window(s, 0), 0.027, rubber, 5)
    const sideW = width(cap),
      ledge = rise(cap)
    // The end panels share all four sill stations with the sides. Chamfers
    // carry around the lamps, bumper and sill, including the inside return.
    const ring = [
      [0.956, toe],
      [0.999, ledge * 0.794],
      [0.99, ledge - 0.073],
      [0.928, ledge],
    ]
    const corner = (u, row) => {
      const [width, y] = ring[row]
      const centre = 1 - u * u
      return V(
        u * sideW * width,
        y + (row === 3 ? 0.046 : row === 2 ? 0.024 : 0) * centre,
        cap + end * centre * (row === 3 ? 0 : row === 0 ? 0.035 : 0.078),
      )
    }
    b.patch(12, 3, (s, t, i, j) => corner(s * 2 - 1, j), lacquer, normal)
    const fascia = (u, y, d = 0) => {
      const i = y <= ring[1][1] ? 0 : y <= ring[2][1] ? 1 : 2
      const a = corner(u, i),
        b = corner(u, i + 1)
      return mid(a, b, (y - a.y) / Math.max(0.001, b.y - a.y)).addScaledVector(normal, d)
    }
    const strip = (x0, x1, y, h, d, skin, bow = 0, seg = 8) =>
      b.patch(
        seg,
        1,
        (s, t) => {
          const x = lerp(x0, x1, s)
          return fascia(x, y + h * t + bow * x * x, d)
        },
        skin,
        normal,
      )
    strip(-1, 1, toe - 0.027, 0.114, 0.016, rubber, 0.013)
    strip(-1, 1, toe + 0.088, 0.019, 0.023, alloy, 0.027)
    strip(-0.89, 0.89, toe + 0.023, 0.059, 0.032, graphite, 0.012)
    const yPlate = end < 0 ? nose - 0.318 : lo - 0.316
    const sign = ink(0x213448, 11)
    b.block(0, yPlate, cap + end * 0.081, 0.567, 0.181, 0.057, rubber)
    b.patch(
      1,
      1,
      (s, t) => V(end * (s - 0.5) * 0.525, yPlate + (t - 0.5) * 0.147, cap + end * 0.114),
      sign,
      normal,
    )
    if (end < 0) {
      b.patch(
        9,
        2,
        (u, t) => fascia((u * 2 - 1) * (0.616 - 0.117 * t), lerp(nose - 0.421, nose - 0.126, t), 0.011),
        graphite,
        normal,
      )
      for (let j = 0; j < 5; j++)
        strip(-0.51, 0.51, nose - 0.166 - 0.052 * j, 0.013, 0.019, alloy, -0.011, 5)
      strip(-0.95, 0.95, nose - 0.107, 0.024, 0.016, chrome, 0.029)
      b.squash(V(0, lo - 0.16, -l - 0.109), 0.098, 0.032, 0.018, chrome, 6, 3)
    } else {
      strip(-0.986, 0.986, lo - 0.167, 0.091, 0.017, graphite, 0.027)
      strip(-0.978, 0.978, lo - 0.124, 0.018, 0.023, tail, 0.029)
      strip(-0.97, 0.97, lo - 0.053, 0.02, 0.016, alloy, -0.052)
      strip(-0.916, 0.916, lo - 0.438, 0.01, 0.013, alloy, 0.024)
      b.squash(V(0, lo - 0.192, l + 0.092), 0.091, 0.028, 0.019, chrome, 7, 4)
      strip(-0.758, 0.758, toe + 0.002, 0.124, 0.033, alloy, -0.044)
      for (let j = -3; j <= 3; j++) b.block(j * 0.129, toe + 0.018, l + 0.095, 0.018, 0.089, 0.063, rubber)
      if (van) b.beam(V(0, 0.244, l + 0.081), V(0, roof - 0.011, back + 0.046), 0.008, 0.053, black)
      if (suv) b.block(0, roof - 0.026, C + 0.034, 1.416, 0.081, 0.153, lacquer)
    }
    for (let k of sides) {
      const h = lo - 0.158,
        x = k * w * 0.682
      b.patch(
        5,
        1,
        (s, t) => fascia(k * (0.575 + s * 0.414), h - 0.03 + 0.034 * s * s + t * (0.11 + s * 0.027), 0.026),
        graphite,
        normal,
      )
      strip(k * 0.628, k * 0.973, h + 0.027, 0.042, 0.034, end < 0 ? lamp : tail, 0.041, 4)
      if (end < 0) {
        strip(k * 0.91, k * 0.965, h, 0.032, 0.037, indicator, 0.02, 2)
        strip(k * 0.643, k * 0.91, 0.329, 0.091, 0.016, black, 0.004, 3)
        strip(k * 0.684, k * 0.862, 0.369, 0.019, 0.023, lamp, 0.004, 3)
      } else {
        strip(k * 0.647, k * 0.884, h + 0.006, 0.021, 0.031, tail, 0.009, 4)
        strip(k * 0.721, k * 0.941, 0.406, 0.035, 0.021, tail, 0.005, 3)
        const centre = V(x, toe + 0.042, l + 0.094)
        b.rod(add(centre, 0, 0, -0.201), centre, 0.062, alloy, 10)
        b.disk(centre, rear, 0.064, chrome, 10, 0.047)
        b.disk(add(centre, 0, 0, -0.007), rear, 0.049, seam, 10)
      }
    }
  }
  return b.geometry()
}

function fleetTags() {
  const cv = document.createElement('canvas')
  cv.width = 1024
  cv.height = 2048
  const ctx = cv.getContext('2d')
  ctx.fillStyle = '#182737'
  ctx.fillRect(0, 0, 1024, 2048)
  // Fictional river district. Fixed tags are unique per vehicle, including
  // parked cars, so the same vehicle is identifiable after an overtake.
  const letters = 'UYNLDHKW'
  for (let i = 0; i < 128; i++) {
    ctx.save()
    ctx.translate((i >> 5) * 256, (i % 32) * 64)
    const ev = i % 5 === 2 || i % 13 === 1
    ctx.fillStyle = ev ? '#91e6bc' : '#135ca8'
    ctx.fillRect(0, 0, 256, 64)
    if (ev) {
      const fade = ctx.createLinearGradient(0, 0, 0, 58)
      fade.addColorStop(0, '#f1fafb')
      fade.addColorStop(1, '#67d992')
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 256, 64)
    }
    ctx.strokeStyle = ctx.fillStyle = ev ? '#122323' : '#eff6fe'
    ctx.lineWidth = 2
    ctx.strokeRect(5, 5, 246, 54)
    ctx.font = 'bold 37px Microsoft YaHei,sans-serif'
    ctx.fillText('江', 12, 45)
    ctx.font = 'bold 42px monospace'
    ctx.fillText(
      letters[i % 8] + '·' + letters[(i * 7 + 5) % 8] + String((i * 1603 + 8321) % 10000).padStart(4, '0'),
      54,
      47,
    )
    ctx.restore()
  }
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function fleetPaint(uniforms) {
  return new T.ShaderMaterial({
    uniforms: { ...uniforms, tags: { value: fleetTags() } },
    side: T.DoubleSide,
    vertexShader: `
     attribute vec3 ink;
     attribute vec4 part;
     attribute vec4 drive;
     varying vec2 vUv;
     varying vec3 vInk,vWorld,vNorm;
     varying vec4 vPart,vDrive;
     void main(){
        vUv=uv;
        vInk=(abs(part.x-3.)<.4?instanceColor:ink);
        vPart=part;
        vDrive=drive;
        vec4 p=instanceMatrix*vec4(position,1.);
        vNorm=mat3(instanceMatrix)*normal;
        vWorld=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
     }
   `,
    fragmentShader:
      surface +
      skyShader +
      sundown +
      `
      varying vec4 vDrive;
      uniform sampler2D tags;
      void main(){
        vec3 v=normalize(vWorld-cameraPosition);
        vec3 n=normalize(vNorm);
        if(dot(v,n)>.0)n=-n;
        vec3 r=reflect(v,n);
        float f=pow(1.-clamp(dot(-v,n),.0,1.),4.);
        float kind=vPart.x;
        float air=1.-vDrive.z;
        float lights=mix(max(lampPower,vDrive.z),.0,floor(vDrive.w));
        vec3 lamp= mix(vec3(.24,.46,.78),vec3(1.1,.58,.26),step(.15,n.x));
        float side=pow(max(0.,dot(r,normalize(vec3(.473,.612,-.741)))),17.);
        float zenith=smoothstep(-.17,.258,r.y);
        vec3 env=skyRadiance(r,2.35)*mix(.068,.913,zenith)*air;
        env+=lights*(lamp*(.061+side*2.41)+vec3(.87,.575,.273)*exp(-abs(r.y-.18)*11.)*.46);
        vec3 ambient=irradiance(n)*air+.191*lamp*lights*(.7+.3*n.y);
        vec3 c=ambient*vInk;
        if(abs(kind-3.)<.43){
           c=c*(.64+.3*max(.0,n.y)) + env*(.101+.621*f);
        }else if(abs(kind-5.)<.41){
           c=vInk*(skylight()+.102)+env*(.34+.52*f);
        }else if(abs(kind-6.)<.41){
           float k=vPart.w<1.5?.204+lights: .389+lights*.341+vDrive.x*1.62;
           c=vInk*vPart.z*mix(k,.083,floor(vDrive.w));
        }else if(abs(kind-2.)<.42){
           c+=vInk*env*.531;
        }else if(kind>10.5){
           float id=floor(.5+fract(vDrive.w)*1000.);
           c=texture2D(tags,vec2((floor(id/32.)+vUv.x)*.25,(31.-mod(id,32.)+vUv.y)/32.)).rgb*(ambient+.152);
        }else if(kind>9.5){
           float spokes=sin((vUv.x*6.283185+vDrive.y+vUv.y*.187)*9.);
           float ridge=max(smoothstep(.912,.98,vUv.y),smoothstep(.31,.56,spokes));
           c=mix(vec3(.011),vInk*(ambient+.487*env),ridge);
        }
   ` +
      finish,
  })
}
