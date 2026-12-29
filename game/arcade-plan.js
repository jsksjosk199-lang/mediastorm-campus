// Coordinates and spacing for the six covers, in the same x/z system as data.js.
// [centre x, centre z, width, depth, glazed, height at the underside].
// Keep the spacing of the turns. The last bay is not a uniform repeat.
export const canopyPlan = {
  walk: [0.218, 30.442, 7.807, 25.854, 1, 4.308],
  turn: [-11.118, 25.499, 14.79, 5.553, 1, 4.308],
  street: [16.641, 46.086, 40.745, 5.676, 0, 4.308],
  gate: [0, -30.444, 10.267, 8.401, 1, 4.308],
  court: [0, 12.604, 18.883, 9.92, 0, 4.308],
  end: [0, -24.332, 18.873, 3.912, 0, 4.37],
}

export function canopyGrid(w, d) {
  return [Math.max(1, Math.round(w / 1.187)), Math.max(1, Math.round(d / 1.248))]
}

// The callback receives the same box for the renderer and pedestrian collision.
// Keeping the support lines explicit leaves both entrances and the cross path open.
export function approachColumns(place) {
  for (const x of [-3.118, 3.399]) {
    for (const z of [18.273, 22.97, 28.513, 35.453, 41.242, 47.898]) place(x, z, 0.552, 0.931, 4.438)
  }
  for (const z of [23.113, 27.917]) for (const x of [-17.679, -10.768]) place(x, z, 0.914, 0.535, 4.438)
  for (const z of [43.997, 48.244])
    for (const x of [9.604, 15.599, 21.597, 27.599, 33.629]) place(x, z, 0.914, 0.535, 4.438)
  for (const x of [-4.536, 4.536]) for (const z of [-28.211, -34.923]) place(x, z, 0.914, 0.535, 4.438)
}
