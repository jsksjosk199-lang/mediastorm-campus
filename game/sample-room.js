// Hanging garments in the upstairs fitting room. Sections hang from
// the actual hanger and lose their shoulder tension towards the hem.
// Each rack is a single draw, with no external models or fabric images.
import { T, V, TAU, PI } from './kit.js'

export const shades = [
  ['原色', 0],
  ['奶油白', 0xe7ded1],
  ['山茶绿', 0x4b6558],
  ['雨夜蓝', 0x35527a],
  ['赤陶棕', 0xaa5b3e],
  ['灰紫', 0x837592],
  ['珊瑚橙', 0xf2764c],
  ['炭灰', 0x35383b],
]
const dyes = [
  0x444749, 0xcbbca8, 0x6f695e, 0xbca880, 0x526067, 0x272930, 0x995434, 0x2e414e, 0x787169, 0xe6e3d5,
  0x373738, 0x3a4440,
]
const { sin, cos, abs, pow } = Math
const oval = (v, p = 0.671) => Math.sign(v) * pow(abs(v), p)
const natural = new T.Color(0.96, 0.956, 0.938)
let cotton
function cloth() {
  if (cotton) return cotton
  cotton = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.843,
    metalness: 0,
    envMapIntensity: 0.163,
    side: T.DoubleSide,
  })
  cotton.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `
    #include <aomap_fragment>
    float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 nap=mix(sqrt(max(vec3(0.),diffuseColor.rgb)),vec3(.57),.269);
    reflectedLight.indirectDiffuse+=nap*(.128*pow(edge,3.2)+.013);
    `,
    )
  }
  cotton.customProgramCacheKey = () => 'fitting-fibre-1'
  return cotton
}

function cutter() {
  const position = [],
    ink = [],
    tri = []
  const pigment = new T.Color()
  // Wrapped quads, split at a collar, seam band or cuff opening.
  function sweep(b, color, rows, n, at) {
    let base = position.length / 3
    pigment.set(color)
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      for (let j = 0; j < n; j++) {
        const a = (TAU * j) / n
        const [x, y, z, value, contrast = 0] = at(a, t, oval(sin(a)), oval(cos(a)))
        const p = V(x, y, z).applyMatrix4(b.mx)
        position.push(p.x, p.y, p.z)
        const C = pigment.clone().multiplyScalar(value).lerp(natural, contrast)
        ink.push(C.r, C.g, C.b)
        if (i === rows) continue
        const left = base + j,
          right = base + ((j + 1) % n)
        tri.push(left, left + n, right, right, left + n, right + n)
      }
      base += n
    }
  }
  function panel(b, color, rows, at) {
    const base = position.length / 3
    pigment.set(color)
    for (let i = 0; i <= rows; i++) {
      for (let h = 0; h < 2; h++) {
        const [x, y, z, v] = at(i / rows, h)
        const p = V(x, y, z).applyMatrix4(b.mx)
        position.push(p.x, p.y, p.z)
        ink.push(pigment.r * v, pigment.g * v, pigment.b * v)
      }
      const a = base + i * 2
      if (i < rows) tri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  function finish(b) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(ink, 3))
    g.setIndex(tri)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh = b.mesh(g, cloth(), true)
    mesh.userData.noBake = true
  }
  return { sweep, panel, finish }
}

export function railSet(b, x, z, y, rotation, count, palette = false) {
  const { sweep, panel, finish } = cutter()
  const width = count * 0.182 + 0.243
  b.at(x, y, z, rotation, () => {
    const metal = 0xaeb3b3,
      bracket = 0x4f5556
    b.metal(() => {
      b.rod(-width * 0.5, 1.896, 0, width * 0.5, 1.896, 0, 0.018, metal)
      for (const sign of [-1, 1]) {
        const u = width * 0.49 * sign
        b.rod(u, 0.076, 0, u, 1.917, 0, 0.019, metal)
        b.rod(u, 0.073, -0.389, u, 0.073, 0.389, 0.023, metal)
        b.pole(u, 1.896, 0, 0.056, 0.052, 0.056, bracket)
        b.pole(u, 1.137, 0, 0.049, 0.063, 0.049, bracket)
        for (const v of [-0.324, 0.324]) {
          b.cyl(u, 0.039, v, 0.072, 0.031, 0.072, 0x263139, 0, 0, PI / 2)
          b.box(u, 0.078, v, 0.051, 0.028, 0.063, bracket)
          b.shade(u, v, 0.238, 0.238, 0.014)
        }
      }
    })
    b.shade(0, 0, width * 1.326, 1.279, 0.019)
    for (let i = 0; i < count; i++) {
      const N = i + (palette ? 20 : 0)
      const base = (i - (count - 1) * 0.5) * 0.182
      const col = palette ? shades[(i % 7) + 1][1] : dyes[i % dyes.length]
      const style = N % 5
      const jacket = style === 1 || style === 3
      const long = style === 2 || style === 3
      const L = (long ? 0.923 : 0.703) + sin(N * 2.78) * 0.044
      const phi = N * 2.267
      const skew = 0.016 * sin(phi)
      b.at(base, 1.735, 0.015 * sin(phi), 1.544 + 0.06 * sin(i * 0.717), () => {
        // Wire hook ends above the beech shoulders.
        let a = 0.83
        for (let j = 0; j < 7; j++) {
          const e = a + 3.816 / 7
          b.rod(
            0.036 * cos(a),
            0.158 + 0.036 * sin(a),
            0,
            0.036 * cos(e),
            0.158 + 0.036 * sin(e),
            0,
            0.0033,
            0x646b66,
          )
          a = e
        }
        b.rod(0.036 * cos(a), 0.158 + 0.036 * sin(a), 0, 0, -0.016, 0, 0.0033, 0x77736e)
        for (const side of [-1, 1]) {
          b.rod(0, -0.015, 0, side * 0.063, -0.036, 0, 0.011, 0xaa825b)
          b.rod(0.063 * side, -0.036, 0, side * 0.198, -0.167, 0, 0.01, 0xac8956)
        }
        // A changing cross-section twists the folds without twisting the hanger.
        function bodice(a, t, s, c) {
          const theta = phi + 0.217 * cos(t * 6.1) + t * 0.271
          const fold = sin(a * 7 + theta) + 0.466 * cos(a * 13 - phi + t * 1.85)
          const inset = Math.min(1, t / 0.115)
          const width = 0.085 + inset * (0.149 + 0.01 * cos(t * 5.6) - 0.021 * sin(PI * t))
          const depth = (0.048 + 0.011 * t + 0.006 * cos(PI * 3 * t)) * (0.85 + 0.152 * inset)
          const x = s * (width + 0.0041 * fold) + t * t * skew
          const z = c * (depth + fold * (0.0048 + t * 0.0067)) - 0.009 * t * sin(phi + t * 5.98)
          const y =
            0.016 -
            t * L -
            0.029 * abs(s) * (1 - t) -
            0.049 * inset * (1 - t) * abs(s) +
            t * t * (0.008 * cos(5 * a) + 0.009 * sin(phi + a))
          const light = 0.788 + 0.089 * fold + 0.073 * cos(2.4 * phi + a) + 0.074 * cos(24 * t + 3 * a)
          return [x, y, z, light]
        }
        sweep(b, col, 13, 32, bodice)
        sweep(b, col, 2, 32, (a, t, s, c) => {
          const [x, y, z, v] = bodice(a, 0.965 + t * 0.035, s, c)
          return [x * 1.004, y - 0.0014, z + 0.0013 * c, v * (t === 0.5 ? 0.71 : 0.968)]
        })
        sweep(b, col, 3, 20, (a, t, s, c) => [
          s * (0.079 + 0.016 * t),
          0.039 - 0.078 * t - (jacket ? 0.016 : 0.031) * Math.max(0, c),
          c * (0.047 + 0.012 * t),
          0.519 + 0.443 * t,
          style === 2 ? 0.135 : 0,
        ])
        for (const side of [-1, 1]) {
          const short = style === 0 || style === 4
          const len = short ? 0.256 : 0.58
          function sleeve(a, t, s, c) {
            const ridge = 0.0043 * sin(5 * a - 13 * t + phi) + 0.004 * cos(4 * a + 24 * t)
            const ease = 0.057 + 0.009 * cos(6 * t) + ridge - 0.019 * t
            const x = side * (0.178 + 0.072 * Math.sin(t * 2.23) + t * 0.016) + s * ease
            const z = c * (0.048 + ridge - 0.008 * t) - t * 0.032 + 0.007 * cos(phi + t * 5 + side)
            return [
              x,
              -0.085 - t * len - 0.027 * s * side * (1 - t) - 0.009 * cos(2 * a),
              z,
              0.745 + ridge * 15 + 0.078 * cos(9 * t + a),
            ]
          }
          sweep(b, col, short ? 5 : 10, 12, sleeve)
          sweep(b, col, 2, 12, (a, t, s, c) => {
            const [x, y, z, v] = sleeve(a, 0.928 + t * 0.072, s, c)
            return [x + 0.0014 * s, y - 0.002, z + 0.001 * c, v * (0.66 + 0.163 * t)]
          })
        }
        if (jacket) {
          panel(b, 0x313636, 16, (t, u) => {
            const [x, y, z] = bodice(0, t, 0, 1)
            return [x + (u - 0.5) * 0.009, y, z + 0.003, 0.888 + u * 0.249]
          })
          panel(b, 0xb4b6ae, 2, (t, u) => [
            (u - 0.5) * 0.013,
            0.004 - 0.056 * t,
            0.067 - 0.006 * t,
            0.53 + 0.32 * u,
          ])
        }
        // Printed woven size patch and a folded side tab.
        const [px, py, pz] = bodice(0.305, 0.195, 0.442, 0.97)
        b.box(px, py, pz + 0.003, 0.057, 0.021, 0.003, style % 2 ? 0xe8e7e4 : 0x41463e)
        b.box(px - 0.003, py + 0.001, pz + 0.005, 0.039, 0.004, 0.002, style % 2 ? 0x50504c : 0xe3e5e2)
        if (i % 3 === 1) b.box(-0.225, -L + 0.038, 0.009, 0.028, 0.046, 0.027, 0xe1d7b7, 0, 0.15, -0.086)
      })
    }
  })
  finish(b)
}
