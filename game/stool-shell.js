import { Batch, PI } from './kit.js'
import { FLOOR } from './data.js'
import { white, graphite, steel, aluminium } from './materials.js'
import { seatTop, gripLevel, gripZ, stoolX, hubRadius, slotZ } from './stool-path.js'

const edge = 0xc9b79d,
  rim = 0xbcb9ae
const title = '5号楼 · 设计与样衣 · 树下方凳'
function rollers(group, side) {
  const hub = new Batch(group, '静音脚轮')
  for (const end of [-1, 1]) {
    const x = end * 0.17
    const diameter = 2 * hubRadius
    hub.cyl(x, 0, 0, diameter, 0.041, diameter, 0x282d30, 0, 0, PI / 2)
    hub.cyl(x, 0, 0, 0.046, 0.044, 0.046, 0x54565a, 0, 0, PI / 2)
    for (const face of [-1, 1]) {
      const fx = x + 0.023 * face
      hub.cyl(fx, 0, 0, 0.014, 0.004, 0.014, aluminium, 0, 0, PI / 2)
      for (let i = 0; i < 3; i++) {
        const a = (i * PI * 2) / 3
        hub.box(fx, Math.cos(a) * 0.014, Math.sin(a) * 0.014, 0.002, 0.01, 0.003, steel, 0, a)
      }
    }
  }
  const o = hub.finish()
  o.position.set(0, hubRadius, side * 0.163)
  return o
}

// A laminated top, captive drawer shell, tape cross and recessed black pull.
// The cross travels with the seat. Both visible axles roll the actual distance.
export function stool(parent, side) {
  const b = new Batch(parent, title + (side === 1 ? '右' : '左'))
  b.shade(0, -0.01, 0.871, 0.821, 0.03)
  b.shade(0, 0.003, 0.593, 0.578, 0.029)
  b.box(0, 0.094, 0, 0.419, 0.019, 0.411, rim)
  b.box(0, 0.102, 0, 0.398, 0.029, 0.412, 0xc6c5bf)
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      b.shade(x * 0.17, z * 0.163, 0.163, 0.153, 0.032)
      b.box(x * 0.17, 0.076, z * 0.163, 0.046, 0.029, 0.061, steel)
    }
    b.box(x * 0.201, 0.262, 0, 0.018, 0.326, 0.405, 0xe5e5df)
    for (const y of [0.135, 0.395]) {
      b.cyl(x * 0.212, y, 0.138, 0.009, 0.006, 0.009, rim, 0, 0, PI / 2)
    }
  }
  b.box(0, 0.26, -0.195, 0.404, 0.318, 0.019, white)
  b.box(0, 0.258, 0.209, 0.389, 0.316, 0.019, 0xe6e6e0)
  b.box(0, 0.105, 0.214, 0.383, 0.005, 0.009, edge)
  b.box(0, seatTop - 0.014, 0, 0.453, 0.025, 0.46, edge)
  b.box(0, seatTop - 0.0025, 0, 0.454, 0.005, 0.461, 0xebebe6)
  for (let i of [-1, 1]) {
    b.box(0, seatTop + 0.00072 + i * 0.00032, 0, 0.437, 0.00058, 0.015, 0xc4b39e, i * 0.743 + side * 0.046)
    b.box(0.078 * i, gripLevel, 0.239, 0.008, 0.01, 0.045, graphite)
  }
  b.box(0, gripLevel, gripZ, 0.164, 0.01024, 0.014, 0x202527)
  b.box(0, gripLevel + 0.00444, gripZ + 0.00681, 0.163, 0.0007, 0.001, 0x5a5c61)
  const group = b.finish()
  group.position.set(stoolX(side), FLOOR, slotZ)
  const wheels = [-1, 1].map((z) => rollers(group, z))
  group.userData.noBake = true
  group.traverse((o) => {
    o.castShadow = false
  })
  return {
    group,
    wheels,
    move(z, angle) {
      group.position.z = z
      for (const w of wheels) w.rotation.x = angle
    },
  }
}
