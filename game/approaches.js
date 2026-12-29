// The two gaps in the south rail are also entrances to the exterior set.
// These game-only placards and hotspots do not describe real-world facilities.
export const walks = [
  { centre: -2.238, half: 2.015, mouth: 2.14, side: -1, name: '上摄影车', action: 'carGate', icon: 'car' },
  {
    centre: 34.44,
    half: 2.34,
    mouth: 3.31,
    side: 1,
    name: '去江面航拍',
    action: 'boatGate',
    icon: 'drone',
  },
]
export const boardingZ = 64.08
export const signPosition = ({ centre, side, mouth }) => centre + side * (mouth + 0.74)
export const perimeter = { x0: -46.2, x1: 44.2, z0: -35.6, z1: 65.79 }
export const beyond = { edge: true }

export function blockedHint(a, body) {
  if (!body || a.y > 0.8 || a.y < -0.49) return ''
  if (body.pond) return '这里是水院 · 沿池边走'
  if (body.edge) {
    if (a.z > perimeter.z1 - 1 && walks.some((g) => Math.abs(a.x - g.centre) < g.mouth)) return ''
    return '到园区边了 · 南门能出外景'
  }
  if (!body.glass) return ''
  if (body.x0 < -46) return '河边有护栏 · 沿岸走'
  if (Math.abs(body.x0) > 8 && Math.abs(body.x0) < 10 && body.z1 - body.z0 > 3)
    return '这是玻璃 · 入口在红廊下'
  return '前面是玻璃 · 沿窗找门'
}
