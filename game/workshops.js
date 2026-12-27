// The strip behind the walkable campus is only visible from outside the
// fence. Model the large roof silhouettes and recessed window bands here;
// the rectangles below are an interpretation of the aerial, not floor plans.
const chalk = 0xe2e1dd
const casing = 0xbcc1c0
const graphite = 0x252e38
const coral = 0xbb431e
const half = Math.PI / 2

// Thin silver edges, blue-black panels and a separate mechanical bay.
function collectors(b, x, y, z, width, depth, rows) {
  const pitch = depth / rows
  const cols = Math.max(3, Math.round(width / 2.85))
  b.box(x, y + 0.13, z, width, 0.22, depth, graphite)
  for (let i = 0; i < rows; i++) {
    const a = z + (i - (rows - 1) / 2) * pitch
    b.box(x, y + 0.47, a, width, 0.105, pitch - 0.1, i % 2 ? 0x20283d : 0x22334c, 0, 0.112)
    b.box(x, y + 0.55 - pitch * 0.053, a + pitch * 0.482, width, 0.074, 0.082, 0x78868f)
  }
  for (let i = 0; i <= cols; i++)
    b.box(x + (i / cols - 0.5) * width, y + 0.55, z, 0.051, 0.123, depth, 0x667587)
}

function parapet(b, w, d, y) {
  b.box(0, y - 0.041, 0, w + 0.34, 0.481, d + 0.37, chalk)
  b.box(0, y + 0.2, 0, w - 0.245, 0.092, d - 0.234, 0x41454c)
  for (const edge of [-1, 1]) {
    b.box(0, y + 0.34, edge * d * 0.5, w + 0.19, 0.442, 0.19, casing)
    b.box(edge * w * 0.5, y + 0.34, 0, 0.183, 0.442, d, casing)
  }
}
function ribbon(b, x, z, yaw, span, levels) {
  b.at(x, 0, z, yaw, () => {
    for (let j = 0; j < levels; j++) {
      const y = 2.204 + j * 3.83
      b.box(0, y, 0, span - 0.498, 2.144, 0.114, j === 1 ? 0x36434b : 0x2a353b)
      b.box(0, y - 1.033, 0.34, span + 0.162, 0.157, 0.789, chalk)
      b.box(0, y + 1.155, 0.186, span + 0.213, 0.303, 0.66, chalk)
      const n = bayCount(span)
      for (let i = 1; i < n; i++) {
        const X = span * (i / n - 0.5)
        if ((i + j) % 7 === 1) b.box(X - span / (n * 2), y + 0.34, 0.068, span / n, 1.225, 0.034, 0x748182)
        b.box(X, y, 0.117, i % 4 ? 0.055 : 0.242, 2.18, 0.252, i % 4 ? 0x333b44 : chalk)
      }
    }
  })
}

// Set the wings back from the service lane. The angled wing and the taller
// one form a V against the short glazed connector instead of lining up.
function offices(b, x, z, yaw, w, d, levels, front) {
  const h = levels * 3.83 + 0.34
  b.at(x, 0, z, yaw, () => {
    b.box(0, h / 2, 0, w, h, d, 0xd3d5d4)
    parapet(b, w, d, h)
    ribbon(b, 0, d / 2, 0, w, levels)
    ribbon(b, -w / 2, 0, -half, d, levels)
    ribbon(b, 0, -d / 2, Math.PI, w, levels)
    if (front) ribbon(b, w / 2, 0, half, d, levels)
    for (const k of [-1, 1]) {
      b.box(k * (w * 0.5 - 0.312), h * 0.5, 0, 0.648, h, d + 0.291, chalk)
      b.box(k * (w * 0.5 - 0.263), h * 0.5, d * 0.5, 0.472, h, 1.048, chalk)
    }
    const r = d - 2.36
    collectors(b, -w * 0.215, h + 0.25, 0, w * 0.459, r, 3)
    collectors(b, w * 0.366, h + 0.25, 0, w * 0.184, r, 3)
    for (const u of [0, 1]) {
      b.box(w * 0.14, h + 0.656, u * 2.03 - 0.5, 2.221, 0.81, 1.376, 0x909596)
      b.box(w * 0.14, h + 1.096, u * 2.03 - 0.5, 1.387, 0.102, 1.061, 0x373b39)
    }
    if (front) {
      b.box(-w * 0.23, 2.078, d * 0.5 + 0.231, 6.82, 4.155, 0.54, graphite)
      b.box(-w * 0.23, 4.361, d * 0.5 + 3.582, 6.196, 0.399, 7.22, 0xf78721)
      b.box(-w * 0.23 - 3.035, 2.151, d * 0.5 + 3.582, 0.254, 4.277, 7.22, coral)
    }
  })
}

// Minimal dimensions shared with the evening windows.
export const rearWings = [
  [19.055, -50.898, 0, 31.364, 16.897, 4, false],
  [53.696, -29.614, -half, 34.813, 10.973, 3, false],
  [61.232, 15.71, -0.553, 22.815, 11.884, 3, true],
]
export const bayCount = (span) => Math.max(4, Math.round(span / 1.84))

export function workshops(b) {
  // The long loading hall has an orange undercroft and pale metal doors.
  b.at(-17.3, 0, -51.367, 0, () => {
    const w = 35.028,
      d = 17.481
    b.box(0, 5.486, 0, w, 10.972, d, 0x964535)
    b.box(0, 2.034, d / 2, w, 4.068, 0.231, 0xcd531d)
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 5.621
      b.box(x, 7.119, d / 2 + 0.101, 5.492, 6.141, 0.229, graphite)
      b.box(x, 7.145, d / 2 + 0.242, 5.213, 5.903, 0.192, j % 2 ? 0xdcdeda : 0xcfd1cf)
      b.box(x, 2, d / 2 + 0.157, 5.024, 3.682, 0.252, j === 3 ? graphite : 0xae4821)
    }
    parapet(b, w, d, 10.946)
    collectors(b, 0, 11.193, -2.971, 31.674, 8.311, 3)
    b.box(0, 10.527, d / 2 + 0.39, w + 0.55, 0.794, 1.34, graphite)
  })
  for (const profile of rearWings) offices(b, ...profile)
  // The path meets the trees at the boundary, beyond the playable court.
  b.box(60.727, -0.068, -2.5, 27.613, 0.104, 70.3, 0x9ba29a)
  b.box(59.883, 0.013, 3.2, 25.821, 0.042, 5.336, 0xbac0bc, -0.158)
  b.box(62.166, 0.043, 30.142, 5.82, 0.1, 20.056, 0xbbc0bc, -0.55)
  b.box(47.417, 1.998, -10, 1.937, 4.103, 8.172, coral)
  b.box(50.619, 4.169, -10, 8.156, 0.347, 8.172, 0xd65119)
}
