// Rounded covers with real rear profiles. Coordinates are millimetres until
// the single vertex buffer is packed. One draw covers the entire collection.
import { T, V } from './kit.js'
import { display, rails } from './archive-wall.js'
const half = Math.PI * 0.5
const frost = 0xcdd0d0
function modelMaterial() {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.18,
    envMapIntensity: 0.44,
  })
  mat.onBeforeCompile = (shader) => {
    const both = 'varying vec3 vWallPoint; varying vec2 vEnamel;\n'
    shader.vertexShader =
      both +
      'attribute vec2 finishKey;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vWallPoint=position; vEnamel=finishKey;',
      )
    shader.fragmentShader =
      both +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=vEnamel.x;',
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\n metalnessFactor=vEnamel.y;',
        )
        .replace(
          '#include <opaque_fragment>',
          `
    // An analytic reflection of the windows across the aisle. Intersect
    // the ray with a plane fixed to the wall so it moves during a rack shot.
    vec3 backRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec3 ray=vec3(backRay.z,backRay.y,-backRay.x);
    float travel=(1.89-vWallPoint.z)/max(.01,ray.z);
    vec2 where=vWallPoint.xy+travel*ray.xy;
    float blur=.003+pow(vEnamel.x,2.)*(.85+travel*.63);
    vec2 edge=abs(where-vec2(-.87,2.17))-vec2(.868,.675);
    vec2 band=smoothstep(-vec2(blur),vec2(blur),-edge);
    float bar=abs(fract((where.x+.14)*2.304)-.5);
    float gap=smoothstep(.018,.054+blur*.46,bar);
    float film=band.x*band.y*mix(1.,gap,1.-smoothstep(.064,.39,blur));
    float mullion=1.-smoothstep(.009,.033+blur,abs(where.y-2.03));
    float line=1.-smoothstep(.004,.047+blur,abs(where.x*.93-where.y*.16+.951));
    float gloss=1.-smoothstep(.145,.41,vEnamel.x);
    float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    outgoingLight+=smoothstep(.04,.41,ray.z)*vec3(.815,.907,1.)*
     ((.018+.051*gloss+.17*grazing)*film*(1.-.68*mullion)+.16*gloss*line*band.y);
    #include <opaque_fragment>`,
        )
  }
  return mat
}
const cases = {
  twoTone: [0.346, 0.51],
  convex: [0.168, 0.08],
  glass: [0.129, 0.123],
  bands: [0.393, 0.408],
  single: [0.188, 0.096],
  pair: [0.215, 0.123],
  array: [0.31, 0.28],
}
export function handsetGeometry(items = display) {
  const pos = [],
    colors = [],
    polish = [],
    index = []
  const spans = []
  const color = new T.Color(),
    point = V(),
    matrix = new T.Matrix4()
  const vertex = (x, y, z, tone, finish) => {
    const id = pos.length / 3
    point.set(x, y, z).applyMatrix4(matrix).multiplyScalar(0.001)
    pos.push(point.x, point.y, point.z)
    color.set(tone)
    colors.push(color.r, color.g, color.b)
    polish.push(finish[0], finish[1])
    return id
  }
  for (const { serial, x, y, w, h, d, r, lean, yaw, style, paint, band } of items) {
    const first = pos.length / 3
    const { sx, sy, sz } = centreAt({ x, y, h, d, lean, yaw, w })
    matrix.makeRotationFromEuler(new T.Euler(-lean, yaw, 0, 'YXZ')).setPosition(sx, sy, sz)
    const finish = cases[style],
      curved = style === 'twoTone' || style === 'convex'
    const n = serial <= 7 ? 7 : 3
    function loop(z, inset, tone, shine) {
      const vertices = []
      const curve = Math.max(0.46, r - inset)
      for (let k = 0; k < 4; k++) {
        const ax = (w * 0.5 - inset - curve) * (k === 0 || k === 3 ? 1 : -1)
        const ay = k <= 1 ? h - curve - inset : curve + inset
        for (let j = 0; j <= n; j++) {
          const phase = (k + j / n) * half
          vertices.push(vertex(ax + curve * Math.cos(phase), ay + curve * Math.sin(phase), z, tone, shine))
        }
      }
      return vertices
    }
    function join(A, B) {
      for (let j = 0; j < A.length; j++) {
        const i = (j + 1) % A.length
        index.push(A[j], A[i], B[j], B[j], A[i], B[i])
      }
    }
    function cap(loop, mid, back) {
      for (let j = 0; j < loop.length; j++) {
        const a = loop[j],
          b = loop[(j + 1) % loop.length]
        if (back) index.push(mid, b, a)
        else index.push(mid, a, b)
      }
    }
    const metal = [0.254, 0.741],
      edge = style === 'glass' || style === 'twoTone' ? 0xb6babd : style === 'convex' ? 0x656668 : paint
    const start = loop(-d / 2, 0.874, 0x12151a, metal)
    cap(start, vertex(0, h * 0.5, -d / 2, 0x141518, metal), true)
    let shell = loop(-d * 0.343, 0, edge, metal)
    join(start, shell)
    const margin = curved ? 0.031 : 0.246
    const waist = loop(d * margin, 0.037, edge, metal)
    join(shell, waist)
    const body = loop(d * margin + 0.039, 0.086, paint, finish)
    join(waist, body)
    shell = body
    const section = curved
      ? [
          [0.251, 0.881],
          [0.38, 2.277],
          [0.455, 4.327],
          [0.486, 6.002],
        ]
      : [
          [0.378, 0.181],
          [0.461, 0.575],
          [0.489, 1.151],
        ]
    for (const [zz, slide] of section) {
      const rim = loop(d * zz, slide, paint, finish)
      join(shell, rim)
      shell = rim
    }
    cap(shell, vertex(0, h * 0.5, d * 0.5, paint, finish), false)
    spans.push({ first, count: pos.length / 3 - first, serial })
  }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('finishKey', new T.Float32BufferAttribute(polish, 2))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.userData.ranges = spans
  return g
}
export function centreAt({ x, y, h, d, lean, yaw, w }) {
  const arm = h * Math.sin(lean) + 0.5 * d * Math.cos(lean)
  const sz = 28 + Math.abs(w * 0.5 * Math.sin(yaw)) + arm * Math.cos(yaw)
  return { sx: x, sy: y + 3 + d * 0.343 * Math.sin(lean), sz }
}

// Every camera has a recessed entrance pupil. The two bright specks sit
// on the cover glass, not in a paint texture on the back of the phone.
function lens(b, x, y, z, size, flash = false) {
  const rim = flash ? 0x908773 : 0x424646
  b.metal(() => b.cyl(x, y, z, size, 1.06, size, rim, 0, half))
  b.cyl(x, y, z + 0.562, size * 0.854, 0.276, size * 0.854, flash ? 0xece5da : 0x0c1017, 0, half)
  b.gloss(() =>
    b.cyl(x, y, z + 0.721, size * 0.586, 0.291, size * 0.586, flash ? 0xfff2cf : 0x142133, 0, half),
  )
  if (!flash) {
    b.cyl(x, y, z + 0.894, size * 0.363, 0.1, size * 0.363, 0x080b11, 0, half)
    b.ball(x - 0.16 * size, y + 0.169 * size, z + 0.936, 0.12 * size, 0.068 * size, 0.268, 0x9aacba)
  }
}
function hardware(b, p) {
  const { serial, w, h, d, yaw, lean, style, paint, band } = p
  const { sx, sy, sz } = centreAt(p)
  const top = serial <= 7
  const dark = [
    0x1c1d20, 0x1b1d22, 0x111315, 0x151618, 0x13151a, 0x181b22, 0x282b32, 0x303e37, 0x343337,
  ].includes(paint)
  const trim = dark ? 0xa8afb4 : 0x656c74
  const z = d * 0.5
  b.shade(sx, sz, w * 1.77, 57, p.y + 3.16, yaw)
  b.at(
    sx,
    sy,
    sz,
    yaw,
    () => {
      const left = -w / 2
      if (style === 'twoTone') {
        // On this handset the cap is part of the enclosure. Its bottom line
        // moves with the phone and stays behind the folded rail at every angle.
        b.gloss(() => {
          b.round(0, 12, z - 1.69, w - 0.847, 22.944, 4.611, band)
          b.box(0, 21.35, z + 0.154, w - 2.25, 4.671, 0.795, band)
        })
        b.box(0, 23.479, z + 0.57, w - 1.621, 0.312, 0.312, 0x4b4a43)
      }
      if (style === 'bands') {
        for (const s of [-1, 1]) {
          const a = s === 1 ? h - 10.45 : 11.37
          b.box(0, a, z + 0.069, w - 1.615, 1.48, 0.361, band)
          for (const dx of [-1, 1]) b.box(dx * (w * 0.5 - 0.21), a, 0, 0.64, 1.48, d * 0.855, band)
        }
      }
      if (style === 'array' || style === 'pair') {
        const large = style === 'array',
          cx = left + 20,
          cy = h - 20
        const bezel = dark ? 0x383b40 : 0xbebdc0
        b.round(cx, cy, z + 0.949, 34.16, 34.13, 2.46, bezel)
        const sensors = large
          ? [
              [-7.7, 7.8],
              [-7.7, -7.8],
              [6.8, 0],
            ]
          : [
              [-7.2, 7.1],
              [7.2, -7.1],
            ]
        for (const [dx, dy] of sensors) lens(b, cx + dx, cy + dy, z + 2.745, 13.244)
        lens(b, cx + 7, cy + 10, z + 2.351, 4.02, true)
        if (large) b.cyl(cx + 7, cy - 10, z + 2.38, 5.7, 0.637, 5.7, 0x34363a, 0, half)
      } else {
        const x = left + (style === 'glass' ? 8.76 : 9.745),
          a = h - (style === 'bands' ? 5.75 : 8.869)
        lens(b, x, a, z + (style === 'convex' ? -0.177 : 0.061), style === 'twoTone' ? 5.94 : 7.353)
        if (style === 'glass' || style === 'single' || style === 'bands')
          lens(b, x + 9.718, a, z + 0.101, 3.74, true)
      }
      // Small, original diaphragm motif and tiny laser-etched identifying
      // marks retain the scale without reproducing a maker's badge.
      const insignia = dark ? 0xa6a9ad : 0x494b50
      b.metal(() => {
        b.put('hoop', 0, h * (top ? 0.735 : 0.516), z + 0.357, 12.4, 12.4, 1.591, insignia)
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * i) / 3
          b.box(
            Math.sin(a) * 3.64,
            h * (top ? 0.735 : 0.516) + Math.cos(a) * 3.64,
            z + 0.539,
            4.634,
            2.484,
            0.56,
            insignia,
            0,
            0,
            -a + 0.471,
          )
        }
      })
      if (top) {
        const ay = serial === 1 ? 36.32 : 19.21
        b.sign(
          0,
          ay,
          z + 0.544,
          26.83,
          12.55,
          0,
          (g, W, H) => {
            g.fillStyle = dark ? '#aeb4b8' : '#6e7177'
            g.textAlign = 'center'
            g.font = '500 ' + Math.round(0.343 * H) + 'px sans-serif'
            g.fillText('Studio ' + ('0' + serial).slice(-2), W * 0.5, H * 0.327)
            for (let j = 0; j < 3; j++)
              for (let n = 0; n < 26; n++)
                if ((serial * 7 + n * 13 + j * 2) % 19 > 3)
                  g.fillRect(((n + 1) * W) / 28, (0.567 + 0.114 * j) * H, W / 31, H * 0.038)
          },
          { key: 'rail-' + serial, res: 161, basic: false },
        )
      }
      const side = serial === 1 ? 0x3a3b3d : trim
      for (let i = 0; i < 2; i++)
        b.round(w * 0.5 - 0.274, h * (0.723 - 0.086 * i), 0, 1.551, 7.792, 2.147, side)
      b.round(-w * 0.5 + 0.147, h * 0.734, 0, 1.279, 12.688, 2.122, side)
      if (top) {
        for (let i = -2; i <= 2; i++) b.cyl(18 + 2.646 * i, 0.031, 0, 1.27, 0.302, 1.27, 0x333439)
        b.round(0, 0.047, 0, 10.128, 0.24, 3.134, 0x151b20)
      }
    },
    1,
    -lean,
  )
}

function rail(b, { x, y, width }) {
  const u = width * 0.5
  b.at(x, y, 0, 0, () => {
    b.box(0, 118, 17, width, 236, 7, 0x757775)
    b.metal(() => {
      b.box(0, 120.5, 22.8, width - 1.752, 238, 5.97, frost)
      b.box(0, -2.5, 46, width, 11, 64, 0xbcc0be)
      b.cyl(0, -6, 76, 16.677, width + 1.56, 16.677, 0xadb2b4, 0, 0, half)
      b.cyl(0, 238.272, 23.883, 6.684, width, 6.684, 0xc1c4c3, 0, 0, half)
      for (const s of [-1, 1]) {
        b.cyl(s * (u - 7), 240.67, 23, 17, 18.639, 17, 0x858482, 0, half)
        b.cyl(s * (u - 7), 240.67, 33.18, 13.58, 3.73, 13.58, 0xc5c4bd, 0, half)
        b.box(s * (u - 7), 240.67, 35.162, 5.472, 0.979, 0.529, 0x5f5d5a, 0, 0, -0.32 * s)
      }
    })
    b.box(0, 3.06, 30, width, 1.11, 7.104, 0x929590)
    b.box(0, -9.454, 48, width - 4.767, 8.124, 56, 0x888c90)
    b.box(0, -15.107, 35, width - 4.4, 4.987, 41, 0x696b6d)
    b.box(0, 1.433, 75, width - 3.3, 2.04, 3, 0x74787a)
    // Slight dark contact strip under the rolled edge against the plaster.
    b.box(0, -11.347, 14.037, width - 20, 17.306, 2.42, 0xaaa9a5)
  })
}
export function pocketWall(b) {
  const shell = b.mesh(handsetGeometry(), modelMaterial())
  shell.name = '旧手机 · 金属与玻璃'
  b.at(
    0,
    0,
    0,
    0,
    () => {
      for (const r of rails) rail(b, r)
      for (const { x, y, width } of rails) {
        if (!rails.some((q) => q.y === y && q.x < x)) {
          const end = Math.max(...rails.filter((q) => q.y === y).map((q) => q.x + q.width * 0.5))
          const start = x - width * 0.5
          b.metal(() =>
            b.cyl(
              (end + start) * 0.5,
              y + 236.67,
              18.89,
              10.783,
              end - start + 139,
              10.783,
              0x858a8d,
              0,
              0,
              half,
            ),
          )
        }
      }
      for (const p of display) hardware(b, p)
      // Gang plate at the left of the second shelf.
      b.round(-1390, 1261, 17, 158, 83, 8.1, 0xd2d2ca)
      for (const x of [-1428, -1351]) {
        b.round(x, 1261, 22.43, 74, 76, 4, 0xe2e0da)
        b.box(x, 1266, 24.62, 3.94, 8.088, 2.005, 0x424344)
        for (const s of [-1, 1])
          b.box(x + 9.825 * s, 1253, 24.71, 3.961, 8.126, 2.004, 0x3e4144, 0, 0, s * 0.438)
      }
    },
    0.001,
  )
}
