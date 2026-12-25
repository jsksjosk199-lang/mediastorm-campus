import { strip, outskirts } from './valley.js'
import { T } from './kit.js'
import { airShader } from './atmosphere.js'
import { BANK_A as a, BANK_B as b } from './traceway.js'
import { Faces, litVertex, surface, finish, sundown, ink } from './stagecraft.js'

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
  const lots = new Faces()
  outskirts(parent, uniforms)
  strip(lots, a, -0.731, -1850, -0.731, ink(0x425434))
  strip(lots, 2196, -0.731, b, -0.731, ink(0x4c4a44))
  for (let [z, s] of [
    [a, 1],
    [b, -1],
  ]) {
    const bank = (y, i, j, colour) => strip(lots, Math.max(i, j), y, Math.min(i, j), y, colour)
    const wall = (d, low, high, colour) =>
      strip(lots, z - s * d, s > 0 ? low : high, z - s * d, s > 0 ? high : low, colour)
    wall(0, -5.56, 0.027, ink(0x817d77, 1))
    bank(0.028, z, z - s * 11.18, ink(0x969088, 1))
    wall(11.18, -1.48, 0.028, ink(0x626469, 1))
    bank(-0.116, z - s * 11.18, z - s * 27.32, ink(0x4f5052, 2))
    wall(27.32, -1.48, -0.116, ink(0x45474a, 1))
    wall(0.026, 0.0, 0.323, ink(0xacabaa, 1))
    bank(0.323, z - s * 0.026, z - s * 0.754, ink(0xacabaa, 1))
    wall(0.754, 0.0, 0.323, ink(0x827f7b, 1))
    wall(0.011, 0.189, 0.26, ink(0xffbb75, 3))
    wall(-0.022, -1.123, -0.98, ink(0x4e4e49, 1))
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
      } else if(vPart.x>2.5)c+=vInk*lampPower*2.3*(1.-smoothstep(527.,962.,abs(vWorld.x)));
      else if(vPart.x>1.5)c+=vec3(.3)*step(abs(fract(vUv.y/3.95)-.5),.021)*step(fract(vUv.x/7.),.4);
    ` +
      finish,
  })
  lots.mount(parent, mat, '堤岸与码头', 5)
  return (plots, trees) => {
    atlas.value = streetAtlas(plots, trees)
  }
}
