import { walkingBlock } from './footing.js'
import { T, Batch, PI, TAU } from './kit.js'
import {
  white,
  porcelain,
  plaster,
  bone,
  aluminium,
  concrete,
  steel,
  graphite,
  dark,
  black,
  glowWhite,
  glowWarm,
  glass,
  windowGlass,
  smoke,
  glazing,
  withGlass,
  solid,
  floor,
  strip,
  guardrail,
  roofDeck,
  windowWall,
  illuminated,
} from './materials.js'
import { hallProfile } from './roof-bays.js'
import { FLOOR } from './data.js'
import { upperDeck, ribbed, cladGable } from './structure.js'
import { staircase, liftCabin, portal, gable, pitchedRoof, meetingScreen } from './building-kit.js'
import { structure, table, partition, swivel, vent, notebook, cup, signage } from './interior.js'
import { filmCamera, monitor } from './props.js'
import { cart } from './gear.js'
import { roundMirror } from './convex.js'
import { displayVehicle } from './cars.js'
import { productFloor } from './products.js'
import { cutStation } from './cutroom.js'
import { editingBay } from './edit-desk.js'

const HALF = PI / 2,
  lemon = 0xeed281
const displayGlass = glazing(0x739697, 0.204, 0.665)
function gridded(b, x, z, w, n, rot, clear = false) {
  b.at(x, 0, z, rot, () => {
    windowWall(
      b,
      0,
      0.048,
      0,
      w,
      8.38,
      0,
      n,
      graphite,
      clear ? displayGlass : windowGlass,
      0.529,
      0.075,
      0.127,
    )
    for (let j = 0; j <= n; j++) b.box(w * (j / n - 0.5), 4.274, -0.102, 0.086, 8.54, 0.079, white)
    for (let y of [0, 3.081, 4.285, 4.846, 6.993, 8.481]) {
      b.box(0, y, -0.102, w, 0.098, 0.096, white)
      b.box(0, y, 0.068, w, 0.066, 0.079, graphite)
    }
    // Dark spandrel at the edge of the upper slab wraps both elevations.
    b.box(0, 4.208, 0, w, 1.023, 0.266, 0x253238)
    for (let i = 1; i < n; i++) {
      const x = w * (i / n - 0.5)
      b.box(x, 4.208, 0.139, 0.025, 1.023, 0.039, 0x182327)
    }
    b.box(0, 4.742, 0.06, w, 0.066, 0.188, 0x344045)
    b.box(0, 4.236, -0.138, w, 0.772, 0.142, plaster)
    b.box(0, 0.084, -0.071, w, 0.168, 0.294, plaster)
  })
}
// This is the outside coating, not a second pane. In the hall we still
// see the warm ceiling light and existing metal caps from below.
function clerestory() {
  const veil = glazing(0xe9f4f8, 0.576, 0.429)
  veil.metalness = 0.092
  veil.roughness = 0.33
  const transmission = { value: 0 }
  veil.userData.roofLight = transmission
  const prepare = veil.onBeforeCompile,
    key = veil.customProgramCacheKey()
  veil.onBeforeCompile = function (program, renderer) {
    prepare.call(this, program, renderer)
    program.uniforms.roofLight = transmission
    program.fragmentShader =
      'uniform float roofLight;\n' +
      program.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          `
    float aboveRoof=smoothstep(12.95,19.4,cameraPosition.y);
    float onAxis=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    vec3 pane=mix(vec3(.115,.251,.372),vec3(.151,.357,.434),1.-onAxis);
    // Limit the linear sky luminance at grazing angles. The existing
    // lighting provides the fall-off for sunset and night.
    vec3 limit=outgoingLight/(1.+outgoingLight*.37);
    vec3 reflection=pane*(limit+.085*totalEmissiveRadiance);
    // At night the central light well is visible through this roof. Keep
    // the effect on the outer coating so the indoor ceiling is unchanged.
    reflection+=vec3(.515,.719,.802)*roofLight*(.35+.65*onAxis);
    outgoingLight=mix(outgoingLight,reflection,aboveRoof);
    #include <opaque_fragment>`,
        )
        .replace(
          '#include <tonemapping_fragment>',
          `
     gl_FragColor.a=min(.93,gl_FragColor.a+aboveRoof*(opacity*.484+.51*roofLight));
     #include <tonemapping_fragment>`,
        )
  }
  veil.customProgramCacheKey = () => key + '|sky-pane-5-lit'
  return veil
}
// The glazed end bay has its own low gable. On the opposite side of
// the joint, a vertical return closes the section beneath the high roof.
function glassBay(r, section, c) {
  const { x, width, rise, step, joint, apron, main } = section
  const half = width / 2,
    a = Math.atan2(rise, half),
    length = Math.hypot(half, rise)
  const z = apron.z + 0.072,
    depth = apron.length + 0.346
  const high = main.eave,
    low = apron.eave
  const cap = 0x495153
  for (const side of [-1, 1]) {
    const X = x + side * half * 0.5,
      Y = low + rise * 0.5,
      rot = -side * a
    r.box(X, Y, z, length + 0.032, 0.205, depth, c, 0, 0, rot)
    r.box(X, Y - 0.142, z, length + 0.012, 0.084, depth - 0.034, porcelain, 0, 0, rot)
    roofDeck(r, X, Y, z, length + 0.041, depth + 0.007, rot, c, 0.111, 0.556)
    for (const p of apron.frames) {
      r.box(X, Y - 0.416, p, length, 0.558, 0.245, white, 0, 0, rot)
      r.box(x + side * (half - 0.125), low * 0.5, p, 0.299, low, 0.293, white)
    }
    // The join has no new column on the west entrance line.
    r.box(X, Y - 0.314, joint + 0.11, length, 0.312, 0.138, porcelain, 0, 0, rot)
    r.box(x + side * (half + 0.071), low - 0.048, z, 0.212, 0.314, depth + 0.036, cap)
    r.box(X, Y - 0.05, apron.end + 0.256, length + 0.193, 0.279, 0.129, cap, 0, 0, rot)
    r.box(X, Y + step - 0.063, joint + 0.194, length + 0.114, 0.271, 0.112, 0x8c9699, 0, 0, rot)
    // One closed strip of flashing per slope, with no sawtooth wall
    // where the two layers meet. Distinct exterior and interior finishes.
    const envelope = new T.BufferGeometry()
    const ci = x,
      co = x + side * half
    const face = [
      ci,
      low + rise - 0.125,
      joint,
      co,
      low - 0.125,
      joint,
      co,
      high + 0.032,
      joint,
      ci,
      high + rise + 0.032,
      joint,
    ]
    envelope.setAttribute('position', new T.Float32BufferAttribute(face, 3))
    envelope.setIndex(side === 1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2])
    envelope.computeVertexNormals()
    r.mesh(envelope, solid(0x6f7c7f, { side: T.DoubleSide, roughness: 0.58, metalness: 0.14 }))
    // Close the higher eaves above the original glazing, clear of the doors.
    const edge = x + side * (half - 0.078)
    r.box(
      edge,
      (high + low) * 0.5 - 0.019,
      main.z,
      0.204,
      step + 0.094,
      main.length,
      side < 0 ? 0x8f4542 : 0x844136,
    )
    r.box(
      edge - side * 0.114,
      (high + low) * 0.5 - 0.019,
      main.z,
      0.042,
      step + 0.071,
      main.length,
      porcelain,
    )
    r.box(edge + side * 0.124, low + 0.016, main.z, 0.1, 0.095, main.length, 0x613733)
    r.box(edge + side * 0.12, (low + high) * 0.5, joint - 0.054, 0.136, step + 0.022, 0.122, cap)
  }
  r.box(x, low + rise + 0.067, z, 0.211, 0.14, depth + 0.068, cap)
}
function exterior(W) {
  const b = new Batch(W.scene, '5号楼 · 玻璃厂房'),
    r = new Batch(W.scene, '5号楼 · 廊顶天窗'),
    S = W.space
  walkingBlock(b, 19.531, -0.147, -2, 21.093, 0.271, 48, concrete)
  floor(b, 19.566, -2, 20.916, 47.94, 'tile', 0.007, 4.881)
  floor(b, 8.118, 12.593, 2.174, 4.737, 'tile', 0.009, 5.038)
  const section = hallProfile()
  const veil = clerestory()
  W.glass.push((hour) => {
    veil.opacity = [0.562, 0.46, 0.202][hour]
    veil.userData.roofLight.value = [0, 0.21, 0.82][hour]
    veil.emissive.setHex([0xe9f4fa, 0xffc989, 0x89aad5][hour]).multiplyScalar([0.97, 0.71, 0.037][hour])
  })
  const { x, width, rise, main, apron, light: sky } = section
  const span = sky.width
  const eaves = main.eave
  const finish = 0x9a9fa0
  pitchedRoof(r, x, main.z, width, main.length, eaves, rise, finish, span, sky.margin, veil, main.frames)
  glassBay(r, section, finish)
  // The inner frames and aluminium pressure caps sit below the roof panels.
  const slope = rise / (width * 0.5),
    length = sky.length
  for (const side of [-1, 1]) {
    const half = span / 2
    for (const u of [0.076, half * 0.53, half - 0.091]) {
      const y = eaves + rise - slope * u
      r.box(19.498 + u * side, y - 0.086, sky.z, 0.061, 0.127, length, 0xe8e9e7)
      r.box(19.498 + u * side, y - 0.131, sky.z, 0.081, 0.047, length, white)
    }
    for (const z of sky.bars) {
      const angle = -Math.atan(slope) * side
      const x = 19.498 + side * span * 0.25
      r.box(
        x,
        eaves + rise - slope * half * 0.5 - 0.055,
        z,
        half * Math.hypot(1, slope),
        0.101,
        0.129,
        0xf0efed,
        0,
        0,
        angle,
      )
      r.box(
        x,
        eaves + rise - slope * half * 0.5 - 0.113,
        z,
        half * Math.hypot(1, slope),
        0.032,
        0.153,
        white,
        0,
        0,
        angle,
      )
    }
    r.box(
      19.498 + side * (half + 0.024),
      eaves + rise - slope * half - 0.13,
      sky.z,
      0.22,
      0.243,
      length,
      0xeaeae5,
    )
  }
  r.box(19.498, eaves + rise - 0.149, sky.z, 0.155, 0.155, length, 0xebebe9)
  gridded(b, 19.511, 21.935, 20.938, 16, 0, true)
  S.wall(19.511, 21.919, 21.008, 0.309, 8.542, 0, { glass: true })
  gable(r, x, 21.932, apron.eave, 21.098, rise, 0, dark, windowGlass)
  illuminated(b, 24.397, 8.277, 22.115, 4.057, 1.948, 0, 'base')
  ribbed(b, 19.49, -25.952, 21, eaves + 0.067, PI, 0xb4b6b2)
  cladGable(r, 19.49, -25.935, 21.131, eaves + 0.008, rise - 0.031, PI, 0xabacaa)
  S.wall(19.481, -25.908, 21.082, 0.337, 11.887)
  gridded(b, 29.937, -2, 47.939, 33, HALF)
  S.wall(29.927, -2, 0.363, 48, 9, 0, { glass: true })
  gridded(b, 9.071, -8.741, 34.435, 24, -HALF)
  gridded(b, 9.071, 19.329, 5.275, 4, -HALF, true)
  windowWall(b, 9.067, 4.328, 12.599, 8.553, 4.215, -HALF, 6, white, glass, 0.68, 0.103, 0.148)
  b.box(9.078, 4.308, 12.58, 0.421, 0.246, 8.741, white)
  S.wall(9.095, -8.742, 0.31, 34.439, 8.546, 0, { glass: true })
  S.wall(9.095, 19.347, 0.325, 5.334, 8.546, 0, { glass: true })
  S.wall(9.095, 12.561, 0.336, 8.84, 4.438, 4.232, { glass: true })
  for (let j = 0; j < 126; j++) {
    const z = -25.66 + j * 0.324
    if ((z > -5.67 && z < -1.85) || (z > 2.45 && z < 5.74)) continue
    // From above the yellow workstations, the east blinds read as light
    // frames. Leave more daylight between those full-height fins.
    if (z > -16.37 && z < 9.14) {
      b.box(30.317, 2.218, z, 0.694, 4.289, 0.084, j % 4 === 1 ? 0x925444 : 0x873d2c, -0.113)
      continue
    }
    b.box(30.317, 4.311, z, 0.694, 8.476, 0.084, j % 4 === 1 ? 0x925444 : 0x873d2c, -0.113)
    b.box(30.631, 4.323, z + 0.037, 0.078, 8.509, 0.088, 0xb96746)
  }
  for (const z of [-13.134, -8.782, -4.421, -0.074, 4.271, 8.634]) {
    b.box(30.248, 6.412, z, 0.414, 3.964, 0.091, 0xd2cec3, -0.191)
  }
  for (let j of [0.188, 4.446, 8.443]) b.box(30.312, j, -5.322, 0.699, 0.106, 40.977, 0x6d5445)
  S.wall(30.345, -5.341, 0.777, 41.025, 8.824)
  // Filtered daylight behind the west wall of the second-floor sample room.
  for (let i = 0; i < 55; i++) {
    const z = -15.12 + i * 0.362
    if ((z > -3.02 && z < -0.19) || i % 5 === 0) continue
    b.box(8.808, 6.413, z, 0.204, 3.812, 0.066, i % 5 === 1 ? 0xa04448 : 0x963537, 0.098)
    b.box(8.932, 6.412, z - 0.01, 0.022, 3.82, 0.04, 0xba635d, 0.098)
  }
  // An open, double-height display hall with a projecting lift bridge.
  upperDeck(
    b,
    S,
    [9.069, 29.912, -25.874, 21.862],
    [
      [10.628, 13.487, -2.692, 4.538],
      [21.874, 24.242, 17.409, 19.719],
      [9.069, 21.526, 9.204, 19.719],
      [24.563, 29.912, 9.204, 19.719],
      [9.069, 29.912, 19.719, 21.862],
    ],
  )
  for (let [x, w] of [
    [15.294, 12.373],
    [27.238, 5.279],
  ]) {
    guardrail(b, S, x, FLOOR, 9.184, w)
    b.box(x, 4.411, 9.205, w, 0.266, 0.123, white)
    b.box(x, 4.336, 9.261, w, 0.029, 0.03, steel)
  }
  for (let x of [21.543, 24.549]) guardrail(b, S, x, FLOOR, 14.479, 10.529, HALF)
  guardrail(b, S, 23.016, FLOOR, 19.69, 3.017)
  liftCabin(b, S, 23.06, 18.572, PI, 'glass')
  const green = glazing(0x95c99c, 0.212, 0.358)
  for (let i of [-1, 1]) {
    withGlass(b, 23.06 + i * 1.249, 4.313, 18.571, 2.41, 8.629, HALF, green)
    b.box(23.06 + i * 1.421, 4.339, 17.481, 0.192, 8.697, 0.182, white)
    b.box(23.06 + i * 1.422, 4.313, 19.711, 0.19, 8.619, 0.186, white)
  }
  for (let y of [2.811, 7.404]) withGlass(b, 23.064, y, 17.396, 2.439, 1.219, PI, green)
  b.lit(23.059, 4.219, 13.216, 2.93, 0.03, 7.929, glowWhite)
  b.box(23.03, 4.304, 13.22, 3.068, 0.131, 8.052, white)
  for (let i of [-1, 1]) b.box(23.03 + i * 1.53, 4.231, 13.226, 0.066, 0.102, 8.064, white)
  for (let x of [10.642, 13.476]) guardrail(b, S, x, FLOOR, 0.923, 7.226, HALF)
  guardrail(b, S, 12.059, FLOOR, 4.532, 2.823)
  staircase(b, S, 12.061, 4.538, 12.061, -2.692, 2.852, { color: white, lit: false, n: 25 })
  portal(W, b, 8.544, 1)
  b.finish()
  W.roofs.push(r.finish())
}
function crane(b, x, z, rot) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 2.776, 1.96)
    for (let i = 0; i < 3; i++) {
      b.at(0, 0, 0, (i * TAU) / 3, () => {
        b.rod(0, 0.241, 0, 0, 0.19, 0.737, 0.081, graphite)
        b.rod(0, 1.055, 0, 0, 0.19, 0.737, 0.039, dark)
        b.cyl(0, 0.118, 0.724, 0.204, 0.076, 0.204, black, 0, 0, HALF)
        b.box(0, 0.196, 0.724, 0.177, 0.083, 0.196, graphite)
      })
    }
    b.pole(0, 0.915, 0, 0.123, 1.599, 0.123, black)
    b.pole(0, 1.467, 0, 0.153, 0.553, 0.153, steel)
    b.cyl(0, 1.621, 0, 0.357, 0.164, 0.357, dark)
    for (let j of [-1, 1]) {
      b.box(0, 1.763, 0.16 * j, 0.35, 0.213, 0.095, black)
      b.cyl(0.009, 1.816, 0.243 * j, 0.169, 0.097, 0.169, steel, 0, HALF)
      for (let k = 0; k < 2; k++)
        b.rod(-1.395, 1.893 + k * 0.155, j * 0.094, 2.458, 1.239 + k * 0.155, j * 0.094, 0.038, black)
      b.rod(-1.371, 2.114, j * 0.151, 0.042, 2.438, j * 0.137, 0.009, steel)
      b.rod(0.042, 2.439, j * 0.137, 2.408, 1.489, j * 0.094, 0.009, steel)
    }
    b.box(0.046, 2.072, 0, 0.067, 0.846, 0.21, graphite)
    b.box(0.037, 2.445, 0, 0.205, 0.054, 0.348, black)
    for (let j = 0; j <= 16; j++) {
      const X = -1.382 + j * 0.239,
        Y = 1.907 - j * 0.041
      b.box(X, Y + 0.072, 0, 0.031, 0.213, 0.204, graphite, 0, 0, -0.155)
    }
    b.box(-1.358, 2.008, 0, 0.371, 0.33, 0.632, black, 0, 0, -0.155)
    b.box(-1.266, 2.068, 0.335, 0.163, 0.069, 0.043, 0xe6b04b)
    b.rod(2.422, 1.367, 0, 2.422, 1.091, 0, 0.052, dark)
    b.box(2.453, 1.155, 0, 0.429, 0.074, 0.388, black)
    filmCamera(b, 2.437, 0.959, 0, 1.89, 0.592)
    b.text(0.788, 1.624, 0.139, 0.677, 0.119, 0, 'CAMERA    CRANE', '#f5f8ec', '#151e20', {
      rz: -0.171,
      res: 196,
    })
  })
}
function lobby(W) {
  const b = new Batch(W.scene, '5号楼 · 摇臂与展车'),
    S = W.space
  b.box(9.076, 3.726, 12.603, 0.176, 1.164, 8.135, plaster)
  for (let j = 0; j < 126; j++) {
    const z = 8.489 + j * 0.066
    const y = Math.abs(z - 12.61) > 2.361 ? 0 : 3.109
    b.box(9.187, (y + 4.211) / 2, z, 0.058, 4.211 - y, 0.031, white)
  }
  for (let s of [-1, 1]) {
    b.lit(9.201, 1.551, 12.608 + s * 2.363, 0.018, 3.103, 0.027, 0xfff9e8)
    b.box(9.057, 1.555, 12.596 + s * 2.352, 0.282, 3.117, 0.053, aluminium)
  }
  b.lit(9.207, 3.124, 12.609, 0.017, 0.026, 4.753, 0xfff9e8)
  b.lit(9.22, 4.244, 12.602, 0.029, 0.049, 8.45, 0xfff8e9)
  displayVehicle(W, true, 13.591, 17.793, 2.233)
  // Rounded proxy assembled from multiple bounds follows the oblique parking angle.
  for (let j = -2; j <= 2; j++) {
    const u = j * 1.038
    S.add(13.591 + Math.sin(2.233) * u, 17.793 + Math.cos(2.233) * u, 2.079, 2.017, 1.788)
  }
  const mirrorRed = 0xbe132a
  b.at(9.631, 0, 15.933, 2.231, () => {
    b.shade(0, 0, 0.902, 0.85)
    b.cyl(0, 0.032, 0, 0.42, 0.042, 0.42, mirrorRed)
    b.pole(0, 0.901, 0, 0.043, 1.773, 0.043, mirrorRed)
    const edgeM = solid(mirrorRed, { roughness: 0.32, metalness: 0.313 })
    const ring = b.mesh(new T.CylinderGeometry(0.311, 0.311, 0.067, 88), edgeM)
    ring.geometry.rotateX(HALF).translate(0, 1.704, 0.034)
    b.cyl(0, 1.705, 0.068, 0.597, 0.022, 0.597, aluminium, 0, HALF)
    const hood = new T.CylinderGeometry(0.319, 0.314, 0.174, 40, 1, true, PI - 0.89, 1.78)
    hood.rotateX(HALF).translate(0, 1.707, 0.108)
    b.mesh(hood, solid(0xb51d33, { side: T.DoubleSide, metalness: 0.21, roughness: 0.361 }))
  })
  roundMirror(W, 9.631, 15.933, 2.231)
  S.add(9.631, 15.933, 0.383, 0.383, 2.015)
  crane(b, 16.324, 9.006, 0.881)
  S.add(16.304, 9.046, 1.763, 1.697, 2.401)
  S.add(17.644, 7.408, 0.678, 1.995, 1.651)
  cart(b, 22.909, 12.757, -0.376, false)
  S.add(22.909, 12.757, 1.579, 1.124, 1.395)
  // Light steel façade hardware and the east-side storage wall.
  for (let x of [11.94, 17.083, 22.214, 27.282]) vent(b, x, 4.263, 21.59, 3.812, 0.212, PI)
  for (let z of [12.228, 18.921]) vent(b, 29.645, 4.243, z, 4.592, 0.248, -HALF)
  for (let i = 0; i < 6; i++) {
    const z = 9.892 + i * 1.817
    b.box(29.371, 1.783, z, 0.758, 3.576, 1.86, plaster)
    for (let j of [-1, 1]) {
      b.box(28.978, 1.786, z + 0.449 * j, 0.044, 3.534, 0.892, white)
      b.pole(28.921, 1.423, z + j * 0.065, 0.024, 0.341, 0.024, steel)
    }
  }
  S.wall(29.3, 14.464, 0.939, 11.023, 3.59)
  for (let j = 0; j < 4; j++) {
    const z = 10.648 + j * 2.972
    b.box(20.651, 8.267, z, 18.294, 0.101, 0.105, white)
    b.lit(20.656, 8.199, z, 18.18, 0.023, 0.055, glowWhite)
  }
  b.finish()
}
function conference(b, S, x, z, w, d, id) {
  floor(b, x, z, w, d, 'carpet', 0.011, 3.44, 0, 0x709bbe)
  const sx = w / 2,
    sz = d / 2
  for (let k of [-1, 1]) partition(b, S, x + k * sx, 0, z, d, 3.664, HALF, 3)
  partition(b, S, x, 0, z - sz, w, 3.664, 0, 4)
  partition(b, S, x - 0.763, 0, z + sz, w - 1.526, 3.664, 0, 3)
  b.box(x, 3.872, z, w + 0.143, 0.542, d + 0.099, white)
  b.lit(x, 3.567, z, w * 0.779, 0.047, d * 0.741, 0xfffdf7)
  b.box(x + sx - 0.353, 1.58, z, 0.433, 3.151, d - 0.031, plaster)
  S.wall(x + sx - 0.352, z, 0.438, d, 3.11)
  meetingScreen(b, x + sx - 0.609, 1.538, z, -HALF, 2.323, 1)
  table(b, x - 0.364, z, w - 0.42 - 2.167, 1.791, 0.761, 0, porcelain, white)
  S.add(x - 0.338, z, w - 2.033, 3.128, 1.156)
  for (let i = 0; i < 3; i++)
    for (let j of [-1, 1]) swivel(b, x - 0.439 + 1.226 * (i - 1), z + 1.241 * j, j > 0 ? PI : 0)
  b.box(x - 0.412, 0.777, z, 0.114, 0.022, 1.222, black)
  b.cyl(x - 0.41, 0.881, z + 0.022, 0.086, 0.233, 0.086, graphite)
  b.box(x + 0.101, 0.883, z - 0.008, 0.278, 0.172, 0.02, dark, 0, -0.243)
  b.lit(x + 0.102, 0.882, z + 0.006, 0.233, 0.135, 0.011, 0x54808c, 0, -0.243)
  notebook(b, x - 1.176, 0.768, z + 0.344, 0.162)
  signage(b, x + 0.03, 2.146, z + sz + 0.048, 0, '0' + id, '会议室', 'MEETING', 1.13)
}
function editSuite(W, b, S, x, z, rot, w, d, index) {
  const sx = w / 2,
    sz = d / 2
  floor(b, x, z, d, w, 'carpet', 0.012, 3.272, 0, 0x6d96b4)
  b.at(x, 0, z, rot, () => {
    b.box(0, 1.954, -sz, w, 3.906, 0.134, 0xf6f0e8)
    b.box(sx, 1.956, 0, 0.145, 3.932, d, 0xf8f1df)
    b.box(-sx, 1.955, 0, 0.145, 3.929, d, 0xf7f1e5)
    for (let j = 0; j < 5; j++)
      b.box(sx - 0.075, 1.621, sz - (d * (j + 0.5)) / 5, 0.016, 3.242, 0.02, 0xc5c2b7)
    for (let j = 0; j < 4; j++) b.box((j / 4 - 0.5) * w, 1.779, -sz + 0.076, 0.018, 3.575, 0.013, 0xbbbbaf)
    b.box(0, 3.14, -sz + 0.077, w, 0.014, 0.016, concrete)
    windowWall(b, -0.791, 0, sz, w - 1.582, 3.454, 0, 3, steel, glass, 0, 0.037, 0.063)
    b.box(0, 3.859, sz, w, 0.795, 0.186, white)
    b.box(sx - 1.614, 1.333, sz + 0.028, 0.043, 0.737, 0.064, aluminium)
    b.box(sx - 0.069, 1.769, sz, 0.123, 3.53, 0.16, white)
    for (let j = 0; j < 4; j++) {
      b.box(0, 3.851, -sz + 0.611 + (j * (d - 1.221)) / 3, w, 0.051, 0.091, white)
      b.box(-sx + 0.562 + (j * (w - 1.121)) / 3, 3.85, 0, 0.086, 0.062, d, white)
    }
    b.lit(0, 3.776, 0, 3.086, 0.041, 1.745, glowWhite)
    if (index !== 4) table(b, -0.44, -sz + 0.933, 2.113, 0.885, 0.756, 0, white, white)
    if (index === 4) editingBay(W, b, sz)
    else if (index === 3) cutStation(W, b, sz)
    else {
      monitor(b, -0.926, 0.759, -sz + 0.827, 0.183, index % 3, 0.494)
      monitor(b, -0.054, 0.759, -sz + 0.886, -0.175, (index + 2) % 3, 0.455)
    }
    cup(b, 0.45, 0.761, -sz + 1.189, bone)
    swivel(
      b,
      -0.198,
      -sz + 1.645,
      PI - 0.081,
      0,
      index === 4 ? { x: 0, y: 0.7695, z: 0.52, mouse: 1, wide: true, editing: true } : true,
    )
    b.box(-0.48, 0.116, -sz + 1.388, 0.412, 0.06, 0.283, concrete, 0, -0.247)
    b.box(-0.48, 0.079, -sz + 1.388, 0.321, 0.11, 0.224, aluminium)
    b.roll(
      -sx + 0.734,
      0.316,
      sz - 0.787,
      1.355,
      0.597,
      1.285,
      index % 2 ? 0xc6a64c : 0xc4c2b7,
      0.193,
      0.087,
      -0.046,
    )
    b.roll(
      -sx + 0.819,
      0.492,
      sz - 0.588,
      1.085,
      0.505,
      0.884,
      index % 2 ? 0xd6b64d : 0xc8c7be,
      0.12,
      0.228,
      -0.062,
    )
    b.shade(-sx + 0.761, sz - 0.738, 1.991, 1.964, 0.023)
    b.text(sx - 2.049, 1.496, sz + 0.047, 0.465, 0.205, 0, 'EDIT   0' + index, '#eeede5', '#6f7d80', {
      size: 0.346,
      res: 224,
    })
  })
  const p = rot === HALF ? 1 : -1
  S.wall(x - sz * p, z, 0.146, w, 4.163)
  for (let t of [-1, 1]) S.wall(x, z + t * sx, d, 0.148, 4.118)
  S.wall(x + sz * p, z + 0.791 * p, 0.07, w - 1.55, 3.532, 0, { glass: true })
  S.add(x + (-sz + 1.324) * p, z + 0.423 * p, 1.873, 2.284, 1.213)
  S.add(x + (sz - 0.823) * p, z + (sx - 0.817) * p, 1.223, 1.258, 0.693)
}
function post(W) {
  const b = new Batch(W.scene, '5号楼 · 会议与后期'),
    S = W.space
  structure(b, 19.558, 0, 4.125, 20.312, 9.963, 4, 3)
  conference(b, S, 25.391, 5.323, 6.694, 5.851, 1)
  // A yellow end wall at the top of each block of edit suites.
  for (let j of [-1, 1]) {
    const x = 19.492 + j * 6.041
    strip(b, S, x, 0, -3.429, 7.892, 0.136, 4.214, lemon)
    strip(b, S, x, 0, -15.376, 7.892, 0.149, 4.214, plaster)
    b.lit(x, 4.019, -3.274, 7.402, 0.067, 0.074, glowWarm)
    signage(b, x, 1.749, -3.342, 0, j < 0 ? 'A' : 'B', '剪辑室', 'POST PRODUCTION', 1.646)
    for (let i = 0; i < 2; i++) {
      const z = -6.384 - i * 5.974
      editSuite(W, b, S, x, z, -j * HALF, 5.835, 7.733, 1 + (j === -1 ? 0 : 2) + i)
    }
  }
  for (let j = 0; j < 10; j++) b.lit(19.481, 4.145, 6.881 - 2.913 * j, 2.837, 0.033, 0.062, glowWhite)
  // Mixing room, speakers and near-field desk.
  const bx = 25.05,
    bz = -20.986
  floor(b, bx, bz, 8.517, 9.297, 'carpet', 0.012, 3.028, 0, 0x9f9997)
  partition(b, S, 20.701, 0, -22.063, 7.102, 3.514, HALF, 4, smoke)
  b.box(25.18, 1.879, -25.626, 8.844, 3.758, 0.232, 0x787b7c)
  b.box(29.611, 1.879, -20.637, 0.312, 3.758, 9.7, 0xa8aaa5)
  b.box(25.21, 3.826, -20.681, 8.739, 0.139, 9.516, white)
  b.lit(25.211, 3.727, -20.685, 6.162, 0.062, 3.347, 0xffecdb)
  meetingScreen(b, 25.05, 2.164, -25.433, 0, 4.519)
  for (let i of [-1, 1]) {
    b.lit(bx + i * 3.612, 1.954, -25.299, 0.073, 3.712, 0.073, glowWhite)
    for (let j = 0; j < 2; j++) {
      const x = bx + i * 2.629,
        z = -23.506 + j * 4.59
      b.box(x, 0.676, z, 0.287, 1.356, 0.294, black)
      b.round(x, 1.414, z, 0.568, 0.828, 0.579, 0x222428)
      b.cyl(x, 1.279, z + (j ? -1 : 1) * 0.296, 0.373, 0.036, 0.373, 0x0f1115, 0, HALF)
      b.cyl(x, 1.641, z + (j ? -1 : 1) * 0.296, 0.168, 0.038, 0.168, 0x6e6d65, 0, HALF)
      S.add(x, z, 0.57, 0.592, 1.831)
    }
  }
  table(b, bx, -22.26, 3.431, 1.246, 0.752)
  S.add(bx, -21.692, 3.438, 2.315, 1.044)
  monitor(b, bx, 0.758, -22.58, 0, 1, 0.638)
  swivel(b, bx, -21.125, PI)
  b.box(bx, 0.822, -21.999, 1.571, 0.139, 0.625, graphite, 0, 0.129)
  for (let i = 0; i < 20; i++) {
    const x = bx - 0.705 + i * 0.074
    b.box(x, 0.898, -21.922, 0.021, 0.021, 0.292, black, 0, 0.129)
    b.box(x, 0.92, -21.913 + 0.098 * Math.sin(i * 73), 0.046, 0.031, 0.048, steel)
    b.lit(x, 0.963, -22.187, 0.04, 0.015, 0.045, [0xffaf4a, 0x659eaf, 0xf3f5e4, 0xb1cf75][i % 4])
  }
  signage(b, 20.63, 1.732, -19.375, -HALF, 'M', '混音室', 'MIXING', 1.06)
  // Two-storey sleeping pods enclosed on three sides.
  for (let i = 0; i < 4; i++) {
    const z = -17.208 - i * 2.078
    b.at(14.276, 0, z, HALF, () => {
      const timber = 0xd7b98a
      b.box(0, 1.707, -1.269, 2.087, 3.403, 0.108, 0xba9065)
      for (let j of [-1, 1]) b.box(1.023 * j, 1.71, -0.109, 0.098, 3.416, 2.414, timber)
      for (let j = 0; j < 3; j++) b.box(0, 0.167 + j * 1.567, -0.08, 2.043, 0.175, 2.417, timber)
      for (let j = 0; j < 2; j++) {
        const h = 0.276 + 1.562 * j
        b.round(0, h + 0.071, -0.031, 1.86, 0.148, 2.017, 0xeeebe0)
        b.roll(0.123, h + 0.233, -0.781, 1.443, 0.235, 0.413, 0xc5b0a3)
        b.lit(0, h + 0.353, -1.132, 1.94, 0.048, 0.057, glowWarm)
        for (let k = 0; k < 6; k++) {
          b.box(
            -0.932 + k * 0.073,
            h + 0.667,
            1.084 + 0.047 * Math.sin(k * 2.369),
            0.097,
            1.34,
            0.062,
            k % 2 ? 0xebe9db : 0xd5cfbd,
          )
        }
        b.text(
          0.687,
          h + 1.357,
          1.145,
          0.352,
          0.178,
          0,
          String(j + i * 2 + 1).padStart(2, '0'),
          '#fbf5e9',
          '#b5966d',
        )
      }
      for (let j of [-1, 1])
        b.rod(0.782 + 0.16 * j, 0.227, 1.123, 0.782 + 0.16 * j, 2.941, 1.133, 0.018, aluminium)
      for (let j = 0; j < 6; j++) b.box(0.784, 0.302 + j * 0.287, 1.134, 0.361, 0.054, 0.164, timber)
    })
    S.add(14.276, z, 2.526, 2.057, 3.443)
  }
  signage(b, 15.488, 1.681, -16.67, HALF, 'Z', '午休区', 'QUIET AREA', 1.204)
  benchSide(b, S)
  b.finish()
}
function benchSide(b, S) {
  // A bench at the end of the quiet corridor.
  b.round(18.142, 0.417, -25.143, 3.812, 0.131, 0.667, 0xd0b18d)
  for (let j of [-1, 1]) b.box(18.14 + j * 1.517, 0.19, -25.143, 0.11, 0.398, 0.475, steel)
  S.add(18.14, -25.143, 3.843, 0.656, 0.492)
}
export function buildCrew(W) {
  exterior(W)
  lobby(W)
  post(W)
  productFloor(W)
}
