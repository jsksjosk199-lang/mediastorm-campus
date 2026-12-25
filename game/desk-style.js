import { T, clamp } from './kit.js'

// Hair tints are linear multipliers relative to the underlying dark dye.
// Sweep is measured from the pinned roots. Lift, width and turn do not
// transform the skull or the eyelid/eyewear contact points.
const styles = [
  // sweep, lift, width, curl, R, G, B
  [8, 10, 0.067, 3, 2.37, 1.91, 1.74],
  [-13, 10, 0.027, -2, 0.77, 0.73, 0.67],
  [4, 11, 0.014, 3, 1.7, 1.2, 0.92],
  [6, 8, 0.008, 2, 0.58, 0.51, 0.47],
  [-3, 6, 0.022, 5, 1.42, 1.26, 1.19],
  [0, 0, 0, 0, 0.66, 0.62, 0.59],
  [1, 7, 0.038, 5, 0.41, 0.52, 0.66],
  [0, 0, 0, 0, 0.95, 0.91, 0.74],
  [6, 8, 0.042, -4, 1.35, 0.81, 0.67],
  [-9, 8, 0.029, 2, 1.63, 1.15, 0.83],
  [6, 8, 0.038, 2, 1.43, 1.26, 1.26],
  [3, 1, 0.014, -1, 0.82, 0.83, 0.92],
  [-7, 12, 0.027, -6, 0.87, 0.97, 1.09],
]
export const noGlasses = (index) => index === 1 || index === 10
export function hiddenPart(index, layer, v, parts) {
  if (layer === 5) return true
  // Stow frame and headset triangles in every LOD, not just the close-up.
  if (layer === 4 && noGlasses(index)) return true
  return index === 8 && v >= parts[2] && v < parts[3]
}
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
export function deskStyle(g, index, parts) {
  const [start, hat, monitor, after] = parts
  const [sweep, lift, grow, curl, red, green, blue] = styles[index]
  const { position: p, normal: n, color: c } = g.attributes
  const target = new T.Color(index === 5 ? 0xac4a29 : 0x22616c)
  for (let i = start; i < hat; i++) {
    const x = p.getX(i) * 1000,
      y = p.getY(i) * 1000 - 1642,
      z = p.getZ(i) * 1000
    const front = smooth((z - 3) / 81)
    const rooted = 1 - 0.94 * front * smooth((97 - y) / 47)
    const w = smooth((y - 8) / 111) * rooted
    const loose = smooth((-y - 37) / 125)
    const phase = 0.056 * y + 0.026 * z + index
    const wisp = loose * curl * Math.sin(phase)
    const tip = Math.sin(0.041 * x + phase * 0.41) * curl
    const quiff = smooth((y - 23) / 78) * front * rooted
    const dx = w * (sweep + x * grow) + wisp - 0.37 * quiff * tip
    const dy = w * (lift + 0.37 * tip) + quiff * (lift * 0.47 + tip) - loose * tip * 0.58
    const dz = front * w * (lift * 0.366) + wisp * 0.42 + quiff * tip * 0.315
    p.setXYZ(i, (x + dx) * 0.001, (y + 1642 + dy) * 0.001, (z + dz) * 0.001)
    const nx = n.getX(i),
      nz = n.getZ(i)
    const twist = -(0.0092 * sweep * w + 0.013 * wisp)
    const ny = n.getY(i) + nx * twist
    const scale = 1 / (Math.hypot(nx, ny, nz) || 1)
    n.setXYZ(i, nx * scale, ny * scale, nz * scale)
    const frost = index === 4 ? smooth((Math.abs(x) - 38) / 32) * (1 - smooth((y - 6) / 61)) * 0.052 : 0
    c.setXYZ(i, c.getX(i) * red + frost, c.getY(i) * green + frost, c.getZ(i) * blue + frost)
  }
  for (let i = hat; i < monitor; i++) {
    const r = c.getX(i),
      b = c.getZ(i)
    if (index === 5) {
      if (r > b * 1.5 && r > 0.018) {
        const scale = r / 0.49
        c.setXYZ(i, target.r * scale, target.g * scale, target.b * scale)
      }
    }
    if (index === 7) {
      if (r > b * 1.38 && r < 0.72) {
        const scale = r / 0.16
        c.setXYZ(i, target.r * scale, target.g * scale, target.b * scale)
      }
      const w = smooth((p.getY(i) - 1.68) / 0.048)
      p.setXYZ(i, p.getX(i) - 0.009 * w, p.getY(i) + 0.006 * w, p.getZ(i) - 0.012 * w)
    }
  }
  if (index === 11) {
    for (let i = monitor; i < after; i++) {
      const px = Math.abs(p.getX(i)),
        edge = smooth((px - 0.098) / 0.009)
      const strap = smooth((p.getY(i) - 1.686) / 0.045)
      const k = 0.074 * strap + 0.39 * edge
      if (c.getX(i) < 0.092) c.setXYZ(i, c.getX(i) + k, c.getY(i) + k * 0.901, c.getZ(i) + k * 0.785)
    }
  }
}
