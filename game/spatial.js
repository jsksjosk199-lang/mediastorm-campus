// Math-only entry point for geometry shared between the game and Node bakers.
import * as T from 'three'
export { T }
export const PI = Math.PI,
  TAU = PI * 2,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
