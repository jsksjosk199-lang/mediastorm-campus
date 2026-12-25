import { T, canvas, texture, random, TAU } from './kit.js'
import { steel, aluminium, graphite } from './materials.js'

// The bar cart is a close-up location. Use a few indexed surfaces of revolution
// per material instead of one draw call for every neck, label, stem and glass.
class Band {
  p = []
  uv = []
  rgb = []
  index = []
  turn(x, y, z, profile, tint, segments = 18, arc = TAU, heading = 0, cell = -1) {
    const c = new T.Color(tint)
    const base = this.p.length / 3,
      n = profile.length
    for (let i = 0; i <= segments; i++) {
      const u = i / segments,
        a = heading + (u - 0.5) * arc
      for (let j = 0; j < n; j++) {
        const [r, h, v = 1] = profile[j]
        this.p.push(x + r * Math.sin(a), y + h, z + r * Math.cos(a))
        this.rgb.push(c.r * v, c.g * v, c.b * v)
        this.uv.push(
          cell < 0 ? u : ((cell % 4) + 0.012 + 0.976 * u) / 4,
          cell < 0 ? j / (n - 1) : 1 - (Math.floor(cell / 4) + 0.984 - (0.968 * j) / (n - 1)) / 2,
        )
        if (i > 0 && j > 0) {
          const k = base + i * n + j
          this.index.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
        }
      }
    }
  }
  finish(b, mat) {
    const g = new T.BufferGeometry()
    for (const [k, v, a] of [
      ['position', this.p, 3],
      ['uv', this.uv, 2],
      ['color', this.rgb, 3],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(v, a))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return b.mesh(g, mat, false)
  }
}

// Bright linear luminaires and the run of windows across the sunken lounge.
// These glints follow the reflection vector, including on the rounded heels.
function enamel(clear = false) {
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: clear ? 0.08 : 0.146,
    metalness: 0.131,
    envMapIntensity: 0.483,
    transparent: clear,
    opacity: clear ? 0.27 : 1,
    depthWrite: !clear,
    side: clear ? T.DoubleSide : T.FrontSide,
  })
  mat.forceSinglePass = true
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
   vec3 eyeDir=normalize(vViewPosition);
   vec3 ray=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
   float rim=pow(1.-abs(dot(normal,eyeDir)),3.);
   vec2 lid=ray.xz/max(.16,ray.y);
   float strip=(1.-smoothstep(.016,.086,abs(lid.y-.23)))*smoothstep(.17,.6,ray.y);
   float bars=(1.-smoothstep(.032,.159,abs(fract(ray.x*2.+.712)-.5)))*smoothstep(.13,.61,ray.z)*smoothstep(-.15,.025,ray.y)*(1.-smoothstep(.28,.55,ray.y));
   float right=1.-smoothstep(.014,.068,abs(ray.x-.7)+max(.0,abs(ray.y)-.245));
   float lit=(bars*.91+right*.41+strip*1.52)*(.43+rim*.9);
   outgoingLight+=vec3(.968,.992,1.)*(lit+.26*rim);
   #include <opaque_fragment>
   #ifdef OPAQUE
   #else
    gl_FragColor.a=clamp(opacity+.55*rim+lit*.44,.1,.916);
   #endif
   `,
    )
  }
  mat.customProgramCacheKey = () => 'lounge:glassware-v1'
  return mat
}
const tints = [0x15282b, 0x708374, 0xd4d8d1, 0x0a2489, 0x771e09, 0x6a3311, 0x332320, 0x1c3025]
function wrappers() {
  const icon = ['GROVE', 'PLUM', 'LIME', 'AZURE', 'HONEY', 'QUAY', 'SNOW', 'MINT']
  const tex = texture(
    canvas(768, 512, (ctx) => {
      for (let i = 0; i < 8; i++) {
        ctx.save()
        ctx.translate((i % 4) * 192, Math.floor(i / 4) * 256)
        const dark = i === 0 || i === 3 || i === 6
        const ink = dark ? '#d6ba77' : '#382c24'
        ctx.fillStyle = [
          '#2d4033',
          '#f3dfc2',
          '#f6efcd',
          '#163279',
          '#efe0d3',
          '#e9dec6',
          '#5c3444',
          '#faf2e1',
        ][i]
        ctx.fillRect(0, 0, 192, 256)
        ctx.strokeStyle = ink
        ctx.lineWidth = 3
        ctx.strokeRect(9, 10, 174, 236)
        ctx.lineWidth = 1.3
        ctx.strokeRect(13, 14, 166, 228)
        ctx.fillStyle = ink
        ctx.textAlign = 'center'
        ctx.font = 'bold 14px serif'
        ctx.fillText('S T U D I O', 96, 38)
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(96, 84, 31, 0, TAU)
        ctx.stroke()
        for (let j = 0; j < 6; j++) {
          ctx.beginPath()
          ctx.arc(96, 84, 24, ((j + 0.056) * TAU) / 6, ((j + 0.94) * TAU) / 6)
          ctx.lineTo(96, 84)
          ctx.closePath()
          ctx.fill()
        }
        ctx.font = 'bold 33px Georgia,serif'
        ctx.fillText(icon[i], 96, 159, 151)
        ctx.font = 'bold 11px Georgia,serif'
        ctx.fillText('BOTANICAL  SYRUP', 96, 183)
        ctx.fillRect(52, 195, 88, 1)
        ctx.font = '15px Georgia,serif'
        ctx.fillText('N° 0' + (i + 1), 96, 222)
        ctx.restore()
      }
    }),
  )
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map: tex,
    roughness: 0.497,
    metalness: 0.047,
    envMapIntensity: 0.225,
  })
}

export function cordials(b) {
  const jar = new Band(),
    label = new Band(),
    glass = new Band(),
    bright = new Band(),
    rand = random(285)
  function spirit(x, y, z, id, h, facing, n) {
    const r = 0.134 * h,
      neck = 0.046 * h,
      pour = id === 3 || id === 2
    const body = (pour ? 0.728 : 0.662) * h
    jar.turn(
      x,
      y,
      z,
      [
        [0.002, 0.001, 0.57],
        [r * 0.87, 0.001, 0.58],
        [r, 0.01],
        [r, body - 0.013],
        [r * 0.92, body],
        [neck * 1.211, h * 0.777],
        [neck, h * 0.83],
        [neck, h * 0.95],
        [neck * 1.23, h * 0.96],
        [neck * 1.23, h],
        [0, h],
      ],
      tints[id],
      n,
    )
    label.turn(
      x,
      y,
      z,
      [
        [r + 0.0009, h * 0.106],
        [r + 0.0009, h * (id % 3 === 2 ? 0.602 : 0.56)],
      ],
      0xffffff,
      n === 10 ? 6 : 10,
      2.395,
      facing,
      id,
    )
    if (n > 10) {
      bright.turn(
        x,
        y,
        z,
        [
          [neck * 1.05, h * 0.855],
          [neck * 1.09, h * 0.881],
          [neck * 1.26, h * 0.889],
          [neck * 1.27, h * 0.99],
          [neck * 1.16, h * 1.004],
          [0, h * 1.004],
        ],
        id === 3 ? 0x193879 : id === 2 ? 0xebdebb : id % 2 ? 0x372728 : 0x232525,
        12,
      )
      label.turn(
        x,
        y,
        z,
        [
          [neck * 1.37, h * 0.901],
          [neck * 1.37, h * 0.932],
        ],
        0xcfad65,
        13,
      )
      b.shade(x, z, r * 3.45, r * 3.45, y + 0.0017)
    }
  }
  // Stock is in small groups, with gaps at the ends. The shutter passes just
  // in front of these shelves, so the tallest closures must clear its sill.
  for (let row = 0; row < 4; row++) {
    let x = -24.68
    const y = 1.0865 + row * 0.677
    while (x < -12.31) {
      const count = 2 + Math.floor(rand() * 3)
      const id = Math.floor(rand() * 8),
        h = 0.24 + rand() * 0.114
      for (let k = 0; k < count && x < -12.12; k++) {
        spirit(x, y, 30.047 + rand() * 0.061, id, h + 0.014 * rand(), rand() * 0.82 - 0.41, 10)
        x += 0.098 + h * 0.099
      }
      x += 0.318 + rand() * 0.395
    }
  }
  const y = 1.1753
  for (let i = 0; i < 6; i++) {
    const x = -22.856 + i * 0.137
    spirit(
      x,
      y,
      33.211 + 0.019 * Math.cos(i * 3),
      i,
      [0.362, 0.349, 0.354, 0.359, 0.333, 0.34][i],
      rand() * 0.475 - 0.426,
      22,
    )
    if (i % 2 === 0) spirit(x + 0.068, y, 33.026, (i + 5) % 8, 0.324 + rand() * 0.047, -0.641, 14)
  }
  const ice = [
    [0.002, 0.001],
    [0.032, 0.001],
    [0.036, 0.004],
    [0.038, 0.018],
    [0.04, 0.091],
    [0.039, 0.094],
    [0.036, 0.094],
    [0.035, 0.092],
    [0.033, 0.017],
    [0.029, 0.014],
    [0.001, 0.014],
  ]
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++) {
      const x = -22.025 + i * 0.095,
        z = 33.23 - j * 0.112
      glass.turn(x, y, z, ice, 0xdeece8, 12)
      bright.turn(
        x,
        y,
        z,
        [
          [0.04, 0.092],
          [0.04, 0.0936],
          [0.038, 0.094],
        ],
        0xdfe3dc,
        12,
      )
      b.shade(x, z, 0.13, 0.14, y + 0.0016)
    }
  const goblet = [
    [0.001, 0.001],
    [0.043, 0.001],
    [0.043, 0.004],
    [0.031, 0.005],
    [0.007, 0.011],
    [0.004, 0.018],
    [0.004, 0.079],
    [0.012, 0.091],
    [0.024, 0.098],
    [0.042, 0.12],
    [0.05, 0.141],
    [0.05, 0.165],
    [0.043, 0.197],
    [0.04, 0.198],
  ]
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 7; i++) {
      const x = -20.944 + i * 0.126,
        z = 33.207 - j * 0.133
      glass.turn(x, y, z, goblet, 0xdbe4e3, 16)
      bright.turn(
        x,
        y,
        z,
        [
          [0.043, 0.195],
          [0.043, 0.197],
          [0.041, 0.198],
        ],
        0xf4eee5,
        16,
      )
      b.shade(x, z, 0.148, 0.137, y + 0.0013)
    }
  for (let i = 0; i < 3; i++) {
    const x = -21.443 + i * 0.141,
      z = 33.086
    bright.turn(
      x,
      y,
      z,
      [
        [0.002, 0],
        [0.037, 0],
        [0.04, 0.008],
        [0.056, 0.184],
        [0.059, 0.188],
        [0.057, 0.198],
        [0.019, 0.244],
        [0.021, 0.268],
        [0.025, 0.27],
        [0.024, 0.293],
        [0.003, 0.295],
      ],
      0xb7c0c2,
      18,
    )
    b.shade(x, z, 0.17, 0.17, y + 0.0013)
  }
  // Tap jars and ash stands.
  for (let j = 0; j < 2; j++) {
    const x = -19.834 + j * 0.44,
      z = 33.089,
      h = y + 0.164
    for (let i = 0; i < 4; i++) {
      const a = TAU * (i + 0.5) * 0.25,
        dx = Math.cos(a),
        dz = Math.sin(a)
      b.rod(x + dx * 0.201, y, z + dz * 0.201, x + dx * 0.164, h, z + dz * 0.164, 0.014, 0xbc945d)
    }
    b.cyl(x, h - 0.014, z, 0.341, 0.028, 0.342, 0xc59b67)
    glass.turn(
      x,
      h,
      z,
      [
        [0, 0.001],
        [0.116, 0.001],
        [0.134, 0.008],
        [0.14, 0.024],
        [0.14, 0.215],
        [0.131, 0.241],
        [0.089, 0.261],
        [0.089, 0.29],
        [0.094, 0.298],
        [0.083, 0.302],
        [0.083, 0.266],
      ],
      0xd3e2df,
      24,
    )
    bright.turn(
      x,
      h,
      z,
      [
        [0.1, 0.284],
        [0.1, 0.302],
        [0.09, 0.312],
        [0, 0.312],
      ],
      0xc2bfb8,
      24,
    )
    b.cyl(x, h + 0.327, z, 0.042, 0.032, 0.042, aluminium)
    b.rod(x, h + 0.06, z + 0.122, x, h + 0.06, z + 0.211, 0.014, steel)
    b.rod(x, h + 0.06, z + 0.201, x, h + 0.018, z + 0.201, 0.012, steel)
    b.pole(x, h + 0.082, z + 0.19, 0.011, 0.053, 0.011, graphite)
    b.box(x, h + 0.112, z + 0.19, 0.066, 0.009, 0.016, graphite)
    b.shade(x, z, 0.57, 0.43, y + 0.0013)
  }
  jar.finish(b, enamel())
  label.finish(b, wrappers())
  glass.finish(b, enamel(true))
  bright.finish(
    b,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.654,
      roughness: 0.15,
      envMapIntensity: 0.848,
    }),
  )
}
