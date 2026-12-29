import { T, Batch, PI, random } from './kit.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { canopyPlan, canopyGrid } from './arcade-plan.js'
import { graphite, black, dark, steel, smoke, solid, surface, floor } from './materials.js'

const HALF = PI / 2
const red = 0xa93919,
  vermilion = 0xbf4219,
  gray = 0x343a3d
export function linkRoof(b, space, x, z, w, d, kind = 0, h = 4.308) {
  // The raised follow camera can look straight down at the player. The
  // beams and top glazing must stop the camera without creating a floor.
  space.canopy(x, z, w, d, h)
  const width = w - (kind ? 0.32 : 0.071),
    depth = d - (kind ? 0.35 : 0.072)
  b.plane(
    x,
    h,
    z,
    width,
    depth,
    0,
    HALF,
    surface('perforated', width / 0.438, depth / 0.348, kind ? 0xfcd4c4 : 0xebdfd7),
  )
  const [nx, nz] = canopyGrid(w, d)
  for (let i = 0; i <= nz; i++) {
    const Z = z + (i / nz - 0.5) * (d - 0.074)
    b.box(x, h + 0.137, Z, w, 0.273, 0.06, red)
    if (i % 2 === 0) b.box(x, h + 0.297, Z, w, 0.073, 0.113, kind ? graphite : red)
  }
  for (let j = 0; j <= nx; j++) {
    const X = x + (j / nx - 0.5) * (w - 0.074)
    b.box(X, h + 0.138, z, 0.042, 0.273, d, red)
    if (j % 2 === 0) b.box(X, h + 0.334, z, 0.098, 0.078, d, kind ? graphite : red)
  }
  for (let i of [-1, 1]) {
    b.box(x, h + 0.126, z + i * (d / 2 - 0.024), w, 0.382, 0.159, vermilion)
    b.box(x + i * (w / 2 - 0.019), h + 0.126, z, 0.141, 0.382, d, vermilion)
  }
  // The steel-framed, tinted cover faces skyward. The orange grille remains visible below it.
  const tint = solid(0x485056, { metalness: 0.519, roughness: 0.267, envMapIntensity: 0.432 })
  b.plane(x, h + 0.392, z, w - 0.158, d - 0.125, 0, -HALF, tint)
  if (kind) {
    b.plane(x, h + 0.405, z, w - 0.158, d - 0.125, 0, -HALF, smoke)
    for (let j = 0; j <= nx; j++) {
      b.box(x + (j / nx - 0.5) * (w - 0.071), h + 0.417, z, 0.033, 0.041, d, gray)
    }
    for (let j = 0; j <= nz; j++)
      b.box(x, h + 0.419, z + (j / nz - 0.5) * (d - 0.102), w, 0.043, 0.037, gray)
  } else {
    for (let j = 0; j <= nx; j++)
      b.box(x + (j / nx - 0.5) * (w - 0.071), h + 0.421, z, 0.043, 0.047, d, 0x686e72)
    for (let i = 0; i <= nz; i++)
      b.box(x, h + 0.414, z + (i / nz - 0.5) * (d - 0.103), w, 0.034, 0.052, 0x787e7b)
  }
}
const columnPaint = solid(0xffffff, { metalness: 0.025, roughness: 0.48, envMapIntensity: 0.29 })
export function arcadeColumn(b, S, x, z, w = 0.71, d = 0.482, height = 4.377, c = vermilion) {
  // Use a single shaft plus two slim bands in play. Only the painted
  // faces need their own edge normals and a lower roughness than concrete.
  b.finishAs(columnPaint, () => b.put('panelPost', x, (height + 0.171) * 0.5, z, w, height - 0.171, d, c))
  b.box(x, 0.0855, z, w + 0.018, 0.171, d + 0.018, 0x5b4e49)
  b.box(x, height * 0.491, z, w + 0.003, 0.009, d + 0.003, 0x8f3514)
  b.shade(x, z, w * 2.642, d * 3.139, 0.037)
  S.wall(x, z, w, d, height)
}
function reflection(W, x, z, w, d) {
  const shader = {
    name: 'Courtyard pond',
    uniforms: {
      ...Reflector.ReflectorShader.uniforms,
      t: { value: 0 },
      base: { value: new T.Color(0x142226) },
    },
    vertexShader: Reflector.ReflectorShader.vertexShader
      .replace('varying vec4 vUv;', 'varying vec4 vUv;\nvarying vec2 vPlane;')
      .replace('vUv = textureMatrix', 'vPlane = position.xy;\nvUv = textureMatrix'),
    fragmentShader: `
   uniform sampler2D tDiffuse;
   uniform float t;
   uniform vec3 base;
   varying vec4 vUv;
   varying vec2 vPlane;
   void main(){
    vec2 p=vPlane;
    float f=sin(p.x*2.3+p.y*3.7+t*.71)+sin(p.y*10.3-p.x*1.8+t*1.9)*.401;
    vec2 u=vUv.xy/vUv.w+vec2(sin(p.x*6.1+p.y*8.6+t)*.00022,f*.00038);
    vec3 c=texture2D(tDiffuse,u).rgb;
    float fresnel=clamp(.43+vUv.w*.023,.37,.893);
    gl_FragColor=vec4(base+fresnel*c*vec3(.827,.94,.977),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  }
  const plane = new T.PlaneGeometry(w, d)
  const mesh = new Reflector(plane, {
    shader,
    clipBias: 0.002,
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    color: 0x535c5a,
  })
  mesh.rotation.x = -HALF
  mesh.position.set(x, 0.014, z)
  mesh.name = '水院 : 倒影'
  W.scene.add(mesh)
  W.pond = mesh
  const original = mesh.onBeforeRender
  mesh.onBeforeRender = function (renderer, scene, camera, ...rest) {
    if (W.reflectOff) return
    const omit = W.reflectOmit.concat(W.reflectCast || [])
    const temp = omit.map((g) => g.visible)
    try {
      for (const group of omit) group.visible = false
      original.apply(this, [renderer, scene, camera, ...rest])
    } finally {
      for (let i = 0; i < omit.length; i++) omit[i].visible = temp[i]
    }
  }
}
function whiteRelief(b) {
  const r = random(493)
  b.at(0, 0.014, -8.071, 0, () => {
    b.box(0, 0.283, -0.369, 5.486, 0.553, 0.895, 0xe7e9e5)
    for (let j = 0; j < 4; j++) {
      const p = new T.Shape(),
        width = 5.031 + j * 0.159
      p.moveTo(-width / 2, 0)
      for (let k = 0; k <= 65; k++) {
        const t = k / 65
        const left = Math.exp(-35 * (t - 0.232) ** 2),
          crest = 0.4 * Math.sin(28 * t + 2.93 * j) + 0.279 * Math.sin(68 * t + 7 * j)
        const y =
          0.412 +
          j * 0.181 +
          left * (0.297 + 0.224 * Math.sin(11 * t)) +
          0.129 * crest +
          0.088 * r() +
          0.116 * Math.cos(7 * t + j * 2)
        p.lineTo((t - 0.5) * width, Math.max(0.04, y))
      }
      p.lineTo(width / 2, 0)
      p.closePath()
      const geo = new T.ExtrudeGeometry(p, {
        depth: 0.087,
        bevelThickness: 0.023,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
      geo.translate(0, 0, -0.253 * j)
      b.mesh(
        geo,
        solid([0xe4e5de, 0xe7e6dd, 0xd9dbdb, 0xedeae3][j], { roughness: 0.413, side: T.DoubleSide }),
      )
    }
  })
}
function crossing(W, b) {
  const S = W.space
  for (let k of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = k * 6.481,
        z = 5.624 - i * 5.934
      b.box(x, 2.004, z, 0.611, 4.008, 0.734, 0x222b2d)
      b.box(x - 0.263 * k, 2.002, z, 0.107, 4.005, 0.739, 0x393f40)
      b.box(x, 0.098, z, 0.656, 0.193, 0.791, 0x2f3436)
      b.box(x + 0.284 * k, 2.002, z, 0.049, 4.009, 0.762, 0x383e41)
      b.shade(x, z, 1.633, 1.621, 0.047)
      S.wall(x, z, 0.618, 0.735, 4.384)
    }
    b.box(k * 7.149, 4.026, -9.086, 3.86, 0.236, 33.469, dark)
    b.box(k * 5.344, 4.124, -9.086, 0.347, 0.501, 33.479, 0x454644)
    b.box(k * 5.494, 3.899, -9.086, 0.279, 0.103, 33.479, 0x20292b)
    b.box(k * 7.261, 3.876, -9.086, 3.48, 0.048, 33.472, 0x664635)
    for (let h = 0; h < 31; h++)
      b.box(k * (5.647 + h * 0.11), 3.821, -9.08, 0.082, 0.081, 33.457, h % 4 === 0 ? 0x885d3c : 0x946644)
    for (let i = 0; i < 9; i++) {
      const Z = 5.98 - i * 3.657
      b.lit(k * 7.431, 3.781, Z, 0.084, 0.023, 1.029, 0xffefd5)
      if (i % 2 === 0) b.box(k * 7.261, 3.747, Z - 0.926, 3.641, 0.147, 0.182, 0x262d30)
    }
    // Closely spaced deep fins screen the two upstairs façades.
    const fins = k < 0 ? 0xa36b4c : 0x994b36
    for (let j = 0; j < 139; j++) {
      const z = 7.451 - 0.239 * j
      b.box(k * 5.76, 6.135, z, 0.552, 3.955, 0.082, j % 7 === 2 ? 0xa86147 : fins, 0.088 * k)
      b.box(k * 5.492, 6.127, z, 0.042, 3.948, 0.087, 0xc47957)
    }
    for (let y of [4.324, 7.983]) b.box(k * 5.849, y, -8.922, 0.774, 0.139, 33.101, 0x734b39)
    for (let z of [5.528, -6.212, -17.941]) b.box(k * 7.255, 7.825, z, 3.347, 0.17, 0.187, steel)
    b.box(k * 7.27, 4.244, -8.924, 3.5, 0.098, 33.263, steel)
    b.box(k * 6.072, 0.374, 6.002, 0.294, 0.754, 0.29, 0x223033)
    b.box(k * 6.072, 0.61, 6.012, 0.303, 0.108, 0.303, black)
  }
  linkRoof(b, S, ...canopyPlan.court)
  linkRoof(b, S, ...canopyPlan.end)
  for (let k of [-1, 1]) {
    arcadeColumn(b, S, k * 2.663, -26.03, 0.496, 0.784, 8.372, 0xc65b27)
  }
  b.box(0, 8.267, -26.024, 5.786, 0.649, 0.804, 0xca602c)
  b.box(0, 4.45, -26.052, 18.469, 0.398, 0.335, vermilion)
  // Very slight mitre across the transfer from the concrete apron to timber.
  floor(b, 0, 12.59, 9.851, 18.072, 'deck', 0.019, 4.713, HALF, 0xece4dd)
  for (let s of [-1, 1]) {
    b.box(0, 0.028, 12.591 + s * 4.928, 18.062, 0.012, 0.028, 0x6f5548)
    floor(b, s * 6.91, -7.73, 4.213, 30.775, 'pavers', 0.026, 4.982)
    b.box(s * 4.763, 0.027, -7.778, 0.133, 0.051, 28.776, 0x252a29)
    b.box(0, 0.027, -7.778 + s * 14.28, 9.598, 0.05, 0.135, 0x222725)
  }
  floor(b, 0, 7.078, 9.54, 1.146, 'pavers', 0.025, 4.792)
  floor(b, 0, -24.913, 18.174, 5.442, 'pavers', 0.019, 4.88)
  b.box(0, -0.024, -7.77, 9.488, 0.057, 28.388, 0x173134)
  S.add(0, -7.76, 9.466, 28.622, 0.324, -0.125, false, { noTrace: true, pond: true })
  whiteRelief(b)
  reflection(W, 0, -7.772, 9.421, 28.508)
}
export function buildCourt(W) {
  const b = new Batch(W.scene, '水院 · 门廊')
  crossing(W, b)
  const group = b.finish()
  W.court = group
}
