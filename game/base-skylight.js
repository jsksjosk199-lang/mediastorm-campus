// The public tour shows black top-hung vents, a bright central diffuser
// and painted steel webs. Dimensions are estimates for this game only.
const deep = 0x1c2732
const satin = 0x8d939a
const whitecoat = 0xc9cfd4
const underside = 0x868b93
const web = 0xaab6c3
const half = Math.PI / 2

export const mainLantern = Object.freeze({
  slot: 8.328,
  length: 33.414,
  panes: 24,
  aperture: 1.435,
  soffit: 0xa7a9ad,
  ridge: 0xc2c0c1,
  trim: 0x989ea5,
  windows: officeWindows,
})

export function sash(j) {
  const pitch = mainLantern.length / mainLantern.panes
  return {
    z: pitch * (j + 0.5 - mainLantern.panes / 2),
    width: pitch,
    tilt: j % 4 === 1 ? 0.268 : j % 4 === 3 ? 0.182 : 0,
  }
}

function officeWindows(b, side, slot, y, h, d, glass) {
  const halfHeight = h * 0.5
  const rim = 0.054
  b.at((side * slot) / 2, y, 0, 0, () => {
    // A light painted kerb wraps the folded roof edge. The two small returns
    // below the sill keep the rail from reading as a thick black stripe.
    b.box(-side * 0.048, -0.127, 0, 0.117, 0.196, d, 0xc7c9c6)
    b.box(-side * 0.105, -0.213, 0, 0.022, 0.032, d, 0x606870)
    b.box(-side * 0.114, -0.119, 0, 0.029, 0.142, d, 0xd1d4d3)
    b.box(-side * 0.062, -0.006, 0, 0.134, 0.052, d, satin)
    b.box(-side * 0.094, -0.235, 0, 0.084, 0.047, d, 0x969b9f)
    b.box(-side * 0.129, -0.229, 0, 0.015, 0.022, d, 0x525c66)
    b.box(0, 0, 0, 0.077, 0.051, d, deep)
    b.box(-side * 0.089, h - 0.126, 0, 0.143, 0.087, d, deep)
    for (let j = 0; j < mainLantern.panes; j++) {
      const { width: pitch, z, tilt } = sash(j)
      const w = pitch - 0.063
      const height = h - rim * 2
      const end = z - pitch / 2
      b.box(0, halfHeight, end, 0.078, h, 0.042, deep)
      b.at(
        0,
        h - rim,
        z,
        0,
        () => {
          b.plane(0, -height / 2, 0, w - 0.018, height - 0.026, side * half, 0, glass)
          for (const k of [-1, 1]) {
            b.box(0, -height / 2, k * (w / 2 - 0.014), 0.081, height, 0.046, deep)
            b.box(0, k < 0 ? -height : 0, 0, 0.048, 0.034, w, deep)
          }
          if (tilt) {
            b.box(-side * 0.035, -height + 0.039, 0, 0.083, 0.031, 0.245, 0x525960)
            b.box(-side * 0.085, -height + 0.052, 0, 0.028, 0.025, 0.212, deep)
          }
        },
        1,
        0,
        -tilt * side,
      )
      if (tilt) {
        for (const k of [-1, 1]) {
          const a = z + k * (w / 2 - 0.048)
          // Stays follow the true opening angle, including the upper hinge.
          const drop = height * 0.83
          b.rod(
            -side * 0.033,
            0.029,
            a,
            -side * Math.sin(tilt) * drop,
            h - rim - drop * Math.cos(tilt),
            a,
            0.013,
            deep,
            'box',
          )
        }
      }
      if (j % 4 === 3) {
        b.box(-side * 0.078, halfHeight - 0.164, end, 0.42, h + 0.45, 0.294, whitecoat)
        b.box(-side * 0.201, -0.262, end, 0.094, 0.157, 0.06, satin)
      }
    }
    b.box(0, halfHeight, d / 2, 0.099, h, 0.057, deep)
  })
}

// A pitched web runs from the ridge to a steel seat in each upright.
// Keep the bottom trim and the top of the post flush with the flanges.
const top = 11.548
const foot = 10.045
const halfDepth = 0.354
const rackStep = mainLantern.length / 6
const rackStart = -2 - mainLantern.length * 0.5 + rackStep * 0.317
export function chord(side) {
  const x = mainLantern.slot * 0.5
  return {
    x: (side * x) / 2,
    y: (top + foot) / 2,
    length: Math.hypot(x, top - foot),
    angle: -side * Math.atan2(top - foot, x),
  }
}

export function ties(roof) {
  const center = -20.5
  for (let i = 0; i < 6; i++) {
    const z = rackStart + i * rackStep
    for (const s of [-1, 1]) {
      const c = chord(s)
      const edge = center + s * mainLantern.slot * 0.5
      roof.at(
        center + c.x,
        c.y,
        z,
        0,
        () => {
          roof.box(0, 0, 0, c.length + 0.052, halfDepth * 2, 0.161, web)
          roof.box(0, -halfDepth, 0, c.length + 0.081, 0.027, 0.184, underside)
          roof.box(0, halfDepth, 0, c.length + 0.029, 0.019, 0.179, whitecoat)
        },
        1,
        0,
        c.angle,
      )
      roof.box(edge - s * 0.061, 10.112, z, 0.165, 0.884, 0.215, whitecoat)
      roof.box(edge - s * 0.107, 9.677, z, 0.171, 0.038, 0.215, satin)
      // The tie continues under the sloping ceiling outside the slot.
      const t = 2.995
      const base = foot - halfDepth / Math.cos(c.angle)
      roof.at(
        edge + (s * t) / 2,
        base - 0.09 - t * 0.16,
        z,
        0,
        () => {
          roof.box(0, 0, 0, t * 1.061, 0.143, 0.168, 0x969ca4)
          roof.box(0, -0.073, 0, t * 1.062, 0.019, 0.185, underside)
        },
        1,
        0,
        -s * Math.atan(0.32),
      )
      if (z < 8.54) {
        const offset = 2.043
        const drop = top - offset * Math.abs(Math.tan(c.angle)) - halfDepth / Math.cos(c.angle)
        roof.rod(center + s * offset, drop + 0.012, z, center + s * 0.669, 9.463, z, 0.012, satin)
        roof.box(center + s * 0.669, 9.472, z, 0.124, 0.067, 0.093, satin)
      }
    }
    roof.box(center, top, z, 0.214, 0.713, 0.159, web)
  }
  for (const side of [-1, 1]) {
    const x = -20.519 + side * 0.78
    roof.box(x, 9.268, -4.947, 0.011, 0.026, 26.98, 0x949a9d)
    roof.box(x + side * 0.021, 9.296, -4.947, 0.029, 0.07, 26.966, 0xc7cbcc)
    for (let j = 0; j < 7; j++) {
      const z = -17.15 + j * 4.177
      roof.box(x + side * 0.037, 9.338, z, 0.044, 0.115, 0.132, satin)
      roof.pole(-20.519 + side * 0.623, 10.742, z, 0.009, 2.556, 0.009, satin)
    }
  }
}
// The east booth meets the north slab. The opposite return hangs above
// the open desks. Both stay visible from the floor and the central link.
const bayDepth = 3.357
const farEdge = -15.126
export const eastBay = Object.freeze({
  width: 2.181,
  depth: bayDepth,
  z: farEdge + bayDepth / 2,
  railing: [farEdge + bayDepth, -5.743],
})

export function highReturn(b, vent) {
  const x = -25.584,
    z = -8.104
  const w = 2.202,
    d = 3.698,
    level = 7.37
  b.at(x, level, z, 0, () => {
    b.box(0, 0.902, 0, w, 1.804, d, 0xc3c5d1)
    b.box(0.79, 1.971, 0, 0.34, 0.372, d - 0.033, 0x969a9f)
    b.box(0, 0.009, 0, w + 0.005, 0.038, d + 0.005, 0x292f37)
    b.box(0, -0.014, 0, w - 0.084, 0.016, d - 0.088, 0xb9bec5)
    b.box(w * 0.5 - 0.013, 0.041, 0, 0.032, 0.026, d, 0xe3e6e4)
    vent(b, w * 0.5 + 0.005, 1.402, 0.266, 2.397, 0.224, Math.PI / 2)
    // A short duct joins the existing ceiling supply on the west side.
    b.box(-w * 0.5 - 0.452, 0.932, -0.131, 0.944, 0.688, 0.816, 0x909298)
    for (const k of [-1, 1]) {
      b.rod(-0.69, 1.796, k * 1.187, -0.69, 2.088, k * 1.187, 0.019, 0x666c72)
      b.box(0.814, 2.049, k * 1.286, 0.07, 0.552, 0.063, 0x7d8991)
      b.box(0.821, 0.019, k * 1.46, 0.041, 0.015, 0.079, 0x454950)
      b.box(0, -0.024, k * 1.324, 0.52, 0.012, 0.078, 0x868988)
      b.lit(0, -0.031, k * 1.324, 0.492, 0.008, 0.066, 0xe7e9ec)
    }
  })
}
