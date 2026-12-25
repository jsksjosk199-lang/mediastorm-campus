import { clamp, T, random } from './kit.js'
import { eyelidEdges, finishContours } from './lids.js'
import { neckline } from './neck.js'
import { hairstyle } from './groom.js'
import { brows } from './brows.js'
import { eyes } from './cornea.js'
import { identity, spectacles, shapeFace } from './identity.js'
import { bytes, color } from './rig.js'
import data from './art/crew.json'

// Facial and hand profiles adapted from CC0 MakeHuman base / age targets.
// No face scans, reference portraits or images of employees are used.
const skins = [
  0xdca583, 0xefbe9b, 0xdea27e, 0xcb9678, 0xe0a882, 0xebb69a, 0xebb592, 0xedbe9c, 0xcf9978, 0xe8ae8f,
  0xe0ac91, 0xd19b77,
]
const inks = [
  0x211e1c, 0x262423, 0x2b2727, 0x1e1d1c, 0x3e2e24, 0x3e302c, 0x231d1d, 0x342422, 0x38373a, 0x272322,
  0x30282a, 0x242223,
]
// The lower vermilion edge and its first inner support loop. At the corners
// these overlap the upper lip vertically, so position alone cannot classify
// them. Each mask refers only to the local cropped CC0 head.
const lowerEdge = [540, 534, 535, 536, 530, 529, 523, 517, 518, 519, 446, 445]
const lowerLip = [
  new Set([...lowerEdge, 2657, 2658, 2659, 2653, 2652, 2642, 2643, 2644, 2584, 2583]),
  new Set([...lowerEdge, 2690, 2691, 2692, 2686, 2685, 2675, 2676, 2677, 2617, 2616]),
]
const clamp01 = (x) => clamp(x, 0, 1)
const sq = (x) => x * x
export function appearance(desc) {
  const style = desc.style
  const s = desc.seed ?? (style * 5 + 7) % 12
  const f = desc.f ?? [0, 5, 6, 7].includes(style)
  const rng = random((s + 3) * 45601 + style * 139)
  const cheek = (f ? 0.954 : 0.953) + rng() * 0.086
  const chin = (f ? 0.906 : 0.964) + rng() * 0.072
  const broad = (f ? 0.861 + 0.064 * rng() : 0.954 + 0.068 * rng()) + (style === 8 ? 0.069 : 0)
  const tall = (desc.height ?? (f ? 1.625 + rng() * 0.083 : 1.721 + rng() * 0.105)) / 1.782
  const dark = inks[s % 12]
  const features = identity({ ...desc, s, f, skin: skins[s % 12] })
  return {
    ...desc,
    s,
    style,
    f,
    tall,
    skin: features.skin,
    features,
    hair: desc.hair ?? dark,
    cheek,
    chin,
    broad,
    rng,
    coat: desc.coat,
    glasses: desc.glasses ?? [1, 5, 8].includes(style),
    cap: desc.cap ?? [2, 4].includes(style),
    pony: desc.pony ?? (f && style !== 5),
  }
}
function* unpack(m, buf, each, mirror = false) {
  const start = m.n
  const pos = new Int16Array(bytes(buf[0]))
  for (let i = 0; i < pos.length; i += 3) {
    each(pos[i] * 0.01, pos[i + 1] * 0.01, pos[i + 2] * 0.01)
    if ((i + 3) % (3 * 768) === 0) yield 'face'
  }
  const idx = new Uint16Array(bytes(buf[1]))
  if (mirror) {
    for (let j = 0; j < idx.length; j += 3) m.i.push(start + idx[j + 1], start + idx[j], start + idx[j + 2])
  } else for (let i of idx) m.i.push(start + i)
}
export function* face(m, a, top = 1642) {
  const { f, skin, hair, cheek, chin } = a
  const H = (x = 0, y = 0, z = 0) => [x, y + top, z + 77]
  const lip = f ? -73 : -81
  const faceIndex = a.s * 3.42 + a.style * 4.53
  const ridge = (f ? -0.86 : 0.41) + 1.774 * Math.cos(faceIndex)
  const form = a.features
  const smile = form.corner
  // Distance above or below the lip seal in the neutral topology. Preserve
  // it through jaw and corner poses so the lip material follows the muscle.
  m.lipTrack = []
  const cheekFull = 1.34 * Math.sin(faceIndex * 1.307)
  const warm = new T.Color(f ? 0xd27763 : 0xb66550),
    lipC = new T.Color(f ? 0xbd635f : 0xa56155)
  const blush = new T.Color(0xdd6d5b)
  const first = m.n
  const begin = m.i.length
  m.cheeks = first
  m.oral = []
  // The neck is also weighted to this joint.
  m.bone('lid', 'head', 0, top - 2, 88)
  m.bone('jaw', 'head', 0, top - 51, 26)
  m.bone('vermillion', 'head', ...m.b.head.userData.base.toArray().map((x) => x * 1000))
  m.bone('lowerLip', 'jaw', 0, top - 51, 26)
  m.bone('smile', 'head', 0, top - 66, 93)
  m.bone('squint', 'head', 0, top - 3, 99)
  for (const s of [-1, 1]) {
    m.bone('corner' + s, 'smile', 0, top - 66, 93)
    m.bone('bottom' + s, 'smile', 0, top - 66, 93)
    m.bone('brow' + s, 'head', 0, top + 18, 97)
  }
  m.use('head', 'jaw')
  yield* unpack(m, data[f ? 'female' : 'male'].head, (x, y, z) => {
    const u = Math.abs(x)
    const col = new T.Color(skin)
    const back = clamp01((-z - 17) / 75) * 0.28
    if (z > 1) {
      const underEye = Math.exp(-sq((u - 33) / 18) - sq((y + 2) / 10))
      const cheeks = Math.exp(-sq((u - 44) / 23) - sq((y + 31) / 18))
      const seam = y - lip - 2.25 * sq(u / 25)
      const lips = sq(u / (f ? 25 : 27)) + sq(seam / (f ? 9.2 : 12.1))
      col.lerp(warm, 0.15 * underEye).lerp(blush, (f ? 0.188 : 0.119) * cheeks)
      const socket = Math.exp(-sq((y + 5) / 14) - sq((u - 33) / 22))
      const shade = Math.exp(-sq((y + 45) / 26) - sq((u - 61) / 12))
      col.multiplyScalar(
        1 - 0.097 * socket - 0.11 * shade + 0.028 * cheeks + 0.014 * Math.sin(y * 13 + u * 94.83),
      )
      if (lips < 1.25) {
        col.lerp(lipC, (f ? 0.173 : 0.103) * clamp01((1.195 - lips) * 2.85))
        col.multiplyScalar(1 - 0.31 * Math.exp(-sq(seam / 1.03)) + 0.09 * Math.exp(-sq((seam + 6) / 2.21)))
      }
      if (!f && y < -53 && u < 50) col.multiplyScalar(1 - 0.093 * clamp01((-y - 58) / 33))
      if (a.beard && lips > 1.22) {
        const chin = clamp01((-y - 85 + u * 0.344) / 15) * clamp01((75 - u) / 32)
        const side = clamp01((u - 37) / 27) * clamp01((-y - 34 + u * 0.28) / 33)
        const upper = Math.exp(-sq((y + 61 - u * 0.074) / 6) - sq((u - 15) / 18))
        col.lerp(new T.Color(hair), 0.49 * Math.max(chin, side, upper))
      }
      if (y > -60 && y < -25 && u < 20) {
        col.lerp(warm, 0.138 * Math.exp(-sq(x / 12) - sq((y + 41) / 9)))
        const nose = Math.exp(-sq((u - 10.03) / 4.74) - sq((y + (f ? 48 : 51)) / 2.7))
        col.multiplyScalar(1 - 0.281 * nose - 0.139 * Math.exp(-sq((u - 13) / 9) - sq((y + 49) / 7)))
      }
      col.multiplyScalar(1 - 0.059 * underEye - 0.175 * Math.exp(-sq((u - 32) / 16) - sq((y - 6) / 3.5)))
    } else if (u > 73) col.lerp(warm, 0.4 * clamp01((u - 72) * 0.1))
    col.multiplyScalar(
      Math.max(
        0.26,
        1 -
          back -
          0.223 * clamp01((y - 32) / 57) -
          0.352 * clamp01((-y - 104) / 22) * clamp01((17 - z) / 29),
      ),
    )
    if (z > 4) {
      const browShade = Math.exp(-sq((u - 32) / 24) - sq((y - 13) / 10))
      const noseBridge = Math.exp(-sq((u - 13) / 8) - sq((y + 24) / 23))
      const lidShade = Math.exp(-sq((u - 34) / 16) - sq((y + 6) / 4.3))
      const glow = Math.exp(-sq((u - 38) / 15) - sq((y + 21) / 13))
      const underCap = a.beanie || a.cap ? 0.187 * clamp01((y + 12) / 31) : 0
      const shadeM = Math.exp(-sq((u - 22) / 6) - sq((y - lip - 2) / 6))
      col.multiplyScalar(
        1 -
          0.084 * browShade -
          0.094 * noseBridge -
          0.099 * lidShade +
          0.075 * glow -
          underCap -
          0.064 * shadeM,
      )
    }
    let w = clamp01((lip - y + 0.5) / 8) * clamp01((z + 47) / 65)
    const local = m.n - first
    const edge = lowerLip[+f].has(local)
    const lipY = y - lip
    m.lipTrack.push(Math.max(-16, Math.min(16, lipY - 1.23 * sq(u / 25))))
    if (z > 3 && u < 29 && Math.abs(lipY) < 17) {
      const fade = clamp01((23.8 - u) / 8.07) * clamp01((z - 6) / 11)
      const tune = edge ? 1 : clamp01((-lipY - 0.45) * 1.65)
      w = w + (tune - w) * fade
      if (tune > 0.861 && u < 17) w = Math.max(w, clamp01((z - 10) / 9) * 0.935)
      const inner = (f ? 24.25 : 26.63) - 0.0165 * u * u
      const seal =
        clamp01((inner + 1.9 - z) / 3.12) * clamp01((11 - Math.abs(lipY)) / 5) * clamp01((27 - u) / 6)
      const outer = clamp01((u - 13) / 6) * clamp01((26 - u) / 4) * clamp01((3.31 - Math.abs(lipY)) / 2.5)
      // Separate the wet, occluded edge from exposed lip skin. Otherwise
      // bright trim lights reflect into the oral cavity along the lower rim.
      const recess = clamp01((inner + 0.226 - z + 0.582 * outer) / 1.137)
      const ridge = clamp01((3.24 - Math.abs(lipY)) / 1.93) * clamp01((25.44 - u) / 2.42)
      m.oral.push([m.n, Math.round(255 * ridge * Math.max(recess, 0.34 * outer))])
      col.multiplyScalar(1 - 0.161 * Math.max(seal, outer))
    }
    m.d = m.b.jaw.userData.index
    if (y >= -3 && y < 17 && u > 13 && u < 53 && z > 8) {
      m.d = m.b.lid.userData.index
      w = clamp01((15 - y) / 11) * clamp01((u - 18.58) / 11.5) * clamp01((45.7 - u) / 9.5)
    }
    const scale = 1 + (cheek - 1) * clamp01((-y - 7) / 37)
    x *=
      (scale + (chin - 1) * clamp01((-y - 65) / 45)) *
      (1 - (f ? 0.151 : 0.097) * clamp01((-y - 98) / 36) * clamp01((3 - z) / 24))
    if (z > 0) {
      z +=
        clamp01(z / 19) *
        (ridge * Math.exp(-sq(u / 14) - sq((y + 38) / 23)) +
          cheekFull * Math.exp(-sq((u - 44) / 23) - sq((y + 31) / 21)))
    }
    // Sculpt upper tubercle, two peaks, lower pads and the vertical groove
    // below the nose. Fade before the inner mouth and the chin hinge.
    if (z > 0 && u < 50 && Math.abs(lipY) < 35) {
      const front = clamp01((z - 3) / 13)
      const around = Math.exp(-sq(lipY / 18)) * front
      const arch = Math.exp(-sq((u - 7) / 5.7))
      const cleft = Math.exp(-sq(u / 4.47))
      const edgeX = Math.exp(-sq((u - 22) / 11))
      const volume = Math.exp(-sq((u - 10) / 14))
      const upper = Math.exp(-sq((lipY - 5.2) / 4.63))
      const lower = Math.exp(-sq((lipY + 5.14) / 4.1))
      const column = Math.exp(-sq((lipY - 13.1) / 7.4))
      const near = Math.exp(-sq(u / 21))
      const up = form.tubercle * arch - 0.61 * cleft
      y += around * ((smile + form.skew * Math.sign(x)) * edgeX + up - 0.183 * Math.exp(-sq((u - 16) / 4)))
      y += front * volume * (form.upper * upper - form.pad * lower)
      z +=
        front *
        ((0.61 * arch - 0.62 * cleft) * column +
          upper * (0.54 * arch + 0.48 * cleft + form.upper * 0.45 * volume) +
          lower * (form.pad * 0.52 + 0.465) * volume -
          0.85 * near * Math.exp(-sq((lipY + 13.7) / 5.65)) -
          edgeX * 0.416 * Math.exp(-sq(lipY / 3.36)))
    }
    if (y < lip) y = lip + (y - lip) * chin
    m.vert(...H(x, y, z), col, w)
    const s = x < 0 ? -1 : 1
    const corner =
      Math.exp(-sq((u - 24) / 15) - sq((y - lip - 1) / 18)) * clamp01((z - 2) / 16) * clamp01(u / 13)
    const cheekLift =
      Math.exp(-sq((u - 34) / 18) - sq((y + 12) / 12)) * clamp01((-y - 2) / 5) * clamp01(z / 9)
    const browLift =
      Math.exp(-sq((u - 32) / 22) - sq((y - 21) / 14)) * clamp01((y - 6) / 12) * clamp01((z + 4) / 14)
    const lift = Math.max(0.529 * corner, cheekLift, browLift)
    if (lift > 0.025) {
      const idx = (m.n - 1) * 4
      m.skin[idx + 2] =
        m.b[
          lift === 0.529 * corner
            ? (w > 0.51 ? 'bottom' : 'corner') + s
            : lift === browLift
              ? 'brow' + s
              : 'squint'
        ].userData.index
      m.weights[idx] *= 1 - lift
      m.weights[idx + 1] *= 1 - lift
      m.weights[idx + 2] = lift
    }
    if (z > 5 && u < 31 && Math.abs(lipY) < 20) {
      // Move the exposed tissue forward without displacing the teeth.
      // Split the dominant weight so lower-lip motion inherits the jaw.
      const ii = (m.n - 1) * 4
      const roll = Math.exp(-sq(lipY / 10.53) - sq(u / 21.865)) * clamp01((z - 7) / 11.6)
      const lo = w > 0.51
      const parent = lo ? ii + 1 : ii
      const focus = roll * m.weights[parent]
      m.weights[parent] -= focus
      m.weights[ii + 3] = focus
      m.skin[ii + 3] = m.b[lo ? 'lowerLip' : 'vermillion'].userData.index
    }
  })
  m.use('head')
  m.headEnd = m.n
  yield 'contour'
  finishContours(m, a, first, begin)
  // Recess the lining into both corners. Occlude the full opening when the
  // cheek pulls outwards or the lower jaw is at its widest angle.
  m.loft(
    [
      [top + lip - 19, 32, 4, 0, 81],
      [top + lip + 12, 32, 4, 0, 81],
    ],
    0x30161b,
    { n: 26, power: 0.53, warp: (x, y, z) => [x, y, z - 0.0173 * x * x] },
  )
  m.ball(...H(0, lip - 5, 7), 46, 20, 13, 0x411d24, 0, 0, 0, 19)
  const firstTooth = m.n
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = [3.76, 10.42, 15.45][j]
      const y = lip - (f ? 1.594 : 2.303) + j * 0.404 + 0.158 * side
      const z = (f ? 17.34 : 19.87) - 0.0161 * x * x
      const w = [3.87, 3.25, 2.64][j]
      const enamel = color(0xd8c8b8, 1 - 0.207 * j)
      const group = side * x
      m.loft(
        [
          [top + y, w * 0.781, 1.27, group, 77 + z, 0, color(enamel, 0.81)],
          [top + y + 0.574, w * 0.98, 1.71, group, 77 + z],
          [top + y + 3, w, 1.82, group, 77 + z, 0, color(enamel, 0.85)],
          [top + y + 8, w * 0.85, 1.86, group, 77 + z, 0, color(enamel, 0.53)],
        ],
        enamel,
        { power: 0.62, n: 12 },
      )
    }
  m.enamel = [firstTooth, m.n]
  yield 'mouth'
  eyes(m, a, H)
  shapeFace(m, a, first, top)
  eyelidEdges(m, a, first)
  const frames = m.n
  spectacles(m, a, H)
  m.surfaces.push([frames, m.n, 4])
  yield 'eyes'
  yield* hairstyle(m, a, top)
  yield 'hair'
  neckline(m, a, first, top)
  brows(m, a, first, begin, top)
}
