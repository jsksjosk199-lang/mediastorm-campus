// Bind a strand or edge once at rest. A supporting point can lie on a vertex,
// an edge, or inside a face. Collapse duplicate joints before quantising.
export function weightsAt(m, contact) {
  const weights = new Map()
  for (let j = 0; j < contact.length; j += 2) {
    const v = 4 * contact[j],
      w = contact[j + 1]
    for (let i = 0; i < 4; i++) {
      const a = m.skin[v + i],
        p = m.weights[v + i] * w
      if (p > 0.00001) weights.set(a, p + (weights.get(a) || 0))
    }
  }
  const skin = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sum = skin.reduce((n, x) => n + x[1], 0)
  return skin.map(([i, w]) => [i, w / sum])
}
export function anchored(m, x, y, z, tint, binding) {
  const k = 4 * m.n
  m.vert(x, y, z, tint)
  for (let i = 0; i < 4; i++) {
    m.skin[k + i] = binding[i]?.[0] ?? 0
    m.weights[k + i] = binding[i]?.[1] ?? 0
  }
}
