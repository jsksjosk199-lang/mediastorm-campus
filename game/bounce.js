// A half-space, off-axis lens for rainwater and river reflections.
// Clip to the local tangent plane; only a shallow proxy scene is visited.
// The lookup matrix belongs to the same reflected frame as the texture.
import { T, V } from './kit.js'
import { up } from './stagecraft.js'

// Reflect a perspective camera in a plane and fold that plane into the
// projection's near clip. The lookup coordinates use the unclipped rows.
export function planeCamera() {
  const a = V(),
    dir = V(),
    plane = new T.Plane(),
    clip = new T.Vector4(),
    q = new T.Vector4()
  return function place(c, point, normal, mirror, matrix, gap = 0.013) {
    const h = normal.dot(a.subVectors(c.position, point))
    if (h < 0.045) return false
    mirror.position.copy(c.position).addScaledVector(normal, -2 * h)
    mirror.up.copy(up).applyQuaternion(c.quaternion).reflect(normal)
    mirror.lookAt(c.getWorldDirection(dir).reflect(normal).add(mirror.position))
    mirror.near = c.near
    mirror.far = c.far
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(c.projectionMatrix)
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    plane.setFromNormalAndCoplanarPoint(normal, point)
    plane.constant -= gap
    plane.applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
    const p = mirror.projectionMatrix.elements
    q.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
    const f = clip.dot(q)
    if (f <= 0.001) return false
    clip.multiplyScalar(2 / f)
    p[2] = clip.x
    p[6] = clip.y
    p[10] = clip.z + 1 - 0.000056
    p[14] = clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    return true
  }
}

export function reflector(g, root, label) {
  const { renderer: r, world: W } = g
  const half = r.extensions.has('EXT_color_buffer_float')
  const rt = new T.WebGLRenderTarget(4, 4, {
    type: half ? T.HalfFloatType : T.UnsignedByteType,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  })
  rt.texture.name = label
  const mirror = new T.PerspectiveCamera(),
    scene = new T.Scene()
  const rootSky = W.air.dome.clone()
  rootSky.name = '反射天光'
  // Independent sky origin avoids drifting reflections when viewing the river
  // from the elevated span. The source group stays parented to the main scene.
  scene.add(rootSky)
  scene.children.push(root)
  const uniforms = {
    bounceMap: { value: rt.texture },
    bounceTransform: { value: new T.Matrix4() },
    bounceGrid: { value: new T.Vector2(0.001, 0.002) },
    bounceReady: { value: 0 },
  }
  const place = planeCamera(),
    size = new T.Vector2()
  function draw(c, point, normal = up, res = 0.39) {
    if (!place(c, point, normal, mirror, uniforms.bounceTransform.value)) {
      uniforms.bounceReady.value = 0
      return
    }
    r.getDrawingBufferSize(size)
    const scale = Math.min(res, 1136 / size.x, 668 / size.y)
    const w = Math.max(64, Math.ceil(size.x * scale)),
      hgt = Math.max(64, Math.ceil(size.y * scale))
    if (rt.width !== w || rt.height !== hgt) {
      rt.setSize(w, hgt)
      uniforms.bounceGrid.value.set(1 / w, 1 / hgt)
    }
    rootSky.position.copy(mirror.position)
    const old = r.getRenderTarget(),
      shadows = r.shadowMap.enabled
    try {
      r.shadowMap.enabled = false
      r.setRenderTarget(rt)
      r.render(scene, mirror)
      uniforms.bounceReady.value = 1
    } finally {
      r.setRenderTarget(old)
      r.shadowMap.enabled = shadows
    }
  }
  return { uniforms, draw, scene, mirror, rt }
}
export const bounceShader = `
uniform sampler2D bounceMap;
uniform mat4 bounceTransform;
uniform float bounceReady;
uniform vec2 bounceGrid;
vec2 bounceCoord(vec3 pos){
 vec4 q=bounceTransform*vec4(pos,1.);
 return .5+.5*q.xy/max(.0001,q.w);
}
float bounceWeight(vec2 uv){
 vec2 d=min(uv,1.-uv);
 return bounceReady*smoothstep(0.,.054,min(d.x,d.y));
}
`
