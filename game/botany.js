// Trees in the walkable set have a welded, simplified trunk and clusters
// positioned from the actual distribution of leaves in the source volume.
// Only trees beyond the foreground use an oriented, rooted silhouette.
import { T, V, random, TAU } from './kit.js'
import { Faces, ink } from './stagecraft.js'
import { airShader } from './atmosphere.js'
import { occlusion } from './dayprint.js'
import herbs from './art/nursery.json'
import { treeTops } from './tree-tops.js'
import { windowGain } from './window-meter.js'

const values = (s, Int) => {
  const raw = atob(s),
    a = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i)
  return new Int(a.buffer)
}
function trunk(source) {
  const points = [],
    indices = []
  for (let f of [source.wood, source.branches]) {
    const n = points.length / 3
    for (let p of values(f.v, Int16Array)) points.push(p / 22000)
    for (let id of values(f.i, Uint16Array)) indices.push(n + id)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
function crown(source, index) {
  const b = new Faces(),
    r = random(7361 * index + 1)
  for (const [x, y, z, radius, h, weight] of source.mass) {
    const count = weight > 0.026 ? 5 : 4
    const loc = V(x, y, z)
    const sun = loc
      .clone()
      .sub(V(0, 0.617, 0))
      .normalize()
    for (let j = 0; j < count; j++) {
      const angle = j * 2.399 + r() * 0.92
      const tilt = (j === count - 1 ? 1.49 : 0.187 + r() * 1.017) * (j % 2 ? 1 : -1)
      const side = V(Math.sin(angle), 0, -Math.cos(angle))
      const lift = V(Math.cos(angle) * Math.sin(tilt), Math.cos(tilt), Math.sin(angle) * Math.sin(tilt))
      const mid = loc
        .clone()
        .add(V((r() - 0.5) * radius * 0.657, (r() - 0.5) * h * 0.86, (r() - 0.5) * radius * 0.619))
      const u = radius * (1.041 + 0.618 * r()),
        v = Math.max(h * 1.287, radius * 0.68) * (0.744 + 0.404 * r())
      const ref = index * 2 + Math.floor(r() * 2)
      const pt = (dx, dy) =>
        mid
          .clone()
          .addScaledVector(side, u * dx)
          .addScaledVector(lift, v * dy)
      const c = ink(0xffffff, ref % 4, 1 - Math.floor(ref / 4), 0.75 + 0.383 * r(), r())
      const normal = sun.clone().addScaledVector(V().crossVectors(side, lift), 0.251).normalize()
      b.face(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), c, 1, 1, normal)
    }
  }
  return b.geometry()
}

export async function prepareFoliage() {
  const tex = new T.TextureLoader()
  const [full, detail] = await Promise.all(
    [herbs.maps.full, herbs.maps.detail].map(async (s) => {
      const t = await tex.loadAsync(s)
      t.colorSpace = T.SRGBColorSpace
      t.anisotropy = 4
      return t
    }),
  )
  const types = herbs.models.map((model, i) => ({ canopy: crown(model, i), stem: trunk(model) }))
  return { full, detail, types }
}

const vertex = `
uniform float weatherTime;
uniform float storm;
uniform vec3 viewer;
uniform bool onTripod;
varying vec3 vWorld;
varying vec2 vLeaf;
varying vec3 vNormal;
varying vec3 vTint;
varying vec3 vZone;
#ifdef DISTANT
 attribute vec3 root;
 attribute vec4 profile;
 attribute vec4 sprite;
 attribute vec4 bounds;
 attribute vec3 tint;
#else
 attribute vec4 part;
#endif
void main(){
 #ifdef DISTANT
    vec3 pivot=root;
    float h=profile.x;
    float phase=root.x*.68+root.z*.92;
    vec3 view=normalize(cameraPosition-pivot);
    float near=distance(viewer.xz,pivot.xz);
    float limit=profile.z;
    if(near<limit-6.||near>1090.){gl_Position=vec4(3.,3.,3.,1.);return;}
    vec3 right=normalize(vec3(view.z+.00001,0.,-view.x));
    float slide=smoothstep(.318,.997,view.y);
    vec3 lift=mix(vec3(0.,1.,0.),normalize(cross(view,right)),slide);
    float bottom=profile.w;
    vec2 q=(uv-bounds.zw)*bounds.xy;
    vec3 p=pivot+right*(q.x*h*profile.y)+lift*q.y*h;
    p+=(vec3(0.,1.,0.)-lift)*slide*h*.63;
    vTint=tint;
    vZone=vec3(q.y,smoothstep(limit-6.,limit+6.,near),bottom);
    if (onTripod) vZone.y=step(limit+2., near);
    vNormal=normalize(right*(uv.x-.5)*1.51+vec3(0.,uv.y-.49,0.)+view*.26);
    vLeaf=(sprite.xy+clamp(uv,.004,.996))*sprite.zw;
 #else
    vec3 pivot=instanceMatrix[3].xyz;
    float phase=pivot.x*.68+pivot.z*.92;
    vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
    float h=length(instanceMatrix[1].xyz);
    vTint=instanceColor;
    vNormal=normalize(mat3(instanceMatrix)*normal);
    vZone=vec3(position.y,1.-smoothstep(vTint.b-6.,vTint.b+6.,distance(viewer.xz,pivot.xz)),0.);
    if (onTripod) vZone.y=1.-step(vTint.b+2.,distance(viewer.xz,pivot.xz));
    vTint.b=1.;
    #ifdef CANOPY
      vLeaf=(part.xy+clamp(uv,.009,.991))*vec2(.25,.5);
      vTint*=part.z;
      vTint.y*=.932+.132*part.w;
      p.xz+=vec2(.007,.006)*h*(uv.y-.3)*sin(weatherTime*2.332+phase+part.w*18.)*(.523+storm);
    #else
      vLeaf=vec2(position.x+position.z*.714,position.y)*vec2(6.,1.4);
    #endif
 #endif
 float wind=.009*sin(.836*weatherTime+phase)+.004*sin(1.435*weatherTime+phase*1.541);
 p.xz+=vec2(1.,-.483)*wind*vZone.x*vZone.x*h*(.419+storm);
 vWorld=p;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const fragment =
  airShader +
  occlusion +
  `
uniform float windowGain;
uniform sampler2D foliage;
uniform sampler2D tarMap;
varying vec3 vWorld;
varying vec2 vLeaf;
varying vec3 vNormal;
varying vec3 vTint;
varying vec3 vZone;
void main(){
 float screen=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
 #ifdef DISTANT
   if(vZone.y<screen)discard;
 #else
   if(vZone.y<1.-screen)discard;
 #endif
 vec3 n=normalize(vNormal);
 vec3 ray=vWorld-cameraPosition;
 float height=vZone.x;
 vec3 sun=weatherDay<.5?vec3(.89,.861,.673):weatherDay<1.5?vec3(1.168,.424,.139):vec3(.071,.099,.167);
 vec3 ambient=weatherDay<.5?vec3(.672,.793,.936):weatherDay<1.5?vec3(.297,.352,.474):vec3(.083,.142,.229)+vec3(.36,.55,.96)*flash;
 float up=clamp(.263+.9*height,.12,1.);
 float ndl=dot(n,weatherSun);
 float exposure=keyVisibility(vWorld+n*.344,n);
 sun*=.27+.73*exposure;
 ambient*=.781+.219*exposure;
 vec3 c;
 float alpha=1.;
 #ifdef WOOD
   vec3 bark=texture2D(tarMap,vLeaf).rgb;
   float ridge=texture2D(tarMap,vLeaf*vec2(2.,.19)).g;
   float lit=clamp(.925-.68*height,.25,1.);
   c=vec3(.129,.099,.073)*(.14+1.67*bark.r+.38*ridge);
   c*=lit*(ambient*.741+sun*max(0.,ndl));
 #else
   vec4 sampleLeaf=texture2D(foliage,vLeaf,-.435);
   alpha=smoothstep(.235,.66,sampleLeaf.a);
   if(sampleLeaf.a<.308)discard;
   float scatter=pow(max(0.,dot(normalize(ray),weatherSun)),4.88);
   vec3 clearLeaf=sampleLeaf.rgb;
   vec3 edge=vec3(.72,.97,.31)*scatter*sun*(.811+height);
   vec3 bounce=ambient*(.436+.61*up);
   float sunlight=max(0.,.326+.674*ndl)*smoothstep(.093,.692,height);
   c=clearLeaf*vTint*(bounce+sun*(.246+sunlight)*up+edge)*1.239;
   c=mix(c,vec3(dot(c,vec3(.286,.618,.096))),.139);
   c+=vec3(.021,.035,.012)*up*sun*scatter;
 #endif
 float depth=length(ray);
 c+=lampPower*vTint*vec3(.051,.038,.021)*max(0.,1.-height)*(.39+.49*max(0.,n.y));
 // Only foliage beyond the window, never the pots inside the room.
 // Give the bark less lift so that branches stay readable against the sky.
 float throughGlass = windowGain * smoothstep(45.78,46.29,vWorld.z);
 #ifdef WOOD
   c *= 1. + .29 * throughGlass;
 #else
   float translucence = .65 + .55 * up;
   c *= 1. + vec3(.93,1.01,.81) * throughGlass * translucence;
 #endif
 c=airTo(c,ray);
 gl_FragColor=vec4(c,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`

export function arboretum(parent, U, assets, trees) {
  const uniforms = { ...U, windowGain: { value: 0 }, viewer: { value: V() }, onTripod: { value: false } }
  const material = (map, tag) =>
    new T.ShaderMaterial({
      uniforms: { ...uniforms, foliage: { value: map } },
      vertexShader: vertex,
      fragmentShader: fragment,
      defines: { [tag]: 1 },
      alphaToCoverage: tag !== 'WOOD',
      side: T.DoubleSide,
    })
  const distant = material(assets.full, 'DISTANT'),
    leaves = material(assets.detail, 'CANOPY'),
    bark = material(assets.detail, 'WOOD')
  // Subtract the same distance margin as the vertex dither, so no tree is
  // culled before the silhouette is fully visible.
  const pools = assets.types.map(({ canopy, stem }, i) => {
    const limbs = new T.InstancedMesh(stem, bark, 105)
    const fronds = new T.InstancedMesh(canopy, leaves, 105)
    for (const o of [limbs, fronds]) {
      o.frustumCulled = false
      o.renderOrder = 17
      o.setColorAt(0, new T.Color())
      o.instanceMatrix.setUsage(T.DynamicDrawUsage)
      o.count = 0
      parent.add(o)
    }
    limbs.name = '树干 ' + i
    fronds.name = '树冠 ' + i
    return { limbs, fronds, near: [] }
  })
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const instances = [],
    randomize = random(822411)
  for (const t of trees) {
    const { x, z, h, type = 0, y = -0.81, w = 1, near = -11, yaw = randomize() * TAU } = t
    const sprite = type * 2 + Math.round(randomize())
    const tint = new T.Color(0.792 + randomize() * 0.543, 0.854 + randomize() * 0.31, 1)
    instances.push(
      x,
      y,
      z,
      h,
      w,
      near,
      0,
      sprite % 4,
      2 - Math.floor(sprite / 4),
      0.25,
      1 / 3,
      ...herbs.bases[sprite],
      tint.r,
      tint.g,
      tint.b,
    )
    if (near <= 0 || type >= pools.length) continue
    const matrix = new T.Matrix4().makeRotationY(yaw)
    matrix.scale(V(h * w, h, h * w)).setPosition(x, y, z)
    tint.b = near
    pools[type].near.push({
      x,
      z,
      matrix,
      tint,
      r2: (near + 6.24) ** 2,
      sphere: new T.Sphere(V(x, y + 0.55 * h, z), h * 0.91),
    })
  }
  const data = new T.InstancedInterleavedBuffer(new Float32Array(instances), 18)
  for (const [key, n, at] of [
    ['root', 3, 0],
    ['profile', 4, 3],
    ['sprite', 4, 7],
    ['bounds', 4, 11],
    ['tint', 3, 15],
  ])
    geo.setAttribute(key, new T.InterleavedBufferAttribute(data, n, at))
  geo.instanceCount = trees.length
  const forest = new T.Mesh(geo, distant)
  forest.name = '远树与沿岸灌木'
  forest.frustumCulled = false
  forest.renderOrder = 21
  parent.add(forest)
  const crowns = treeTops(parent, U, trees)
  function update(g) {
    crowns.canopy.visible = g.camera.position.y > 11.25
    crowns.shade.visible = g.camera.position.y > 13
    uniforms.onTripod.value = !!g.focus?.tripod
    const c = uniforms.viewer.value.copy(g.camera.position)
    uniforms.windowGain.value = windowGain(c, g.state.day)
    for (const pool of pools) {
      let count = 0
      const { limbs, fronds } = pool
      for (const t of pool.near) {
        if ((t.x - c.x) ** 2 + (t.z - c.z) ** 2 > t.r2 || count >= 105) continue
        if (!g.frustum.intersectsSphere(t.sphere)) continue
        for (const o of [fronds, limbs]) {
          o.setMatrixAt(count, t.matrix)
          o.setColorAt(count, t.tint)
        }
        count++
      }
      for (const o of [fronds, limbs]) {
        o.count = count
        o.visible = count > 0
        o.instanceMatrix.needsUpdate = true
        o.instanceColor.needsUpdate = true
      }
    }
  }
  return { update, forest, pools, count: trees.length, sites: trees, crowns }
}
