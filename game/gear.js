import { cardLibrary } from './card-locker.js'
import { dispatch, feed } from './cine-body.js'
import { prime } from './primes.js'
import { installScreens, hangHalf, doorHeader } from './rushes.js'
import { keepsakes } from './keepsakes.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, Batch, PI, TAU, canvas, texture, txt, en, cn, random } from './kit.js'
import {
  white,
  plaster,
  aluminium,
  black,
  steel,
  graphite,
  glass,
  frost,
  solid,
  glazing,
  floor,
  withGlass,
  strip,
} from './materials.js'
import { filmCamera, tripod, caseBox, lightStand, monitor, chair } from './props.js'
import { structure, partition, table, swivel, cup, bottle, signage } from './interior.js'
import { surgicalLight } from './building-kit.js'
const HALF = PI / 2
const body = 0x202326,
  rubber = 0x121416

export function lens(b, x, y, z, k = 0, size = 1, flat = false) {
  const w = 0.113 + (k % 5) * 0.014,
    h = 0.119 + (k % 6) * 0.04
  b.at(
    x,
    y,
    z,
    0,
    () => {
      b.pole(0, 0.017, 0, w * 0.864, 0.033, w * 0.864, steel)
      b.pole(0, 0.044, 0, w * 0.96, 0.041, w * 0.96, rubber)
      b.pole(0, 0.044 + h * 0.5, 0, w, h, w, k % 7 === 0 ? 0xc9c7b7 : body)
      b.pole(0, 0.044 + h * 0.707, 0, w + 0.004, h * 0.38, w + 0.004, rubber)
      b.pole(
        0,
        0.039 + h * 0.31,
        0,
        w + 0.005,
        0.011,
        w + 0.005,
        k % 3 === 0 ? 0xc34527 : k % 3 === 1 ? 0xb4a366 : 0x8e9291,
      )
      b.pole(0, 0.05 + h, 0, w + 0.007, 0.034, w + 0.007, rubber)
      if (flat) {
        b.cyl(0, 0.069 + h, 0, w * 0.882, 0.005, w * 0.882, 0x42717a)
        b.cyl(0, 0.072 + h, 0, w * 0.724, 0.005, w * 0.724, 0x102538)
      }
      b.box(0, 0.052 + h * 0.209, w * 0.491, w * 0.343, 0.024, 0.007, 0x979885)
      if (k % 4 === 1 || k % 4 === 2) {
        for (let j = 0; j < 7; j++) {
          const t = (j - 3) * 0.223
          b.box(
            Math.sin(t) * w * 0.504,
            0.045 + h * 0.433,
            Math.cos(t) * w * 0.504,
            0.006,
            j % 2 ? 0.009 : 0.013,
            0.0021,
            j === 3 ? 0xe3a15d : 0xf0e6c9,
            t,
          )
        }
        b.pole(0, 0.043 + h * 0.603, 0, w + 0.008, 0.011, w + 0.008, 0x303638)
      }
    },
    size,
    flat ? HALF : 0,
  )
}
export function mirrorless(b, x, y, z, rot = 0, k = 0, s = 1) {
  b.at(
    x,
    y,
    z,
    rot,
    () => {
      b.box(0, 0.07, 0, 0.195, 0.129, 0.075, k % 2 ? black : 0x31373c)
      b.box(-0.082, 0.068, 0.018, 0.058, 0.122, 0.087, rubber)
      b.box(0, 0.131, 0, 0.064, 0.053, 0.063, 0x191d1f)
      b.pole(-0.067, 0.138, 0, 0.041, 0.021, 0.041, 0x5d6265)
      b.box(0, 0.143, 0.037, 0.04, 0.013, 0.011, 0xdbdbd7)
      lens(b, 0.012, 0.064, 0.032, k, 0.712, true)
    },
    s,
  )
}
export function cart(b, x, z, rot = 0, loaded = true) {
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0, 1.931, 1.106)
    for (let i of [-1, 1]) {
      for (let j of [-1, 1]) {
        b.pole(i * 0.516, 0.594, j * 0.252, 0.031, 0.842, 0.031, aluminium)
        b.cyl(i * 0.509, 0.078, j * 0.256, 0.149, 0.055, 0.149, rubber, 0, 0, PI / 2)
        b.box(i * 0.509, 0.14, j * 0.256, 0.071, 0.127, 0.073, graphite)
        b.cyl(i * 0.509, 0.078, j * 0.256, 0.104, 0.062, 0.104, 0x546069, 0, 0, HALF)
        b.cyl(i * 0.509, 0.078, j * 0.256, 0.031, 0.09, 0.031, aluminium, 0, 0, HALF)
        b.box(i * 0.522, 0.128, j * 0.318, 0.052, 0.022, 0.056, j < 0 ? graphite : 0xbc4425, 0, -j * 0.184)
        b.box(i * 0.516, 0.202, j * 0.253, 0.103, 0.039, 0.092, steel)
        b.pole(i * 0.516, 0.755, j * 0.252, 0.062, 0.039, 0.062, black)
      }
    }
    for (let y of [0.224, 0.923]) {
      b.box(0, y, 0, 1.143, 0.067, 0.609, body)
      for (let i of [-1, 1]) {
        b.box(0, y + 0.043, 0.297 * i, 1.161, 0.031, 0.023, black)
        b.box(i * 0.564, y + 0.046, 0, 0.031, 0.048, 0.596, black)
      }
    }
    b.rod(-0.52, 0.887, -0.249, -0.761, 0.972, -0.249, 0.021, steel)
    b.rod(-0.52, 0.887, 0.249, -0.761, 0.972, 0.249, 0.021, steel)
    b.rod(-0.761, 0.972, -0.254, -0.761, 0.972, 0.254, 0.024, black)
    for (let j of [-1, 1]) {
      b.cyl(-0.761, 0.972, j * 0.16, 0.067, 0.154, 0.067, rubber, 0, HALF)
      b.cyl(-0.761, 0.972, j * 0.241, 0.063, 0.014, 0.063, 0xc35234, 0, HALF)
      b.box(-0.516, 0.904, 0.252 * j, 0.066, 0.073, 0.067, steel)
    }
    b.rod(-0.5, 0.826, 0.246, -0.5, 0.826, 0.369, 0.013, steel)
    for (let k = 0; k < 5; k++)
      b.put(
        'hoop',
        -0.497 + 0.009 * Math.cos(k * 1.61),
        0.665,
        0.305 + k * 0.014,
        0.321 + 0.007 * k,
        0.351 + 0.004 * k,
        0.208,
        0x151a1c,
        0,
        0,
        0.045 * k,
      )
    b.box(-0.499, 0.809, 0.335, 0.044, 0.069, 0.095, 0xb65b37)
    b.rod(-0.58, 0.537, 0.352, -0.521, 0.423, 0.352, 0.007, rubber)
    b.rod(-0.521, 0.423, 0.352, -0.496, 0.377, 0.352, 0.014, steel)
    b.box(0.23, 0.433, 0, 0.462, 0.343, 0.4, body)
    for (let i of [-1, 1]) b.box(0.23, 0.452, 0.21 * i, 0.45, 0.045, 0.027, steel)
    b.pole(0.469, 1.157, -0.222, 0.028, 0.512, 0.028, steel)
    b.box(0.328, 1.466, -0.209, 0.425, 0.273, 0.028, black, 0.038, -0.16)
    b.sign(0.328, 1.47, -0.19, 0.398, 0.236, 0.038, feed(null), {
      key: 'cart-screen',
      res: 384,
      alpha: false,
      rx: -0.16,
    })
    dispatch(b, 0.229, 0.36, 0.205, 0, loaded ? 12 : 9, 0.184)
    if (loaded) {
      filmCamera(b, -0.203, 1.083, 0.019, 0.781, 0.443)
      mirrorless(b, 0.152, 0.966, 0.082, 0.08, 0)
      b.box(-0.235, 0.416, -0.013, 0.434, 0.311, 0.354, graphite)
      for (let i of [-1, 1]) b.box(-0.235 + i * 0.197, 0.419, -0.013, 0.026, 0.327, 0.369, aluminium)
    } else {
      b.box(-0.225, 0.974, 0.015, 0.42, 0.022, 0.295, aluminium)
      b.box(-0.225, 1.113, -0.146, 0.419, 0.279, 0.021, steel, 0, -0.137)
      b.box(-0.225, 1.114, -0.133, 0.396, 0.247, 0.01, black, 0, -0.137)
      cup(b, 0.102, 0.966, 0.193, graphite)
    }
  })
}
// Recessed, circular apertures and backlit cubbies, one object per opening.
function souvenir(b, kind, ix) {
  const orange = 0xcb4716
  if (kind === 0) {
    // Plated cup, stem and its wooden plinth.
    b.box(0, 0.022, 0, 0.139, 0.041, 0.094, 0x4a3021)
    b.box(0, 0.023, 0.049, 0.101, 0.022, 0.002, 0xb79a63)
    b.metal(() => {
      b.cyl(0, 0.058, 0, 0.096, 0.027, 0.071, 0xbb8d4b)
      b.pole(0, 0.116, 0, 0.022, 0.102, 0.022, 0xe1aa51)
      b.cone(0, 0.179, 0, 0.117, 0.104, 0.106, 0xd89f45, 0, PI)
      b.cyl(0, 0.233, 0, 0.123, 0.012, 0.114, 0xeabb63)
      b.cyl(0, 0.24, 0, 0.096, 0.002, 0.089, 0x826035)
      for (let i of [-1, 1]) b.put('ring', 0.058 * i, 0.194, 0, 0.049, 0.073, 0.034, 0xc79143)
    })
  } else if (kind === 1) {
    mirrorless(b, 0, 0.003, -0.043, 0.22, ix % 3, 0.797)
  } else if (kind === 2) {
    lens(b, 0, 0.001, -0.007, ix % 3, 0.953)
  } else if (kind === 3) {
    b.round(0, 0.109, 0.003, 0.162, 0.218, 0.049, ix % 6 === 3 ? 0x943933 : 0x57514d)
    b.box(-0.067, 0.11, 0.036, 0.004, 0.194, 0.004, 0xcba45e)
    b.box(0, 0.119, 0.035, 0.099, 0.093, 0.01, 0xd9d1be)
    b.cyl(0.011, 0.118, 0.043, 0.061, 0.007, 0.061, 0xc9552e, 0, HALF)
    b.cyl(0.011, 0.118, 0.049, 0.019, 0.008, 0.019, 0xd9d1be, 0, HALF)
    b.box(0, 0.047, 0.034, 0.066, 0.007, 0.003, 0xd6b581)
  } else if (kind === 4) {
    // Compact instant camera with a slot and a viewfinder.
    b.round(0, 0.074, 0, 0.164, 0.146, 0.066, 0xe5d8b4)
    b.box(0, 0.037, 0.038, 0.149, 0.063, 0.019, 0x303938)
    b.box(0, 0.019, 0.052, 0.114, 0.007, 0.019, black)
    b.cyl(0.011, 0.079, 0.051, 0.069, 0.035, 0.069, 0x262e36, 0, HALF)
    b.cyl(0.011, 0.079, 0.073, 0.049, 0.014, 0.049, 0x536775, 0, HALF)
    b.cyl(0.011, 0.079, 0.082, 0.031, 0.009, 0.031, 0x142237, 0, HALF)
    b.cyl(-0.051, 0.094, 0.039, 0.016, 0.018, 0.016, orange, 0, HALF)
    b.box(0.043, 0.13, 0.035, 0.04, 0.016, 0.009, black)
  } else if (kind === 5) {
    b.box(0, 0.086, 0, 0.201, 0.166, 0.018, 0x20252a)
    b.box(0, 0.121, 0.011, 0.193, 0.002, 0.007, white)
    b.box(0, 0.068, 0.011, 0.19, 0.002, 0.007, white)
    for (let i of [-1, 1]) b.box(i * 0.039, 0.096, 0.011, 0.002, 0.055, 0.007, white)
    for (let i = 0; i < 5; i++) {
      b.box(-0.081 + i * 0.04, 0.155, 0.012, 0.019, 0.023, 0.008, white, 0, 0, -0.532)
      b.box(-0.081 + i * 0.04, 0.182, 0.012, 0.019, 0.021, 0.008, white, 0, 0, -0.532)
    }
    b.box(0, 0.18, 0, 0.201, 0.022, 0.019, black)
  } else if (kind === 6) {
    b.cyl(0, 0.097, 0.016, 0.193, 0.04, 0.193, 0x68716d, 0, HALF)
    b.cyl(0, 0.097, 0.041, 0.161, 0.012, 0.161, 0x9da19b, 0, HALF)
    b.cyl(0, 0.097, 0.052, 0.041, 0.009, 0.041, 0xad6741, 0, HALF)
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      b.cyl(0.054 * Math.sin(a), 0.097 + 0.054 * Math.cos(a), 0.053, 0.044, 0.013, 0.044, 0x343737, 0, HALF)
    }
  } else {
    b.round(0, 0.074, 0.002, 0.138, 0.142, 0.056, 0x25323b)
    b.cyl(0.006, 0.087, 0.035, 0.064, 0.033, 0.064, 0x47616e, 0, HALF)
    b.cyl(0.006, 0.087, 0.056, 0.038, 0.019, 0.038, 0x102535, 0, HALF)
    b.lit(-0.039, 0.111, 0.037, 0.018, 0.008, 0.008, 0xd5a973)
    b.box(0, 0.018, 0.031, 0.075, 0.006, 0.003, steel)
  }
}
export function displayCase(b, x, z, rot = 0, count = 10, rows = 4) {
  const s = rows === 5 ? 0.447 : 0.575,
    w = count * s,
    base = rows === 5 ? 0.326 : 0.344,
    H = base + s * rows + 0.024,
    scale = s / 0.575
  const wells = []
  const inside = new T.MeshStandardMaterial({
    color: 0xddded8,
    roughness: 0.44,
    side: T.BackSide,
    emissive: 0xe1ebe6,
    emissiveIntensity: 0.384,
  })
  const geom = new T.CylinderGeometry(0.207 * scale, 0.204 * scale, 0.227, 44, 1, true)
  geom.rotateX(HALF)
  b.at(x, 0, z, rot, () => {
    b.box(0, H / 2, -0.191, w + 0.076, H, 0.367, 0x5e6260)
    b.box(0, 0.164, -0.017, w + 0.079, 0.326, 0.431, 0x9a9995)
    for (let i = 0; i < count; i++) {
      const X = s * (i + 0.5 - count * 0.5)
      for (let j = 0; j < rows; j++) {
        const y = base + s * (j + 0.5),
          ix = i * rows + j
        b.lit(X, y, 0.003, s * 0.967, s * 0.966, 0.047, ix % 11 === 1 ? 0xe3e2db : 0xe5f0ee)
        b.box(X, y - s * 0.5, 0.085, s - 0.009, 0.021, 0.27, steel)
        b.sign(
          X,
          y,
          0.233,
          s - 0.007,
          s - 0.007,
          0,
          (g, W, H) => {
            const grad = g.createLinearGradient(0, 0, W * 0.53, H)
            grad.addColorStop(0, '#b5afaa')
            grad.addColorStop(0.43, '#989391')
            grad.addColorStop(1, '#83817c')
            g.fillStyle = grad
            g.fillRect(0, 0, W, H)
            g.strokeStyle = '#e5e2dd'
            g.lineWidth = 1.54
            g.beginPath()
            g.arc(W * 0.5, H * 0.499, W * 0.356, 0, TAU)
            g.stroke()
            g.globalCompositeOperation = 'destination-out'
            g.fill()
          },
          { key: 'vitro', res: 256, basic: false },
        )
        wells.push(geom.clone().translate(X, y, 0.117))
        // The right edge carries a row of gold trophies, film and compact cameras.
        const layout = [
          [4, 1, 7, 3, 4],
          [3, 7, 3, 0, 1],
          [2, 4, 1, 0, 2],
          [5, 7, 6, 0, 5],
          [1, 3, 5, 0, 4],
        ]
        const choice = rows === 5 ? layout[count - 1 - i]?.[j] : null
        const kind = choice ?? (i * 5 + j * 3 + Math.floor(i / 3)) % 8
        if ((choice !== null && choice !== undefined) || ix % 11 !== 3) {
          b.at(
            X,
            y - 0.154 * scale,
            0.137,
            ((ix % 3) - 1) * 0.124,
            () => {
              b.box(0, -0.004, 0, 0.228, 0.009, 0.122, 0xd7ddd9)
              souvenir(b, kind, ix)
            },
            scale * 0.952,
          )
        }
      }
    }
    const wall = b.mesh(mergeGeometries(wells), inside, false)
    wall.userData.noBake = true
    b.lit(0, H + 0.016, 0.222, w + 0.059, 0.035, 0.051, 0xfff4df)
    b.box(0, H + 0.062, -0.008, w + 0.126, 0.086, 0.553, white)
  })
}

// The front pane slides over the back one. The tracks stay flush with
// the cabinet, so walking past an open door always leaves a clear aisle.
function lockerDoor(W, x, z, rot, index) {
  const b = new Batch(W.scene, '6号楼 · 器材移门 ' + (index + 1))
  b.shadow = false
  const finish = 0x353e40
  withGlass(b, 0, 1.575, 0, 0.846, 1.808, 0, glazing(0xaeccd7, 0.141, 0.89))
  for (let i of [-1, 1]) {
    b.box(0.421 * i, 1.575, 0, 0.024, 1.81, 0.017, finish)
    b.box(0, 1.575 + 0.909 * i, 0.002, 0.853, 0.019, 0.024, finish)
    b.box(0.381, 1.516 + i * 0.112, 0.025, 0.013, 0.016, 0.044, aluminium)
  }
  b.pole(0.381, 1.516, 0.048, 0.018, 0.253, 0.018, aluminium)
  b.lit(0.381, 1.516, 0.059, 0.008, 0.082, 0.003, 0xc1efd2)
  const pane = b.finish()
  pane.userData.noBake = true
  pane.rotation.y = rot
  const sn = Math.sin(rot),
    cs = Math.cos(rot)
  let amount = 0
  const door = {
    x,
    z,
    sync(px, pz, y, dt = 0.016, cut = false) {
      const cross = Math.abs((px - x) * cs - (pz - z) * sn + 0.092),
        along = (px - x) * sn + (pz - z) * cs
      const open =
        y < 1.98 &&
        cross < (amount > 0.5 ? 1.11 : 0.921) &&
        along > 0 &&
        along < (amount > 0.5 ? 2.423 : 2.081)
      amount = cut
        ? open
          ? 1
          : 0
        : amount + ((open ? 1 : 0) - amount) * (1 - Math.exp(-dt * (open ? 5.917 : 2.634)))
      const u = -0.418 + amount * 0.792
      pane.position.set(x + cs * u + 0.362 * sn, 0, z - sn * u + 0.362 * cs)
    },
  }
  W.doors.push(door)
  door.sync(0, 0, 0, 0, true)
}
function lensCabinet(W, b, x, z, rot, index) {
  lockerDoor(W, x, z, rot, index)
  const w = 1.752,
    h = 2.585
  b.at(x, 0, z, rot, () => {
    b.shade(0, 0.175, 2.788, 1.077)
    b.box(0, h * 0.5, -0.236, w, h, 0.087, 0x535b5d)
    b.box(0, 0.321, 0, w, 0.614, 0.579, 0x424a4e)
    b.box(0, 0.057, 0, w - 0.03, 0.114, 0.537, black)
    for (let i of [-1, 1]) {
      b.box(i * w * 0.492, h * 0.5, 0, 0.039, h, 0.559, 0x40474b)
      b.box(i * w * 0.249, 0.344, 0.291, w * 0.493, 0.511, 0.036, body)
      b.box(i * w * 0.173, 0.518, 0.315, 0.14, 0.021, 0.013, steel)
      b.box(0, 1.575 + 0.923 * i, 0.331, 1.752, 0.026, 0.081, 0x23292e)
    }
    withGlass(b, 0.423, 1.575, 0.314, 0.842, 1.808, 0, glass)
    b.box(0.008, 1.569, 0.313, 0.017, 1.803, 0.023, 0x24292b)
    for (let j = 0; j <= 4; j++) {
      const Y = 0.644 + j * 0.463
      b.box(0, Y, 0, w, 0.039, 0.589, j === 4 ? graphite : 0x7e8589)
      b.lit(0, Y - 0.023, 0.173, w - 0.085, 0.013, 0.031, 0xf9f5e8)
      if (j === 4) continue
      b.sign(
        0,
        Y + 0.233,
        -0.188,
        w - 0.058,
        0.444,
        0,
        (g, W, H) => {
          const c = g.createLinearGradient(0, 0, 0, H)
          // A diffusing sheet behind the primes lets a viewer read the
          // silhouette even in a small finder. The feet still occlude it.
          const backlit = index === 1
          c.addColorStop(0, backlit ? '#fff9e8' : '#9faaa9')
          c.addColorStop(0.244, backlit ? '#e7e8dc' : '#788282')
          c.addColorStop(0.68, backlit ? '#bbc6c2' : '#505656')
          c.addColorStop(1, backlit ? '#56636b' : '#282f32')
          g.fillStyle = c
          g.fillRect(0, 0, W, H)
          for (let l = 0; l < 6; l++) {
            const center = (W * (l + 0.5)) / 6
            const sh = g.createRadialGradient(center, H * 0.824, 2, center, H * 0.824, H * 0.57)
            sh.addColorStop(0, backlit ? '#121a2071' : '#101516ce')
            sh.addColorStop(1, '#10151600')
            g.fillStyle = sh
            g.fillRect(center - H * 0.64, H * 0.224, H * 1.28, H * 0.776)
          }
        },
        { res: 256, key: index === 1 ? 'prime-diffuser' : 'cabinet-light', alpha: false },
      )
      const y = Y + 0.02
      if (index === 2) {
        for (let k = 0; k < 3; k++) {
          const r = k + j * 3,
            X = (k - 1) * 0.529
          const size = [0.412, 0.405, 0.398, 0.39, 0.409, 0.376][r % 6]
          b.box(X, y + 0.01, 0, 0.358, 0.018, 0.42, 0x323b40)
          filmCamera(
            b,
            X,
            y + 0.019 + size * 0.274,
            0.0115 + 0.001 * Math.sin(5 * r),
            0.194 * Math.sin(13 * r + 1) + 0.031,
            size,
            r,
            false,
          )
          if (r % 3 !== 2) {
            b.box(X + 0.18, y + 0.077, -0.034, 0.084, 0.151, 0.168, r % 4 === 1 ? 0x947754 : 0x464c4e)
            for (let m = 0; m < 4; m++)
              b.box(X + 0.18, y + 0.104 - m * 0.009, 0.052, 0.06, 0.004, 0.012, 0x14191a)
          }
        }
      } else if (index === 0 && j < 2) {
        for (let k = 0; k < 4; k++) mirrorless(b, (k - 1.5) * 0.395, y, 0.025, 0.312, k + j, 0.939)
      } else if (index === 3 && j < 3) {
        for (let k = 0; k < 4; k++) {
          const X = (k - 1.5) * 0.39
          b.box(X, y + 0.089, 0.038, 0.294, 0.178, 0.287, body)
          for (const a of [-1, 1]) {
            b.box(X + a * 0.12, y + 0.111, 0.026, 0.017, 0.148, 0.254, 0x3a4143)
            b.box(X + a * 0.098, y + 0.158, 0.034, 0.025, 0.053, 0.146, 0x151c21)
            b.box(X + a * 0.128, y + 0.058, 0.183, 0.013, 0.092, 0.006, 0x495155)
          }
          dispatch(b, X, y + 0.053, 0.183, 0, k + 4 * j, 0.104)
          b.text(X, y + 0.157, 0.182, 0.164, 0.016, 0, '98 Wh    /    14.4 V', '#b7c1ba', '#22262a', {
            res: 118,
          })
          b.box(X, y + 0.116, 0.186, 0.235, 0.053, 0.011, 0x3c4445)
          for (let l = 0; l < 4; l++)
            b.box(X - 0.079 + 0.052 * l, y + 0.115, 0.196, 0.033, 0.026, 0.011, l > k ? 0x25292c : 0x6ae1bd)
          b.pole(X - 0.093, y + 0.061, 0.183, 0.023, 0.016, 0.023, 0xa4aaa7, 0, HALF)
          b.lit(X + 0.081, y + 0.079, 0.187, 0.028, 0.011, 0.009, k % 2 ? 0xf37e3c : 0x86cc91)
        }
      } else {
        for (let k = 0; k < 6; k++) {
          const X = (k - 2.5) * 0.277,
            zoom = j + index * 5 + k
          b.box(X, y + 0.006, 0.04, 0.229, 0.021, 0.238, 0x272d30)
          if (index === 1) {
            prime(b, X, y + 0.017, 0.037, k + 6 * (j % 2), j >> 1)
            continue
          }
          lens(b, X, y + 0.017, 0.037, zoom, 1.07)
          if (index !== 3) {
            const no = [14, 18, 21, 24, 28, 35, 40, 50, 65, 85, 100, 135][k + 6 * (j % 2)]
            b.text(
              X,
              y + 0.071,
              0.103 + (zoom % 5) * 0.007,
              0.061,
              0.023,
              0,
              no + '',
              '#ffe5a5',
              '#282b2c',
              { res: 46, key: 'serial' + no, size: 0.82 },
            )
          }
        }
      }
      b.text(
        -0.274,
        Y + 0.002,
        0.301,
        0.333,
        0.043,
        0,
        ['CAMERA', 'PRIME', 'CINEMA', 'POWER'][index] + '    0' + (4 - j),
        '#f6f8ed',
        '#262b2d',
        { res: 145 },
      )
    }
    b.box(0, h + 0.037, 0, w, 0.111, 0.581, body)
    b.lit(0, h - 0.042, 0.284, w - 0.174, 0.011, 0.008, 0xedece3)
    b.sign(
      0.691,
      2.624,
      0.296,
      0.131,
      0.048,
      0,
      (g, W, H) => {
        g.fillStyle = '#202529'
        g.fillRect(0, 0, W, H)
        txt(g, 37 + index + ' %', 0.5 * W, H * 0.543, H * 0.81, '#8adbcc', 'center', en, 600)
      },
      { res: 75, alpha: false },
    )
    b.text(
      0,
      h + 0.037,
      0.293,
      1.081,
      0.085,
      0,
      ['A   /   机  身', 'B   /   定  焦  镜  头', 'C   /   电  影  机', 'D   /   供  电'][index],
      '#f4f6f1',
      '#242a2f',
      { res: 285 },
    )
    b.lit(0.761, 2.622, 0.298, 0.037, 0.012, 0.003, 0x5cfe99)
  })
}
export function gear(W) {
  const S = W.space,
    b = new Batch(W.scene, '6号楼 · 器材')
  floor(b, -12.591, -5.317, 6.938, 18.11, 'carpet', 0.009, 3.24, 0, 0xd6d6d6)
  structure(b, -12.591, 0, -5.317, 6.938, 18.11, 2, 5)
  // From the public floor to the working cage.
  partition(b, S, -16.27, 0, -10.51, 7.655, 4.256, HALF, 5)
  partition(b, S, -16.27, 0, -4.286, 1.498, 4.256, HALF, 1)
  strip(b, S, -16.27, 0, 0.876, 0.131, 5.454, 4.256, plaster)
  b.box(-16.33, 3.926, -2.68, 0.105, 0.605, 1.831, 0xd5d6d4)
  signage(b, -16.391, 3.911, -2.685, -HALF, '06', '器材管理', 'EQUIPMENT', 1.121)
  signage(b, -16.204, 1.705, -1.103, HALF, '06', '器材管理', 'EQUIPMENT', 1.15)
  for (let i = 0; i < 4; i++) lensCabinet(W, b, -9.942, -9.735 + i * 1.78, -HALF, i)
  S.add(-9.943, -7.065, 0.685, 7.148, 2.712)
  for (let i = 0; i < 6; i++)
    caseBox(b, -10.061, 0, -2.312 + i * 0.943, -HALF, 0.728, i % 3 === 0 ? 0x6a704e : 0x303a42)
  S.add(-10.057, 0.033, 0.582, 5.618, 0.563)
  for (let i = 0; i < 4; i++) {
    const X = -15.985 + i * 0.217
    b.rod(X, 0.174, 2.796, X, 1.618, 2.839, 0.041, black)
    b.rod(X + 0.034, 0.184, 2.796, X + 0.046, 1.404, 2.839, 0.019, steel)
    b.box(X, 1.462, 2.833, 0.142, 0.09, 0.098, 0x1c2327)
    b.box(X, 1.633, 2.833, 0.081, 0.226, 0.091, 0x33353a)
    b.box(X, 0.187, 2.828, 0.119, 0.07, 0.075, rubber)
  }
  b.box(-15.625, 0.121, 2.838, 1.313, 0.242, 0.531, graphite)
  S.add(-15.625, 2.838, 1.29, 0.53, 1.73)
  for (let i = 0; i < 2; i++) {
    const x = -15.638 + i * 1.25
    table(b, x, -13.414, 1.239, 0.883, 0.846, 0, 0x959794, 0x313c43)
    for (let k = 0; k < 4; k++) {
      b.box(x + (k - 1.5) * 0.259, 0.986, -13.368, 0.218, 0.255, 0.399, body)
      b.box(x + (k - 1.5) * 0.259, 1.029, -13.166, 0.184, 0.042, 0.021, 0x3c494b)
      b.lit(x + (k - 1.5) * 0.259, 1.019, -13.151, 0.089, 0.019, 0.008, k % 3 ? 0x7ecf9a : 0xf59635)
    }
  }
  S.add(-15.011, -13.414, 2.524, 0.912, 1.054)
  cart(b, -15.11, -0.309, 0.414)
  S.add(-15.11, -0.309, 1.48, 0.953, 1.129)
  tripod(b, -15.433, 1.463, 2.106, 1.74, true, 0.631)
  S.add(-15.433, 1.463, 0.769, 0.753, 1.721)
  cart(b, -15.429, -9.4, 1.652, false)
  S.add(-15.429, -9.4, 0.717, 1.517, 1.182)
  keepsakes(W, b)
  displayCase(b, -12.779, -14.032, 0, 14, 5)
  S.add(-12.779, -14.121, 6.372, 0.666, 2.654)
  for (let j = 0; j < 3; j++) surgicalLight(b, -12.61, 3.358, -10.127 + 4.152 * j, 3.125)
  b.box(-12.553, 1.009, -11.758, 0.079, 2.018, 0.079, steel)
  b.round(-12.553, 1.059, -11.758, 0.831, 1.022, 0.083, white, 0, -0.197)
  b.text(-12.55, 1.062, -11.702, 0.714, 0.614, 0, '借 还 登 记', '#2f3a44', '#eceee9', {
    rx: -0.197,
    size: 0.157,
    res: 255,
  })
  b.box(-12.554, 0.033, -11.758, 0.592, 0.066, 0.377, black)
  S.add(-12.553, -11.758, 0.736, 0.325, 1.694)
  b.finish()
  cardLibrary(W)
}
function gridConsole(b, x, z, ry = 0) {
  b.at(x, 0.76, z, ry, () => {
    b.box(0, 0.022, 0, 1.02, 0.104, 0.489, 0x25292e, 0, 0.119)
    for (let i = 0; i < 12; i++) {
      for (let k = 0; k < 3; k++)
        b.lit(
          -0.439 + i * 0.05,
          0.092 - k * 0.009,
          -0.081 + k * 0.079,
          0.042,
          0.021,
          0.056,
          k === 2 && i < 3 ? 0xf16551 : k === 1 && i < 2 ? 0x83e68f : 0xb4bfbe,
          0,
          0.119,
        )
      b.box(-0.438 + i * 0.051, 0.119, -0.182, 0.022, 0.022, 0.052, black)
    }
    for (let i = 0; i < 4; i++) {
      b.box(0.201 + i * 0.078, 0.087, -0.019, 0.031, 0.015, 0.29, black, 0, 0.119)
      b.box(0.201 + i * 0.078, 0.102, 0.095 * Math.sin(i * 4.4), 0.062, 0.042, 0.047, aluminium)
    }
  })
}
function acousticDoors(W, screen) {
  const x = -20.504,
    z = -14.69,
    w = 6.034
  const children = [-1, 1].map((sign) => {
    const b = new Batch(W.scene, '自动移门 · 隔音')
    b.shadow = false
    const attached = new Batch(b.group, '看片会 · 随门屏')
    attached.shadow = false
    hangHalf(attached, sign, screen)
    W.screeningFurniture.push(attached.finish())
    b.box(0, 1.716, 0, 3.016, 3.402, 0.104, 0xbebeb9)
    b.box(0, 0.042, 0.003, 3.014, 0.047, 0.116, 0xc5c7c6)
    b.box(-sign * 1.496, 1.716, 0.002, 0.017, 3.387, 0.119, 0xc8cac9)
    const g = b.finish()
    g.userData.noBake = true
    return g
  })
  let open = 0
  const door = {
    x,
    z,
    w,
    h: 3.412,
    rot: 0,
    children,
    sync(px, pz, y, dt = 0.016, cut = false) {
      const d = Math.abs(pz - z)
      const to = y < 2.64 && Math.abs(px - x) < 5.997 && d < 2.646 ? 1 : 0
      open = cut ? to : open + (to - open) * (1 - Math.exp(-dt * (to ? 5.892 : 3.22)))
      for (let i = 0; i < 2; i++) children[i].position.set(x + (i ? 1 : -1) * (1.508 + open * 3.039), 0, z)
    },
  }
  door.sync(0, 0, 0, 0, true)
  W.doors.push(door)
}
export function soundStage(W) {
  const S = W.space,
    b = new Batch(W.scene, '6号楼 · 灯光与发布厅')
  acousticDoors(W, installScreens(W))
  floor(b, -20.507, -20.25, 22.69, 11.113, 'cement', 0.009, 4.262)
  for (let i of [-1, 1]) {
    const x = i < 0 ? -27.713 : -13.295
    strip(b, S, x, 0, -14.69, 8.534, 0.225, 4.269, white)
  }
  strip(b, S, -20.501, 3.417, -14.69, 6, 0.234, 0.847, white)
  strip(b, S, -20.503, 0, -25.426, 14.88, 0.348, 4.268, 0xc6cac9)
  // Sound locks flank the real working slider. The sliding halves can still
  // pass behind the casing as the visitor moves into the studio.
  for (const sign of [-1, 1]) {
    const x = -20.504 + sign * 3.548
    b.box(x, 1.746, -14.561, 0.977, 3.501, 0.027, 0x3a3938)
    b.box(x, 1.636, -14.541, 0.859, 3.256, 0.027, 0x242629)
    for (const a of [-1, 1]) b.box(x + 0.457 * a, 1.753, -14.518, 0.038, 3.507, 0.066, 0x777574)
    b.box(x, 3.335, -14.511, 0.929, 0.057, 0.068, 0x615f5b)
    b.box(x - sign * 0.344, 1.182, -14.514, 0.021, 0.43, 0.027, steel)
    b.box(x - sign * 0.347, 1.194, -14.471, 0.026, 0.319, 0.053, aluminium)
    b.box(x + sign * 0.544, 1.807, -14.438, 0.133, 3.604, 0.323, plaster)
    b.box(x, 3.327, -14.459, 0.317, 0.133, 0.067, 0x325e50)
    b.text(x, 3.328, -14.423, 0.269, 0.084, 0, 'EXIT', '#ecffec', '#277453', { res: 96 })
    b.shade(x, -14.447, 1.203, 0.64, 0.033)
  }
  b.box(...doorHeader, 0xc6c4c0)
  b.box(-20.505, 3.486, -14.489, 6.034, 0.04, 0.104, 0x646360)
  // Shallow acoustic canopy meets the underside of the projection booth.
  b.box(-20.736, 4.108, -13.734, 8.081, 0.136, 3.031, 0xcbd0cd)
  b.box(-20.74, 3.913, -12.214, 8.135, 0.443, 0.159, plaster)
  b.box(-20.74, 3.694, -12.197, 8.13, 0.038, 0.185, 0x8f9392)
  b.box(-19.174, 4.173, -12.194, 5.016, 0.068, 0.18, steel)
  for (const x of [-22.833, -20.526, -18.181]) {
    b.box(x, 3.864, -13.497, 0.211, 0.361, 2.525, plaster)
    b.lit(x + 0.121, 3.979, -13.449, 0.038, 0.029, 2.272, 0xfffdf2)
    b.cyl(x, 3.66, -12.274, 0.097, 0.035, 0.097, 0x908f89)
  }
  b.box(-20.502, 1.965, -25.172, 7.64, 2.181, 0.116, 0x15202a)
  const screen = canvas(1024, 280, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#132446')
    sky.addColorStop(0.36, '#397e8b')
    sky.addColorStop(0.68, '#d7a66f')
    sky.addColorStop(1, '#35556b')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    const r = random(61351)
    g.fillStyle = '#fff9db'
    g.beginPath()
    g.arc(w * 0.774, h * 0.487, h * 0.181, 0, TAU)
    g.fill()
    for (let j = 0; j < 6; j++) {
      g.beginPath()
      g.moveTo(0, h)
      for (let i = 0; i <= 256; i++) {
        const x = i / 256,
          y =
            0.73 +
            0.077 * j -
            (0.297 - j * 0.023) * Math.sin(x * 6.45 + 0.163 * j + 0.29) -
            0.099 * Math.sin(x * 23.1 + j * 0.87) -
            0.075 * r()
        g.lineTo(x * w, y * h)
      }
      g.lineTo(w, h)
      g.fillStyle = ['#456074', '#35576d', '#2c5259', '#264359', '#14303e', '#0e2434'][j]
      g.fill()
    }
    txt(g, '无 限 进 步', w * 0.5, h * 0.465, h * 0.177, '#ffffff', 'center', cn, 800)
    txt(g, 'M E D I A S T O R M', w * 0.497, h * 0.609, h * 0.047, '#e3e7e5')
  })
  const film = new T.MeshBasicMaterial({ map: texture(screen), toneMapped: false })
  b.plane(-20.507, 1.965, -25.101, 7.558, 2.092, 0, 0, film)
  W.stageScreen = film
  const stageBase = solid(0x9b9a92, {
    roughness: 0.684,
    metalness: 0.04,
    emissive: 0xffe7d3,
    emissiveIntensity: 0.28,
  })
  W.stageSurface = stageBase
  b.plane(-20.546, 0.014, -22.941, 10.642, 4.512, 0, -HALF, stageBase)
  const lamps = new T.MeshBasicMaterial({ color: 0xfff4d3, toneMapped: false })
  b.plane(-20.499, 3.962, -21.436, 13.995, 7.849, 0, HALF, lamps)
  W.lightPanel = lamps
  for (let j = -3; j <= 3; j++) b.box(-20.498 + j * 2.001, 3.974, -21.439, 0.048, 0.06, 7.87, steel)
  for (let j of [-1, 1]) {
    b.box(-20.498, 3.953, -21.437 + 3.938 * j, 14.055, 0.053, 0.064, steel)
    const x = -20.504 + j * 6.677
    strip(b, S, x, 0, -22.639, 0.149, 5.388, 4.255, 0xb6bcbf)
    b.box(x - j * 0.087, 1.576, -22.693, 0.062, 1.872, 3.347, 0xa3acad)
    withGlass(b, x - j * 0.141, 1.574, -22.693, 3.288, 1.82, -j * HALF, frost)
    b.at(x - j * 0.736, 0, -23.023, 0, () => lightStand(b, 0, 0, 3.9, -j * 0.748, true), 0.727)
    S.add(x - j * 0.736, -23.023, 0.853, 0.82, 3.047)
    b.at(-20.527 + j * 4.428, 0, -19.702, 0, () => lightStand(b, 0, 0, 3.415, -j * 1.801, false), 0.723)
    S.add(-20.527 + j * 4.428, -19.702, 0.702, 0.711, 2.606)
  }
  signage(b, -16.866, 1.619, -14.423, 0, '01', '演播间', 'PRESENTATION', 1.281)
  tripod(b, -22.644, -18.811, 2.018, 2.736, true, 0.69, screen)
  S.add(-22.644, -18.811, 0.811, 0.821, 1.676)
  table(b, -18.522, -17.011, 2.785, 0.921, 0.753, PI, white, steel)
  gridConsole(b, -18.926, -17.071, PI)
  monitor(b, -17.94, 0.756, -16.876, PI, 1, 0.44)
  S.add(-18.522, -17.011, 2.785, 0.921, 1.179)
  cart(b, -24.633, -19.553, 1.319)
  S.add(-24.633, -19.553, 1.226, 1.504, 1.364)
  b.at(-22.723, 0, -22.421, -0.623, () => chair(b, 0, 0, 0, true), 0.849)
  S.add(-22.723, -22.421, 0.582, 0.624, 1.085)
  for (let j = 0; j < 3; j++)
    caseBox(b, -25.581 + j * 0.897, 0, -15.514, PI, 0.738, j % 2 ? 0x9b4a23 : graphite)
  S.add(-24.591, -15.53, 2.81, 0.599, 0.605)
  // Daylight demonstration bench and a separate switching bay.
  partition(b, S, -27.511, 0, -21.602, 8.599, 4.244, HALF, 6)
  partition(b, S, -13.502, 0, -22.3, 7.219, 4.227, HALF, 4)
  table(b, -11.089, -22.964, 3.026, 0.892, 0.733, -HALF)
  S.add(-11.101, -22.964, 1.945, 3.024, 1.207)
  monitor(b, -10.921, 0.734, -22.243, -HALF, 2, 0.519)
  monitor(b, -10.921, 0.734, -23.322, -HALF, 0, 0.519)
  gridConsole(b, -11.279, -22.973, -HALF)
  swivel(b, -11.99, -22.833, HALF + 0.123, 1)
  for (let i = 0; i < 4; i++) {
    const z = -24.813 + i * 2.062
    table(b, -30.68, z, 1.964, 0.952, 0.791, HALF, white, steel)
    S.add(-30.68, z, 0.962, 1.971, 1.211)
    for (let k = 0; k <= 4; k++)
      bottle(b, -30.498, 0.797, z - 0.483 + k * 0.25, k % 2 ? 0x8ab7c5 : 0x855737, true, 0.198 + k * 0.027)
    b.box(-30.657, 0.828, z + 0.721, 0.302, 0.072, 0.266, white)
    b.pole(-30.662, 1.039, z + 0.734, 0.039, 0.415, 0.039, steel)
    b.pole(-30.56, 1.244, z + 0.731, 0.089, 0.271, 0.089, plaster, 0, 0, 0.112)
    b.box(-30.631, 1.188, z + 0.729, 0.188, 0.054, 0.047, black)
    b.pole(-30.589, 1.364, z + 0.733, 0.062, 0.069, 0.062, black)
  }
  structure(b, -29.788, 0, -20.233, 4.112, 11.205, 1, 3)
  structure(b, -11.287, 0, -20.233, 4.048, 11.205, 1, 3)
  b.finish()
}
