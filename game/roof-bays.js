// A visual approximation of the stepped facade in the two public aerial shots.
// The forward glass bay keeps its original eave and the maximum hall height
// stays fixed. Keep the bearing lines independent of the skylight spacing.
export function hallProfile(recess = 9.72, step = 1.084) {
  const width = 21.333,
    x = 19.498,
    depth = 48.098,
    z = -2
  const north = z - depth / 2,
    front = z + depth / 2
  const low = 8.536,
    peak = 13.027
  if (
    !Number.isFinite(step) ||
    step < 0.56 ||
    step > 1.65 ||
    !Number.isFinite(recess) ||
    recess < 7.1 ||
    recess > 11.35
  ) {
    throw new RangeError('The setback must stay between the last two hall frames')
  }
  const joint = front - recess
  const eave = low + step,
    rise = peak - eave
  const frames = Array.from({ length: 9 }, (_, j) => north + (depth * j) / 8)
  const main = {
    start: north,
    end: joint,
    length: joint - north,
    z: (north + joint) / 2,
    eave,
    frames: frames.filter((p) => p < joint),
  }
  const apron = {
    start: joint,
    end: front,
    length: recess,
    z: (front + joint) / 2,
    eave: low,
    frames: frames.filter((p) => p >= joint),
  }
  const margin = 5.58
  const run = main.length - 2 * margin
  const intervals = Math.ceil(run / 1.71)
  const bars = Array.from({ length: intervals + 1 }, (_, j) => main.start + margin + (run * j) / intervals)
  return {
    x,
    width,
    depth,
    rise,
    peak,
    step,
    joint,
    main,
    apron,
    light: { width: 4.913, z: main.z, length: run, margin, bars },
  }
}
