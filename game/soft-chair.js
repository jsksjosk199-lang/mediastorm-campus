import { T, PI, TAU, random, clamp } from './kit.js'

// Short ribs follow the cuts of the fabric. The pattern is a pair of small
// tileable albedo and tangent-space normal maps, with mip levels on both.
let textile
function cord() {
  if (textile) return textile
  const n = 128
  const dye = new Uint8Array(n * n * 4)
  const bump = new Uint8Array(n * n * 4)
  const rand = random(2871)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const at = 4 * (j * n + i)
      const grain = rand() - 0.5
      const t =
        TAU * ((i * 8) / n + 0.011 * Math.sin((j * TAU * 7) / n) + 0.005 * Math.cos((j * TAU * 13) / n))
      const w = 0.5 - 0.5 * Math.cos(t)
      const groove = Math.pow(1 - w, 3.65)
      const thread = Math.sin(((j * 31 + i) * TAU) / n)
      const value = Math.round(237 - 76 * groove + 7 * thread + 22 * grain)
      dye[at] = dye[at + 1] = dye[at + 2] = Math.max(0, Math.min(255, value))
      dye[at + 3] = 255
      const x = -0.69 * Math.sin(t) * (0.73 + 0.27 * Math.cos(t)) + 0.089 * grain
      const y = 0.14 * thread + 0.07 * grain
      const z = 1 / Math.sqrt(1 + x * x + y * y)
      bump[at] = 127 + 127 * x * z
      bump[at + 1] = 127 + 127 * y * z
      bump[at + 2] = 127 + 127 * z
      bump[at + 3] = 255
    }
  function weave(bytes) {
    const tex = new T.DataTexture(bytes, n, n, T.RGBAFormat)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.repeat.set(20, 4)
    tex.anisotropy = 4
    tex.generateMipmaps = true
    tex.needsUpdate = true
    return tex
  }
  textile = new T.MeshStandardMaterial({
    color: 0xcfc7ba,
    vertexColors: true,
    map: weave(dye),
    normalMap: weave(bump),
    normalScale: new T.Vector2(0.483, 0.435),
    roughness: 0.93,
    metalness: 0,
  })
  return textile
}

// Rings go from the flat underside up the belly and back into the hollow.
// The seat and the high corner are in one piece. The polar axis bends
// towards the wall as the panels gather at the top.
const pattern = [
  [0.016, 0.005, 0, 0],
  [0.294, 0.004, 0, 0],
  [0.429, 0.015, 0.001, 0],
  [0.508, 0.076, 0.004, 0.003],
  [0.538, 0.175, 0.011, 0.009],
  [0.511, 0.288, 0.032, 0.02],
  [0.453, 0.382, 0.081, 0.044],
  [0.377, 0.454, 0.13, 0.071],
  [0.308, 0.488, 0.173, 0.107],
  [0.219, 0.459, 0.157, 0.099],
  [0.13, 0.407, 0.101, 0.057],
  [0.046, 0.375, 0.039, 0.022],
  [0.015, 0.372, 0, 0],
]
const sq = (x) => x * x
const gauss = (x, w) => Math.exp(-sq(x / w))
const sample = (i, u, k) => {
  const a = pattern[Math.max(0, i - 1)][k],
    b = pattern[i][k]
  const c = pattern[i + 1][k],
    d = pattern[Math.min(i + 2, pattern.length - 1)][k]
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
const sides = 72,
  bands = (pattern.length - 1) * 3
function build(style, weight, yaw) {
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const pos = [],
    tex = [],
    colour = [],
    idx = []
  const tone = [0.966, 1.374, 1.36, 1.04][style]
  const phase = 0.837 * style
  for (let ring = 0; ring <= bands; ring++) {
    const s = ring / 3,
      i = Math.min(pattern.length - 2, Math.floor(s)),
      t = s - i
    const r = sample(i, t, 0),
      h = sample(i, t, 1),
      rise = sample(i, t, 2),
      fall = sample(i, t, 3) * (1 - 0.81 / (1 + 12.5 * r))
    for (let k = 0; k <= sides; k++) {
      let u = k / sides
      const a = u * TAU,
        c = Math.cos(a),
        f = Math.sin(a)
      const back = Math.pow(0.5 - 0.5 * f, 1.4)
      const side = 1 - f * f
      const near = gauss(s - 7.8, 2.1)
      const pull = gauss(s - 8.34, 1.08) * gauss(Math.sin(0.5 * (a + 1.93 + phase * 0.21)), 0.371)
      const sag = gauss(s - 10, 2.22)
      const tension = gauss(s - 5.3, 3.42)
      const wave = a + 0.16 * Math.sin(a * 2.0 + phase) + 0.092 * s
      const wrinkle = Math.cos(12 * wave + phase + 0.28 * Math.sin(3 * a - s))
      const crease = gauss(Math.sin(4 * wave + phase + 0.13 * s), 0.356)
      const fold = gauss(Math.sin(a * 3 - 0.31 * s + 0.244 * Math.sin(3 * a + s) + phase), 0.289)
      const panel = Math.pow(Math.cos(4 * a), 48)
      const squeeze = weight * (0.51 + f * 0.17)
      const seam = 0.008 * wrinkle - 0.014 * crease - 0.007 * fold - 0.0031 * panel
      const radius =
        r *
          (1 +
            0.046 * Math.cos(3 * a + 0.23 * s + phase) +
            0.017 * Math.sin(5 * a - 0.5 * s) -
            squeeze * 0.18 * sag +
            0.136 * weight * gauss(s - 4.19, 2.35)) +
        seam * tension * clamp(r * 4, 0, 1)
      const sidePinch = gauss(s - 7.12, 1.15) * gauss(Math.sin((a - 2.929 + 0.22 * s) * 0.5), 0.32)
      const dent = 0.45 * fold + 0.37 * crease
      const x = radius * c - 0.046 * pull - 0.052 * near + 0.045 * sidePinch + 0.045 * fall * c
      const z =
        radius * 0.791 * f -
        fall -
        0.047 * pull -
        0.018 * back * near * clamp(r * 6, 0, 1) +
        0.035 * weight * gauss(s - 5, 2.9)
      let y = h - rise * f + 0.076 * near * side + 0.108 * pull - 0.016 * near * dent
      y +=
        tension *
        (0.013 * Math.sin(8 * a + 0.41 * s + 0.34 * phase) -
          0.0095 * crease +
          0.009 * Math.sin(3.05 * s + 3 * a))
      y += 0.0095 * near * wrinkle - 0.037 * sidePinch - 0.051 * sag
      y -=
        weight *
        (0.184 * gauss(s - 10.31, 3.2) +
          0.106 * near * (1 - back) -
          0.026 * back * near +
          0.017 * gauss(s - 5, 1.21))
      const polar = clamp(Math.min(ring, bands - ring) / 4, 0, 1)
      if (polar < 1) {
        y = h + (y - h) * polar - (ring > bands / 2 ? (1 - polar) * (0.046 + 0.184 * weight) : 0)
      }
      // The first chair is pinched between the wall and the rim of the step.
      // Keep the same footprint while the loose fill moves out to the sides.
      let ambient = 1
      if (style === 0) {
        const span = x * 1.242,
          depth = z * 0.948
        const px = (span * cos + depth * sin) * 1.299
        const pz = (-span * sin + depth * cos) * 0.783
        const width = px / 0.311,
          length = (pz - 0.087) / 0.222
        // A broad, shallow saddle supports the hips. Keep a rumpled lip
        // outside the contact patch and a smooth bed under the trousers.
        const bed = Math.exp(-(width ** 4) - length ** 4) * weight * clamp((s - 5.1) * 0.6, 0, 1)
        const height = y * 0.86
        const support = 0.214 + 0.059 * width * width - 0.02 * length + 0.009 * length * length
        // Off-centre fill and a gathered seam rotate the lower rings a
        // little farther into the aisle than the back. The high corner
        // stays against the shelf as the grain bends toward the floor.
        const across = 0.64 * px + 0.769 * pz
        const along = 0.769 * px - 0.64 * pz
        const toe = gauss(height, 0.19)
        const taper = gauss(height - 0.104, 0.278)
        const belly = gauss(height - 0.306, 0.151)
        const knot = gauss(height - 0.481, 0.062) * gauss(px + 0.597, 0.273)
        const crown = gauss(height - 0.559, 0.194)
        const spread =
          across * (0.089 * taper + 0.085 * belly + 0.015 * crown) + 0.066 * taper * along + 0.032 * knot
        const turn = -0.301 * taper * across - 0.042 * taper * along - 0.004 * knot - 0.006 * crown * along
        const dx = 0.64 * spread + 0.769 * turn + 0.015 * toe - 0.032 * belly
        const dz = 0.769 * spread - 0.64 * turn + 0.061 * toe - 0.039 * belly
        const dy = ((0.002 - 0.021 * px) * crown + 0.089 * px * belly) * clamp(height * 23, 0, 1)
        const rest = 1 - weight
        // The seam tucks back into the high loose corner. A shallower
        // channel curls around the front panel, clear of the knee line.
        const tuck = gauss(px + 0.508, 0.149) * gauss(pz - 0.173, 0.217) * gauss(height - 0.463, 0.059)
        const gather =
          gauss(px + 0.201, 0.355) * gauss(pz - 0.208, 0.131) * gauss(height - 0.385 - 0.091 * px, 0.037)
        pos.push(
          px + (dx + 0.012 * tuck) * rest,
          Math.max(0.001, height + dy * rest + bed * (support - height)),
          pz + (dz - 0.019 * tuck - 0.013 * gather) * rest,
        )
        ambient =
          1 +
          0.42 * gauss(px + 0.51, 0.331) * gauss(height - 0.293, 0.303) -
          (0.405 * knot + 0.29 * tuck + 0.242 * gather) * rest -
          weight *
            clamp((s - 3.76) * 0.515, 0, 1) *
            (0.7 * gauss(width, 1.143) * gauss(length, 1.223) +
              0.25 * gauss(width, 1.065) * gauss(length - 1.07, 0.67))
      } else if (style === 1 || style === 2) {
        // The two spare seats are propped on their backs. Gravity pushes
        // the toe forward. Keep the inside edges resting on the platform.
        const toe = clamp((z + 0.481) / 0.934, 0, 1)
        const ridge = clamp((y - 0.093) / 0.491, 0, 1)
        pos.push(x * 0.946, Math.max(0.001, y * (1.225 - 0.651 * toe)), z * 1.09 - 0.077 * ridge)
      } else pos.push(x, Math.max(0.001, y), z)
      tex.push(
        u -
          0.081 * (s / 12) +
          0.054 * Math.sin(a + 1) * near +
          0.043 * pull +
          0.013 * gauss(s - 6.62, 1.25) * Math.cos(3 * a),
        ring / bands + 0.018 * near * Math.cos(a) + 0.013 * panel,
      )
      const light =
        tone *
        ambient *
        (1 -
          0.229 * gauss(y, 0.062) -
          0.176 * sag -
          0.19 * tension * dent -
          0.14 * panel * near -
          0.071 * back +
          0.037 * Math.cos(3 * a + phase))
      colour.push(light, light, light)
      if (ring !== bands && k !== sides) {
        const a0 = ring * (sides + 1) + k,
          b = a0 + sides + 1
        idx.push(a0, b, a0 + 1, b, b + 1, a0 + 1)
      }
    }
  }
  if (weight > 0) {
    // Redistribute the fill below the rear rim before calculating normals.
    // The seat's contact bed and the footprint stay untouched.
    for (let pass = 0; pass < 3; pass++) {
      const old = pos.slice()
      const stride = 3 * (sides + 1)
      for (let ring = 20; ring <= 26; ring++) {
        const factor = 0.207 * gauss(ring - 23, 2.44) * weight
        for (let k = ring * stride; k < (ring + 1) * stride; k++) {
          pos[k] += factor * (old[k - stride] + old[k + stride] - 2 * old[k])
        }
      }
    }
  }
  // Close the small end rings; keep texture seams on the underside.
  const apex = bands * (sides + 1)
  const c0 = pos.length / 3
  for (const start of [0, apex]) {
    const center = [0, 0, 0]
    for (let j = 0; j < sides; j++)
      for (let d = 0; d < 3; d++) center[d] += pos[(start + j) * 3 + d] / sides
    pos.push(...center)
    colour.push(0.58, 0.58, 0.58)
    tex.push(0.5, start ? 1 : 0)
  }
  for (let i = 0; i < sides; i++) idx.push(c0, i, i + 1, c0 + 1, apex + i + 1, apex + i)
  const geo = new T.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  // At a tight corduroy fold one side may have much bigger triangles.
  // Weight normals by the angle at each vertex rather than by face area.
  const index = geo.index.array
  const coords = geo.attributes.position
  const weighted = new T.BufferAttribute(new Float32Array(coords.count * 3), 3)
  const pts = Array.from({ length: coords.count }, (_, i) => new T.Vector3().fromBufferAttribute(coords, i))
  const edge1 = new T.Vector3(),
    edge2 = new T.Vector3(),
    face = new T.Vector3()
  for (let i = 0; i < index.length; i += 3) {
    for (let corner = 0; corner < 3; corner++) {
      const a = index[i + corner],
        b = index[i + ((corner + 1) % 3)],
        c = index[i + ((corner + 2) % 3)]
      edge1.subVectors(pts[b], pts[a])
      edge2.subVectors(pts[c], pts[a])
      const angle = edge1.angleTo(edge2)
      face.crossVectors(edge1, edge2).normalize().multiplyScalar(angle)
      weighted.setXYZ(a, weighted.getX(a) + face.x, weighted.getY(a) + face.y, weighted.getZ(a) + face.z)
    }
  }
  geo.setAttribute('normal', weighted)
  geo.normalizeNormals()
  const n = geo.getAttribute('normal'),
    w = new T.Vector3(),
    v = new T.Vector3()
  for (let j = 0; j <= bands; j++) {
    const p = j * (sides + 1)
    if (j === 0 || j === bands) {
      for (let i = 0; i <= sides; i++) n.setXYZ(p + i, 0, j ? 1 : -1, 0)
    } else {
      w.fromBufferAttribute(n, p)
        .add(v.fromBufferAttribute(n, p + sides))
        .normalize()
      for (const i of [p, p + sides]) n.setXYZ(i, w.x, w.y, w.z)
    }
  }
  return geo
}
export function softChair(b, x, y, z, yaw, style, scale = 1) {
  const geo = build(style, 0, yaw)
  if (style === 0) {
    const loaded = build(style, 1, yaw)
    geo.morphAttributes.position = [loaded.getAttribute('position')]
    geo.morphAttributes.normal = [loaded.getAttribute('normal')]
    geo.morphAttributes.color = [loaded.getAttribute('color')]
    geo.morphTargetsRelative = false
  }
  const body = new T.Mesh(geo, cord())
  body.name = style === 0 ? 'Corduroy seat' : 'Corduroy cushion'
  body.receiveShadow = body.castShadow = true
  if (style === 0) body.userData.noBake = true
  body.position.set(x, y, z)
  body.rotation.y = style === 0 ? 0 : yaw
  if (style === 0) body.scale.setScalar(scale)
  else body.scale.set(scale, scale * (style === 1 ? 0.834 : 0.905), scale)
  b.add(body)
  b.shade(x, z, (style === 0 ? 1.999 : 1.39) * scale, 1.177 * scale, y + 0.008, style === 0 ? 0.149 : yaw)
  b.shade(x, z, (style === 0 ? 1.695 : 1.12) * scale, 0.98 * scale, y + 0.009, style === 0 ? 0.149 : yaw)
  return body
}
