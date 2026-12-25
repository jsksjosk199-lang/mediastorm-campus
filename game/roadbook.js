// Geographic markers are distances along the centreline in metres.
// The numbered route is fictional. No addresses or public-road directions.
export const sets = [
  { name: '园区南门', short: '南门', start: 2500, entry: 0 },
  { name: '江岸引桥', short: '引桥', start: 163, entry: 282 },
  { name: '逐光大桥', short: '东桥', start: 399, entry: 452 },
  { name: '江滨大道', short: '江滨', start: 812, entry: 902 },
  { name: '码头匝道', short: '码头', start: 1134, entry: 1208 },
  { name: '流光隧道', short: '隧道', start: 1344, entry: 1390 },
  { name: '回声湾', short: '西湾', start: 1641, entry: 1702 },
  { name: '赤霞大桥', short: '西桥', start: 1814, entry: 1863 },
  { name: '厂区西路', short: '西路', start: 2234, entry: 2297 },
]
export function locationOf(s) {
  for (let i = sets.length - 1; i > 0; i--) if (s >= sets[i].start && s < sets[0].start) return i
  return 0
}
export const assignments = [
  { zone: 2, mode: 0, name: '东桥跟车', direction: '跟车穿过白色索塔', entry: 475, from: 421, to: 768 },
  {
    zone: 5,
    mode: 1,
    name: '隧道主观',
    direction: '从驾驶位拍隧道灯带',
    entry: 1421,
    from: 1414,
    to: 1631,
  },
  {
    zone: 7,
    mode: 4,
    name: '西桥摇臂',
    direction: '用摇臂带出红色桥拱',
    entry: 1914,
    from: 1861,
    to: 2181,
  },
]
export function collected(album) {
  return assignments.map(
    (task) => album.find((p) => p.unit === task.zone && p.rig === task.mode && p.take)?.id || 0,
  )
}
export function opportunity(s, mode) {
  return assignments.findIndex((t) => t.mode === mode && s >= t.from && s <= t.to)
}
