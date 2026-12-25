import { T, V } from './kit.js'

// Short, translucent guard hairs are drawn over the opaque groom. Expand
// their centreline in view space, keeping subpixel coverage independent of
// screen resolution. Endpoints remain in the animated head's coordinates.
const resolution = { value: 0 }
const pixel = { value: 0.002 },
  fall = { value: new T.Matrix4() }
const bind = new T.Matrix4().makeTranslation(0, 0.019, 0.082)
const vertex = `
attribute vec3 along;
attribute vec4 contour;
attribute vec2 detail;
uniform float density;
uniform mat4 drape;
uniform float pixelSize;
varying vec3 ink;
varying vec3 axis;
varying vec3 slope;
varying vec3 toward;
varying vec4 mask;
void main(){
  float blend=detail.x;
  float appear=smoothstep(detail.y,detail.y+.071,density);
  vec4 rest=vec4(position,1.);
  vec4 p=modelViewMatrix*mix(rest,drape*rest,blend);
  vec3 V=isOrthographic?vec3(0.,0.,1.):normalize(-p.xyz);
  vec3 T=normalize(normalMatrix*mix(along,mat3(drape)*along,blend));
  vec3 across=cross(V,T);
  float scale=length(modelViewMatrix[0].xyz);
  float width=abs(contour.x)*(scale/128.);
  float footprint=pixelSize*(isOrthographic?1.:max(.01,-p.z))/projectionMatrix[1][1];
  float radius=max(width,.741*footprint);
  float weight=clamp(1.16*width/radius,.0,1.);
  mask=vec4(sign(contour.x),appear*contour.y*weight*smoothstep(.0,.34,length(across)),contour.z*16.,contour.w);
  p.xyz+=sign(contour.x)*radius*across*inversesqrt(max(.0001,dot(across,across)));
  gl_Position=projectionMatrix*p;
  axis=T;
  slope=normalize(normalMatrix*normal);
  toward=V;
  ink=color*color*vec3(.854,.884,.971);
}
`
const fragment = `
#if NUM_DIR_LIGHTS>0
struct DirectionalLight {vec3 direction;vec3 color;};
uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#endif
#if NUM_HEMI_LIGHTS>0
struct HemisphereLight {vec3 direction;vec3 skyColor;vec3 groundColor;};
uniform HemisphereLight hemisphereLights[NUM_HEMI_LIGHTS];
#endif
varying vec3 ink;
varying vec3 axis;
varying vec3 slope;
varying vec3 toward;
varying vec4 mask;
void main(){
  float across=mask.x;
  float bundle=mask.z;
  float variation=1.;
  float edge=1.-smoothstep(.083,1.,abs(across));
  if(bundle>0.){
    float wave=mask.w*5.34+bundle*3.43;
    float spread=across+.053*sin(1.71*wave)+.072*cos(3.13*wave);
    float phase=spread*bundle+.17*sin(11.36*across+wave)+.061*sin(3.33*wave-3.1*spread);
    float footprint=fwidth(phase);
    float visible=1.-smoothstep(.13,.75,footprint);
    float gap=abs(fract(phase)-.5);
    float lock=1.-smoothstep(.034,.378,gap);
    float weft=mix(.584,lock,visible);
    edge=clamp((1.-smoothstep(.197,.981,abs(spread)))*(.356+.784*weft),0.,1.);
    variation=.626+.659*weft;
  }
  float a=edge*mask.y;
  if(a<.014)discard;
  vec3 V=normalize(toward),n=normalize(slope),t=normalize(axis);
  vec3 l=vec3(.118);
  #if NUM_HEMI_LIGHTS>0
    float level=dot(n,hemisphereLights[0].direction);
    l+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.5+.5*level)*.304;
  #endif
  vec3 shine=vec3(0.);
  #if NUM_DIR_LIGHTS>0
   vec3 L=directionalLights[0].direction, e=directionalLights[0].color;
   float nl=dot(n,L);
   l+=e*(.032+.254*max(nl,0.));
   float h=dot(normalize(V+L),t);
   float p=exp(-43.*(h-.105)*(h-.105));
   float s=exp(-24.*(h+.218)*(h+.218));
   float rim=pow(max(0.,dot(V,-L)),3.);
   shine=e*((.12+.88*max(nl,0.))*(vec3(.0168)*p+sqrt(ink)*.059*s)+sqrt(ink)*rim*vec3(.127,.059,.024));
  #endif
  gl_FragColor=vec4((ink*l+shine)*variation,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
const mat = new T.ShaderMaterial({
  name: 'FineHair',
  lights: true,
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  uniforms: {
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    pixelSize: pixel,
    drape: fall,
    density: resolution,
  },
  vertexShader: vertex,
  fragmentShader: fragment,
})

const view = new T.Vector4(),
  point = V()
const bands = 32
class Overlay extends T.Mesh {
  onBeforeRender(renderer, scene, camera, g) {
    renderer.getCurrentViewport(view)
    pixel.value = 2 / Math.max(1, view.w)
    point.setFromMatrixPosition(this.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    const height =
      (camera.projectionMatrix.elements[5] * view.w * 0.115) /
      (camera.isOrthographicCamera ? 1 : Math.max(0.04, -point.z))
    // The deterministic curve order interleaves the whole groom. Draw a
    // progressively longer prefix and ease each group in before the next.
    const weight = Math.max(0, (height - 48) / 322)
    resolution.value = Math.min(1.09, weight)
    const band = Math.min(bands, Math.ceil(weight * bands))
    g.setDrawRange(0, g.userData.counts[band])
    if (!band) return
    const bone = g.userData.drape && this.parent.parent?.children.find((x) => x.name === 'fall')
    if (bone) fall.value.copy(this.parent.matrixWorld).invert().multiply(bone.matrixWorld).multiply(bind)
    else fall.value.identity()
    mat.uniformsNeedUpdate = true
  }
}

// All actors are created synchronously. Reuse a single scratch buffer,
// then upload 25 bytes per vertex instead of 68 + animation data.
let scratch
function storage() {
  const n = 65536
  return {
    position: new Int16Array(3 * n),
    normal: new Int8Array(3 * n),
    color: new Uint8Array(3 * n),
    along: new Int8Array(3 * n),
    contour: new Int16Array(4 * n),
    detail: new Uint8Array(2 * n),
  }
}
const encode = (x) => Math.round(255 * Math.sqrt(Math.min(1, x)))
export class Silks {
  constructor() {
    this.data = scratch ??= storage()
    this.length = 0
    this.curves = 0
    this.batches = Array.from({ length: bands }, () => [])
    this.drape = 0
  }
  add(pts, c, radius, opacity, bundle = 0) {
    if (pts.length < 2) return
    if (this.length + 2 * pts.length > 65535) throw Error('Groom exceeds the 16-bit vertex range')
    // A single corner cutting pass, without increasing the vertex count.
    if (bundle > 0 || pts.length > 8) {
      for (let d = 0; d < 3; d++) {
        let prev = pts[0][d]
        for (let j = 1; j < pts.length - 1; j++) {
          const v = pts[j][d]
          pts[j][d] = v * 0.575 + 0.2125 * (prev + pts[j + 1][d])
          prev = v
        }
      }
    }
    const { position, along, normal, contour, detail, color } = this.data
    const band = (this.curves++ * 19) % bands
    this.batches[band].push(this.length, pts.length)
    for (let j = 0; j < pts.length; j++) {
      const [x, y, z, w, tone, fade] = pts[j]
      const p = pts[Math.max(0, j - 1)],
        q = pts[Math.min(pts.length - 1, j + 1)]
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        dz = q[2] - p[2]
      const r = 127 / Math.max(0.001, Math.hypot(dx, dy, dz))
      const ny = 0.611 * y,
        nz = 0.722 * (z - 19)
      const nr = 127 / Math.max(0.01, Math.hypot(x, ny, nz))
      const u = this.drape ? Math.max(0, Math.min(1, (-86 - y) / this.drape)) : 0
      const k = this.length
      for (let n = k; n < k + 2; n++) {
        const v = n * 3,
          f = n * 4
        position[v] = Math.round(x * 32.767)
        position[v + 1] = Math.round((58 + y) * 32.767)
        position[v + 2] = Math.round((4 + z) * 32.767)
        normal[v] = Math.round(x * nr)
        normal[v + 1] = Math.round(ny * nr)
        normal[v + 2] = Math.round(nz * nr)
        along[v] = Math.round(dx * r)
        along[v + 1] = Math.round(dy * r)
        along[v + 2] = Math.round(dz * r)
        contour[f] = (n === k ? -1 : 1) * Math.max(1, Math.min(32767, Math.round(radius * w * 4194.176)))
        contour[f + 1] = Math.round(32767 * Math.min(1, opacity * fade))
        contour[f + 2] = Math.round(32767 * Math.min(1, bundle / 16))
        contour[f + 3] = Math.round((32767 * j) / (pts.length - 1))
        detail[2 * n] = Math.round(255 * 0.957 * u * u * (3 - 2 * u))
        detail[2 * n + 1] = Math.round((255 * band) / bands)
        color[v] = encode(c.r * tone)
        color[v + 1] = encode(c.g * tone)
        color[v + 2] = encode(c.b * tone)
      }
      this.length += 2
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    for (const [key, source] of Object.entries(this.data)) {
      const stride = key === 'contour' ? 4 : key === 'detail' ? 2 : 3
      g.setAttribute(key, new T.BufferAttribute(source.slice(0, this.length * stride), stride, true))
    }
    const index = new Uint16Array(3 * (this.length - 2 * this.curves))
    const counts = [0]
    let k = 0
    for (const batch of this.batches) {
      for (let j = 0; j < batch.length; j += 2) {
        for (let i = 0, v = batch[j]; i < batch[j + 1] - 1; i++, v += 2) {
          index[k++] = v
          index[k++] = v + 1
          index[k++] = v + 2
          index[k++] = v + 2
          index[k++] = v + 1
          index[k++] = v + 3
        }
      }
      counts.push(k)
    }
    g.setIndex(new T.BufferAttribute(index, 1))
    g.userData.counts = counts
    g.userData.drape = !!this.drape
    g.computeBoundingSphere()
    return g
  }
}
export function hairLayer(parent, g) {
  const object = new Overlay(g, mat)
  object.name = 'Silk'
  object.renderOrder = 2
  parent.add(object)
}
