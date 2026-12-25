// Small static-batch builder for the exterior set. Vertices are interleaved.
// All positions are local and all distances (including UVs) are in metres.
// Local axes are right, up, ahead (-Z), like a Three perspective camera.
import { occlusion } from './dayprint.js'
import { T, V } from './spatial.js'

export const right = V(1, 0, 0),
  up = V(0, 1, 0),
  ahead = V(0, 0, -1)
const v1 = V(),
  v2 = V(),
  v3 = V()
const cache = new Map()
export function ink(hex, style = 0, choice = 0, scale = 1, detail = 0) {
  const c = hex?.isColor ? hex : new T.Color(hex)
  return [c.r, c.g, c.b, style, choice, scale, detail]
}
const paint = (v) => {
  if (Array.isArray(v)) return v
  if (!cache.has(v)) cache.set(v, ink(v))
  return cache.get(v)
}
export class Faces {
  constructor() {
    this.size = 0
    this.capacity = 512
    this.vertices = new Float32Array(this.capacity * 15)
    this.index = []
  }
  vertex(p, n, u, v, skin) {
    if (this.size === this.capacity) {
      this.capacity *= 2
      const b = new Float32Array(this.capacity * 15)
      b.set(this.vertices)
      this.vertices = b
    }
    const a = this.vertices,
      i = this.size * 15
    a[i] = p.x
    a[i + 1] = p.y
    a[i + 2] = p.z
    a[i + 3] = n.x
    a[i + 4] = n.y
    a[i + 5] = n.z
    a[i + 6] = u
    a[i + 7] = v
    for (let k = 0; k < 7; k++) a[i + 8 + k] = skin[k]
    return this.size++
  }
  face(a, b, c, d, skin, width = a.distanceTo(b), height = b.distanceTo(c), normal = null, u0 = 0, v0 = 0) {
    const n = normal || v3.crossVectors(v1.subVectors(b, a), v2.subVectors(d, a)).normalize()
    const s = paint(skin)
    const i = this.vertex(a, n, u0, v0, s)
    this.vertex(b, n, u0 + width, v0, s)
    this.vertex(c, n, u0 + width, v0 + height, s)
    this.vertex(d, n, u0, v0 + height, s)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  tri(a, b, c, skin, normal = null) {
    const n = normal || v3.crossVectors(v1.subVectors(b, a), v2.subVectors(c, a)).normalize()
    const s = paint(skin)
    const i = this.vertex(a, n, 0, 0, s)
    this.vertex(b, n, a.distanceTo(b), 0, s)
    this.vertex(c, n, 0, a.distanceTo(c), s)
    this.index.push(i, i + 1, i + 2)
  }
  // Right-handed (r × u = -f); visible caps can be culled at compile time.
  box(p, w, h, l, skin, r = right, u = up, f = ahead, caps = 63) {
    const corner = (x, y, z) =>
      p
        .clone()
        .addScaledVector(r, x * w * 0.5)
        .addScaledVector(u, y * h * 0.5)
        .addScaledVector(f, z * l * 0.5)
    const A = corner(-1, -1, -1),
      B = corner(1, -1, -1),
      C = corner(1, 1, -1),
      D = corner(-1, 1, -1),
      E = corner(-1, -1, 1),
      F = corner(1, -1, 1),
      G = corner(1, 1, 1),
      H = corner(-1, 1, 1)
    if (caps & 1) this.face(A, B, C, D, skin, w, h)
    if (caps & 2) this.face(F, E, H, G, skin, w, h)
    if (caps & 4) this.face(B, F, G, C, skin, l, h)
    if (caps & 8) this.face(E, A, D, H, skin, l, h)
    if (caps & 16) this.face(D, C, G, H, skin, w, l)
    if (caps & 32) this.face(E, F, B, A, skin, w, l)
  }
  block(x, y, z, w, h, l, skin, caps = 31) {
    this.box(V(x, y, z), w, h, l, skin, right, up, ahead, caps)
  }
  beam(a, b, w, h, skin, axis = up, caps = 63) {
    const f = V().subVectors(b, a)
    const len = f.length()
    if (len < 1e-6) return
    f.multiplyScalar(1 / len)
    const r = V()
      .crossVectors(f, Math.abs(f.dot(axis)) < 0.999 ? axis : ahead)
      .normalize()
    const u = V().crossVectors(r, f)
    this.box(a.clone().lerp(b, 0.5), w, h, len, skin, r, u, f, caps)
  }
  rod(a, b, w, skin, sides = 6, w2 = w) {
    const f = V().subVectors(b, a)
    const len = f.length()
    if (len < 1e-6) return
    f.multiplyScalar(1 / len)
    const r = V()
        .crossVectors(f, Math.abs(f.y) < 0.999 ? up : ahead)
        .normalize(),
      u = V().crossVectors(r, f)
    const s = paint(skin)
    for (let j = 0; j <= sides; j++) {
      const t = (j * Math.PI * 2) / sides,
        n = r.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t))
      const x = t * w
      const i = this.vertex(a.clone().addScaledVector(n, w), n, x, 0, s)
      this.vertex(b.clone().addScaledVector(n, w2), n, x, len, s)
      if (j) this.index.push(i - 2, i - 1, i, i, i - 1, i + 1)
    }
  }
  geometry() {
    const g = new T.BufferGeometry(),
      ib = new T.InterleavedBuffer(this.vertices.slice(0, this.size * 15), 15)
    for (const [name, n, start] of [
      ['position', 3, 0],
      ['normal', 3, 3],
      ['uv', 2, 6],
      ['ink', 3, 8],
      ['part', 4, 11],
    ])
      g.setAttribute(name, new T.InterleavedBufferAttribute(ib, n, start))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    return g
  }
  mount(group, material, name, order = 0) {
    if (!this.size) return
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.name = name
    mesh.renderOrder = order
    group.add(mesh)
    return mesh
  }
}
export const litVertex = `
attribute vec3 ink;
attribute vec4 part;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec3 vInk;
varying vec4 vPart;
void main(){
 vUv=uv;vInk=ink;vPart=part;
 vec4 p=modelMatrix*vec4(position,1.);
 vNorm=mat3(modelMatrix)*normal;
 vWorld=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}
`
export const surface = `
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec3 vInk;
varying vec4 vPart;
float sq(float a){return a*a;}
float hash21(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2d(vec2 p){
 vec2 i=floor(p),w=fract(p);
 w=w*w*(3.-2.*w);
 return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),w.x),
   mix(hash21(i+vec2(0.,1.)),hash21(i+1.),w.x),w.y);
}
// Analytically soften window frames and subpixel filaments.
float stripe(float q,float halfWidth,float footprint){
 float m=max(footprint*.5,.0001);
 return clamp((halfWidth+m-abs(q))/(2.*m),0.,min(1.,halfWidth/m));
}
`
export const finish = `
 gl_FragColor=vec4(max(vec3(.0),airTo(c,vWorld-cameraPosition)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
export const sundown =
  occlusion +
  `
vec3 skylight(){
 return weatherDay<.5?vec3(.387,.507,.634):
       (weatherDay<1.5?vec3(.133,.16,.236):vec3(.034,.063,.123)+flash*vec3(.4,.58,.84));
}
vec3 sunLight(){
 return weatherDay<.5?vec3(.955,.852,.729):
       (weatherDay<1.5?vec3(1.249,.45,.16):vec3(.052,.071,.145)+flash*vec3(.5,.77,1.1));
}
vec3 irradiance(vec3 n){
 float a=dot(n,weatherSun);
 return skylight()*(.715+.285*n.y)+sunLight()*max(0.,a)*keyVisibility(vWorld,n);
}
`
