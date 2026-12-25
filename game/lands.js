import { T, V, random, TAU } from './kit.js'
import { airShader } from './atmosphere.js'
import { BANK_A as a, BANK_B as b } from './traceway.js'
import { Faces, litVertex, surface, finish, sundown, ink } from './stagecraft.js'

function mountains(parent, uniforms) {
  const field = new Faces(),
    rnd = random(38631)
  const rings = 4,
    n = 1350
  for (let r = 0; r < rings; r++) {
    let line
    const offsets = Array.from({ length: 10 }, () => rnd() * TAU)
    const elevation = (t) => {
      let relief = 0
      for (let j = 0; j < 10; j++)
        relief += Math.sin(t * Math.round((3 + r) * 1.859 ** j) + offsets[j]) * 0.649 ** j
      const west = Math.max(0, -Math.cos(t)) ** 7,
        east = Math.max(0, Math.cos(t)) ** 5
      const gap = 1 - 0.75 * west - 0.63 * east
      return (69 + 30 * r + relief * 33.81 + 19 * Math.sin(6 * t - 4 * r)) * gap
    }
    for (let ring = 0; ring < 5; ring++) {
      const row = []
      for (let j = 0; j <= n; j++) {
        const t = (TAU * j) / n,
          t2 = t + 0.009 * (ring - 4) * Math.sin(15 * t + 3.4 * r)
        const h = elevation(t2)
        const d =
          896 + 115 * r + ring * 39 + (34 + ring * 5) * Math.cos(9 * t + 4 * r) + 13 * Math.sin(16 * t + r)
        const y = -13 + (ring / 4) ** 1.92 * h
        const p = V(d * Math.cos(t), y, 327 + d * 0.91 * Math.sin(t))
        const color = ink(0x35513b, 0, r, 0.27 + 0.63 * (ring / 4) + rnd() * 0.071)
        const root = field.vertex(p, V(0, 1, 0), j, ring, color)
        row.push(root)
        if (j && ring) field.index.push(line[j - 1], line[j], root, line[j - 1], root, row[j - 1])
      }
      line = row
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
        vec3 ray=vWorld-cameraPosition;
        vec3 normal=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        float vegetation=noise2d(vWorld.xz*.219)*.31+noise2d(vWorld.xz*.022)*.47+noise2d(vWorld.xz*.078)*.225;
        vec3 c=vInk*vPart.z*irradiance(normal)*(.49+.83*vegetation);
        float d=length(ray);
        float edge=clamp(vWorld.y*.006,.0,1.);
        vec3 v=ray/d;
        float facing=pow(max(dot(weatherSun,v),0.),13.);
        vec3 fog=airColor+airLight*facing*(weatherDay>1.5?.149:.362);
        float haze=clamp(.181+vPart.y*.139+smoothstep(170.,1010.,d)*.334-.062*edge,.1,.99);
        c=mix(c,fog,haze);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  field.mount(parent, mat, '四层远山', 121)
}

function streetAtlas(buildings, plants) {
  const n = 1536,
    s = n / 1875
  const data = new Uint8Array(4 * n * n)
  // Blue stores pedestrian/city pavement coverage, red and green keep
  // independent root contact and facade proximity. Alpha follows lamp pools.
  function fill(x, z, w, h, r, mask, v) {
    const cx = n / 2 + s * x,
      cy = n / 2 + s * (z - 305)
    w *= 0.5 * s
    h *= 0.5 * s
    r = Math.max(1, r * s)
    const sy = Math.max(0, Math.floor(cy - h - r)),
      ey = Math.min(n - 1, Math.ceil(cy + h + r))
    const sx = Math.max(0, Math.floor(cx - w - r)),
      ex = Math.min(n - 1, Math.ceil(cx + w + r))
    for (let j = sy; j <= ey; j++) {
      const b = Math.max(0, Math.abs(j - cy) - h) / r
      for (let i = sx; i <= ex; i++) {
        const a = Math.max(0, Math.abs(i - cx) - w) / r
        const t = 1 - Math.min(1, a * a + b * b),
          k = 4 * (j * n + i) + mask
        data[k] = Math.max(data[k], t * t * v)
      }
    }
  }
  for (const t of plants) {
    fill(t.x, t.z, 0.2, 0.2, t.h * 0.573, 0, 177)
    fill(t.x, t.z, 0.16, 0.16, t.h * 0.176, 0, 246)
  }
  for (const p of buildings) {
    fill(p.x, p.z, p.w, p.d, 5.96, 1, 229)
    fill(p.x, p.z, p.w + 8.57, p.d + 8.57, 3.13, 2, 157)
    for (let k of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        fill(p.x + i * p.w * 0.326, p.z + k * (p.d * 0.5 + 0.4), 1.6, 1.85, 8.14, 3, 163)
      }
    }
  }
  for (let j = 0; j <= 11; j++) {
    const z = 531 + j * 39.51
    fill(0, z, 1694, 7.47, 0.91, 2, 255)
    for (let i = -30; i <= 30; i++) fill(i * 24, z + 3.56, 2.17, 1.167, 10.81, 3, 171)
  }
  for (let i = -17; i <= 17; i++) fill(i * 43 - 21, 732, 6.71, 404, 1.004, 2, 255)
  const tex = new T.DataTexture(data, n, n, T.RGBAFormat)
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}
export function banks(parent, uniforms) {
  mountains(parent, uniforms)
  const lots = new Faces()
  lots.block(0, -3.7, (a - 946) / 2, 2275, 5.94, 946 + a, ink(0x425434), 16)
  lots.block(0, -3.7, (b + 1554) / 2, 2275, 5.94, 1554 - b, ink(0x4c4a44), 16)
  for (let [z, s] of [
    [a, 1],
    [b, -1],
  ]) {
    lots.block(0, -2.55, z - s * 1.5, 2210, 5.1, 3, ink(0x817d77, 1))
    lots.block(0, -0.116, z - s * 5.65, 2133, 0.206, 10.88, ink(0x969088, 1))
    lots.block(0, -0.266, z - s * 19.2, 2133, 0.241, 16, ink(0x4f5052, 2))
    lots.block(0, 0.14, z - s * 0.38, 2177, 0.366, 0.724, ink(0xacabaa, 1))
    lots.block(0, 0.265, z - s * 0.41, 2177, 0.051, 0.779, ink(0xffbb75, 3))
    lots.block(0, -1.045, z + s * 0.066, 2177, 0.314, 0.234, ink(0x4e4e49, 1))
    for (const x of [-653, -250, 0, 250, 614]) {
      lots.block(x, -0.174, z - 8.684 * s, 37, 0.216, 22.89, ink(0x997e62, 1))
      for (let i = -2; i <= 2; i++)
        lots.block(x + i * 7.8, -2.51, z + 1.775 * s, 0.625, 5.582, 0.628, ink(0x454144, 1))
    }
  }
  const atlas = { value: null }
  const mat = new T.ShaderMaterial({
    uniforms: { ...uniforms, baseAtlas: atlas },
    vertexShader: litVertex,
    fragmentShader:
      surface +
      airShader +
      sundown +
      `
    uniform sampler2D baseAtlas;
    uniform sampler2D tarMap;
    void main(){
      float noise=noise2d(vWorld.xz*.106)*.36+noise2d(vWorld.xz*.79)*.26+noise2d(vWorld.xz*.016)*.5;
      vec3 c=vInk*irradiance(vNorm)*(.52+noise*.59);
      if(vPart.x<.1) {
        vec4 soil=texture2D(baseAtlas,(vWorld.xz-vec2(0.,305.))/1875.+.5);
        float fleck=texture2D(tarMap,vWorld.xz*.157).g;
        vec3 cement=vec3(.165,.163,.16)*irradiance(vNorm)*(noise*.793+.45);
        c*=.671+.51*fleck+.23*noise;
        c=mix(c,cement,smoothstep(.17,.53,soil.b));
        c*=1.-smoothstep(.67,.928,soil.b)*.571;
        c+=vec3(.253,.121,.038)*soil.a*lampPower*(.451+noise*.515);
        c*=1.-max(soil.r,soil.g*.783);
      } else if(vPart.x>2.5)c+=vInk*lampPower*2.3;
      else if(vPart.x>1.5)c+=vec3(.3)*step(abs(fract(vUv.y/3.95)-.5),.021)*step(fract(vUv.x/7.),.4);
    ` +
      finish,
  })
  lots.mount(parent, mat, '堤岸与码头', 5)
  return (plots, trees) => {
    atlas.value = streetAtlas(plots, trees)
  }
}
