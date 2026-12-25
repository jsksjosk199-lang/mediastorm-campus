// The large architectural shadow is cached. Update only moving figures in
// a second atlas. A tighter inset follows the actor nearest the optical axis
// so that the glasses, nose and fingers can cast millimetre-sized shadows.
import { T, V, clamp } from './kit.js'

const taps = Array.from({ length: 7 }, (_, i) => {
  const radius = Math.sqrt((i + 0.57) / 7) * 3.267
  const p = (radius * Math.cos(i * 2.399963)).toFixed(6)
  const q = (radius * Math.sin(i * 2.399963)).toFixed(6)
  return `{
     vec2 r=stepXY*vec2(${p},${q});
     samples+=castTap(vec3(uv+r,z))+castTap(vec3(uv-r,z));
  }`
}).join('\n')
const fragment = `
 uniform highp sampler2DShadow castMap;
 uniform mat4 castWide;
 uniform mat4 castNear;
 uniform vec3 castDir;
 uniform vec4 castScale;
 uniform vec2 castEnable;

 float castTap(vec3 p){return textureLod(castMap,p,0.);}
 float castTile(vec3 p,vec3 n,mat4 clip,vec2 corner,float size,float span,float texel){
   float ndl=clamp(dot(n,castDir),0.,1.);
   float depthBias=(.328+.711*(1.-ndl))*span*texel;
   vec3 q=p+castDir*depthBias+n*(.81*span*texel);
   vec3 proj=(clip*vec4(q,1.)).xyz;
   vec3 edge=abs(proj);
   if(max(max(edge.x,edge.y),edge.z)>=1.)return 0.;
   vec2 v=.5*proj.xy+.5;
   vec2 guard=min(v,1.-v);
   float fade=smoothstep(.009,.097,min(guard.x,guard.y));
   vec2 uv=(corner+v*size)*vec2(.6666666667,1.);
   vec2 stepXY=texel*size*vec2(.6666666667,1.);
   float z=proj.z*.5+.5;
   // Sample visibility again on planes closer to the light. A blocker
   // separated from the receiver needs a broader filter than a shoe at
   // ground contact. Keep the tight portrait inset sharp at all distances.
   float core=castTap(vec3(uv,z));
   vec2 e=stepXY*vec2(.92,.492),k=stepXY*vec2(-.492,.92);
   float fine=.19*(castTap(vec3(uv+e,z))+castTap(vec3(uv-e,z))+
              castTap(vec3(uv+k,z))+castTap(vec3(uv-k,z)))+.24*core;
   if(size>.91&&castScale.y<.00098){
     vec2 h=stepXY*vec2(2.983,-.537),j=stepXY*vec2(.537,2.983);
     float testZ=z-.0106;
     float clear=castTap(vec3(uv+h,testZ))+castTap(vec3(uv-h,testZ))+
          castTap(vec3(uv+j,testZ))+castTap(vec3(uv-j,testZ));
     float blend=smoothstep(.02,1.28,4.-clear);
     if(blend>0.&&fine+clear>.001){
        float samples=0.;
        // Decorrelate each ring and use deterministic offsets in shadow
        // space. No frame jitter or history is needed while walking.
        ${taps}
        fine=mix(fine,samples/14.,.825*blend);
     }
   }
   return fade*(1.-clamp(fine,0.,1.));
 }
 float castAmount(vec3 p,vec3 n){
   if(castEnable.x<=0.)return 0.;
   float wide=castTile(p,n,castWide,vec2(0.),1.,castScale.x,castScale.y);
   if(castEnable.y>0.){
     vec3 q=abs((castNear*vec4(p,1.)).xyz);
     float inset=1.-smoothstep(.67,.927,max(max(q.x,q.y),q.z*26.8));
     if(inset>.001){
       float detail=castTile(p,n,castNear,vec2(1.,0.),.5,castScale.z,castScale.w);
       wide=mix(wide,detail,castEnable.y*inset);
     }
   }
   return wide*castEnable.x;
 }
`
const apply = `
 float shadowOfCrew=castAmount(probePosition,wsNormal);
 reflectedLight.directDiffuse*=1.-shadowOfCrew;
 reflectedLight.directSpecular*=1.-shadowOfCrew;
 reflectedLight.indirectDiffuse*=1.-shadowOfCrew*.088;
 reflectedLight.indirectSpecular*=1.-shadowOfCrew*.105;
`

export function castDynamic(r, lighting) {
  if (!lighting) return null
  const a = new T.OrthographicCamera(-1, 1, 1, -1, 0.014, 44)
  const scene = new T.Scene()
  scene.matrixWorldAutoUpdate = false
  const ink = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  const src = new Map(),
    pieces = []
  const axis = V(),
    focus = V(),
    at = V(),
    n = V(),
    forward = V(),
    up = V(),
    right = V()
  const clip = new T.Matrix4()
  const active = new T.Vector2()
  function plate(size) {
    const w = size * 1.5
    const z = new T.DepthTexture(w, size, T.UnsignedIntType)
    z.magFilter = z.minFilter = T.LinearFilter
    z.compareFunction = T.LessEqualCompare
    return new T.WebGLRenderTarget(w, size, { depthTexture: z, depthBuffer: true, format: T.RedFormat })
  }
  let rt = plate(4)
  r.initRenderTarget(rt)
  const uniforms = {
    castMap: { value: rt.depthTexture },
    castWide: { value: new T.Matrix4() },
    castNear: { value: new T.Matrix4() },
    castDir: { value: axis },
    castScale: { value: new T.Vector4() },
    castEnable: { value: active },
  }
  Object.assign(lighting.uniforms, uniforms)
  lighting.shading(fragment, apply)

  function piece(base) {
    if (src.has(base)) {
      const cached = src.get(base)
      // A costume change can replace the skin without changing the rig.
      cached.mesh.geometry = base.geometry
      return cached
    }
    // Share the current bones and all buffers. Never move the visible mesh
    // into another scene or change its selected camera detail level.
    const mesh = new T.SkinnedMesh(base.geometry, ink)
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = mesh.frustumCulled = false
    mesh.skeleton = base.skeleton
    mesh.bindMatrix = base.bindMatrix
    mesh.bindMatrixInverse = base.bindMatrixInverse
    mesh.matrixWorld = base.matrixWorld
    const item = {
      mesh,
      base,
      head: base.skeleton.bones.find((b) => b.name === 'head'),
      center: V(),
      d: 0,
      count: 0,
      start: 0,
    }
    src.set(base, item)
    scene.add(mesh)
    return item
  }
  function place(center, width, pixels, store) {
    const delta = width / pixels
    right.crossVectors(a.up, axis).normalize()
    up.crossVectors(axis, right).normalize()
    const round = (x) => Math.round(x / delta) * delta - x
    a.position
      .copy(center)
      .addScaledVector(right, round(center.dot(right)))
      .addScaledVector(up, round(center.dot(up)))
      .addScaledVector(axis, 22)
    n.copy(a.position).sub(axis)
    a.left = a.bottom = -0.5 * width
    a.right = a.top = 0.5 * width
    a.lookAt(n)
    a.updateProjectionMatrix()
    a.updateMatrixWorld()
    store.multiplyMatrices(a.projectionMatrix, a.matrixWorldInverse)
    clip.copy(store)
  }
  function range(item, lod) {
    const g = item.mesh.geometry,
      u = item.base.userData
    if (!u.ranges) return
    const l = u.ranges
    const prefix = u.court ?? (u.stowed && u.packedCounts ? u.packedCounts : l)
    g.setDrawRange(lod === 0 ? 0 : lod === 1 ? l[0] : l[0] + l[1], prefix[lod])
  }
  const status = { draw, off, figures: 0, close: 0, side: 0, passes: 0 }
  function off() {
    active.set(0, 0)
    status.figures = status.close = status.passes = 0
  }
  function draw(g) {
    off()
    const camera = g.camera,
      eye = camera.position,
      pop = g.population
    if (
      !pop.root.visible ||
      eye.y > 13 ||
      g.quality === 0 ||
      g.state.day === 2 ||
      (__DEV__ && g.disableBodies)
    )
      return
    const high = g.quality === 2
    const size = high ? 1280 : 864,
      span = high ? 14.8 : 14.25
    const side = size * 0.5
    const sun = g.light.sun
    axis.subVectors(sun.position, sun.target.position).normalize()
    camera.getWorldDirection(forward)
    at.copy(eye).addScaledVector(forward, clamp(5.14 - 2.22 * forward.y, 2.9, 8))
    at.y = clamp(at.y, 0.932, 7.13)
    place(at, span, size, uniforms.castWide.value)
    for (const child of scene.children) child.visible = false
    pieces.length = 0
    let best = Infinity,
      hero = null
    const collect = (o) => {
      const m = o.mesh
      if ((!o.group.visible && !o.silhouette) || !m?.visible || !m.isSkinnedMesh) return
      const p = o.group.position
      if (p.distanceToSquared(eye) > 22 * 22) return
      n.copy(p)
      n.y += 0.93
      const d = n.distanceTo(eye)
      n.applyMatrix4(clip)
      if (Math.max(Math.abs(n.x), Math.abs(n.y)) > 1 + 2.48 / span || Math.abs(n.z) > 0.94) return
      o.group.updateMatrixWorld(true)
      const it = piece(m)
      it.center.setFromMatrixPosition(it.head.matrixWorld)
      it.mesh.visible = true
      it.d = d
      it.count = m.geometry.drawRange.count
      it.start = m.geometry.drawRange.start
      pieces.push(it)
      if (d > 8 || o.silhouette) return
      n.subVectors(it.center, eye)
      const away = n.dot(forward)
      if (away < 0.224) return
      const r2 = Math.max(0.0, n.lengthSq() - away * away)
      const score = (r2 / (away * away)) * 1.37 + 0.0281 * away
      if (score < best && score < 1.051) {
        best = score
        hero = it
      }
    }
    for (const o of pop.player) collect(o)
    for (const p of pop.staff) collect(p.actor)
    for (const p of pop.seated) collect(p.actor)
    if (!pieces.length) return
    if (rt.height !== size) {
      rt.dispose()
      rt = plate(size)
      uniforms.castMap.value = rt.depthTexture
    }
    const auto = r.autoClear,
      was = r.getRenderTarget(),
      shadow = r.shadowMap.enabled
    const xr = r.xr.enabled
    try {
      r.xr.enabled = false
      r.autoClear = false
      r.shadowMap.enabled = false
      rt.viewport.set(0, 0, size, size)
      r.setRenderTarget(rt)
      r.clear(false, true, false)
      for (const it of pieces) range(it, it.d < 4 ? 0 : it.d < 8 ? 1 : 2)
      r.render(scene, a)
      active.x = 1
      status.figures = pieces.length
      status.side = size
      status.passes++
      const narrow = 1.581
      uniforms.castScale.value.set(span, 1 / size, narrow, 1 / side)
      if (hero && high) {
        focus.copy(hero.center)
        focus.y -= 0.257
        const amount = 1 - clamp((hero.d - 3.85) / 2.49, 0, 1)
        if (amount > 0.01) {
          place(focus, narrow, side, uniforms.castNear.value)
          for (const it of pieces) {
            n.copy(it.center).applyMatrix4(clip)
            it.mesh.visible = Math.max(Math.abs(n.x), Math.abs(n.y)) < 3.3
            if (it.mesh.visible) {
              range(it, 0)
              status.close++
            }
          }
          rt.viewport.set(size, 0, side, side)
          r.setRenderTarget(rt)
          r.render(scene, a)
          active.y = amount
          status.passes++
        }
      }
    } finally {
      for (const item of pieces) item.mesh.geometry.setDrawRange(item.start, item.count)
      r.setRenderTarget(was)
      r.shadowMap.enabled = shadow
      r.autoClear = auto
      r.xr.enabled = xr
    }
  }
  return status
}
