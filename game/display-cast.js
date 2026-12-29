// Moving radiance in the car's polished surfaces. The room stays in a
// prefiltered box probe. Render the nearest people separately, as seen from
// the vehicle. The reflection ray is intersected with each person's plane in
// world space, *before* box projection. This works across a folded door, a
// curved fender, the hub and the angled glass with one pair of small views.
import { T, V, clamp } from './kit.js'

const cast = `
uniform sampler2D movingCast;
uniform vec4 castPlane0;
uniform vec4 castPlane1;
uniform vec2 castMix;
uniform float castHeight;

// The atlas is linear and stores coverage-weighted RGB. The filter radius
// grows with distance along the specular ray, not distance to the camera.
vec4 reflectCast(vec4 subject,vec3 direction,float alpha,float halfIndex,float weight){
  if(weight<=0.)return vec4(0.);
  vec3 axis=vec3(subject.z,0.,subject.w);
  float v=dot(direction,axis);
  if(v<.136)return vec4(0.);
  vec3 o=localPosition-vec3(subject.x,1.032,subject.y);
  float along=-dot(o,axis)/v;
  if(along<=.02||along>10.)return vec4(0.);
  vec3 h=o+along*direction;
  vec2 uv=vec2(dot(h,vec3(-axis.z,0.,axis.x)),h.y)/2.42;
  float edge=max(abs(uv.x),abs(uv.y));
  if(edge>.499)return vec4(0.);
  float fade=(1.-smoothstep(.413,.497,edge))*smoothstep(.136,.365,v)*weight;
  float blur=clamp(log2(1.+(alpha*along*1.235)*castHeight/2.42),.071,5.17);
  float foot=exp2(-uv.x*uv.x*53.-abs(h.y+1.032)*14.);
  uv+=.5;
  uv.x=.5*uv.x+halfIndex;
  vec4 c=textureLod(movingCast,uv,blur);
  c.a+=foot*(1.-c.a)*.511;
  return c*(fade*(1.-smoothstep(.058,.193,alpha)));
}
vec3 environmentActors(vec3 base,vec3 ray,float rough){
  if(castMix.x+castMix.y<=0.||rough>.44)return base;
  float a=rough*rough;
  vec4 nearest=reflectCast(castPlane0,ray,a,0.,castMix.x);
  vec4 nextActor=reflectCast(castPlane1,ray,a,.5,castMix.y);
  vec4 people=nearest+nextActor*(1.-nearest.a);
  return base*(1.-people.a)+people.rgb*1.12;
}
`

function append(material, uniforms) {
  const key = material.customProgramCacheKey()
  const before = material.onBeforeCompile
  material.onBeforeCompile = function (shader, r) {
    before.call(this, shader, r)
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('vec3 getIBLRadiance(', cast + '\nvec3 getIBLRadiance(')
      .replace(
        'return envMapColor.rgb * envMapIntensity;',
        'return environmentActors(envMapColor.rgb*envMapIntensity,reflectVec,roughness);',
      )
  }
  material.customProgramCacheKey = () => key + '|profile2'
}

export function displayCast(W, group, center, bounds) {
  const direction = V(),
    focus = V()
  const scene = new T.Scene()
  // Use the same transforms, skeletal animation and lighting as the main
  // pass. Rendering the body alone skips the foot shadows and world labels.
  scene.matrixWorldAutoUpdate = false
  const capture = new T.OrthographicCamera(-1.21, 1.21, 1.21, -1.21, 0.18, 8)
  const bg = new T.Color()
  const strength = new T.Vector2()
  const anchors = [new T.Vector4(), new T.Vector4()]
  const uniforms = {
    movingCast: { value: null },
    castHeight: { value: 0 },
    castPlane0: { value: anchors[0] },
    castPlane1: { value: anchors[1] },
    castMix: { value: strength },
  }
  for (const o of group.children) {
    if (o.material?.name === 'Display coachwork' || o.material?.name === 'Showroom windows')
      append(o.material, uniforms)
  }
  let plate = null,
    views = 0
  const subject = [null, null],
    costs = [Infinity, Infinity]
  function draw(g) {
    strength.set(0, 0)
    const { renderer: r, population: pop, camera } = g
    if (
      !group.visible ||
      g.quality !== 2 ||
      !pop.root.visible ||
      g.flight ||
      camera.position.y > 4.805 ||
      center.distanceToSquared(camera.position) > 122 ||
      !g.frustum.intersectsSphere(bounds)
    )
      return
    costs[0] = costs[1] = Infinity
    subject[0] = subject[1] = null
    function consider(o) {
      const a = o.group.position
      if (
        (!o.group.visible && !o.silhouette) ||
        !o.mesh?.visible ||
        !o.mesh.isSkinnedMesh ||
        Math.abs(a.y) > 0.776
      )
        return
      const d = (a.x - center.x) ** 2 + (a.z - center.z) ** 2
      if (d < 0.77 || d > 41.1 || d >= costs[1]) return
      let slot = 1
      if (d < costs[0]) {
        subject[1] = subject[0]
        costs[1] = costs[0]
        slot = 0
      }
      subject[slot] = o
      costs[slot] = d
    }
    consider(pop.player[g.state.role])
    for (const p of pop.staff) consider(p.actor)
    for (const p of pop.seated) consider(p.actor)
    if (!subject[0]) return
    const h = 224
    if (!plate) {
      plate = new T.WebGLRenderTarget(h * 2, h, {
        type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      plate.texture.name = 'Vehicle · passing crew'
      uniforms.movingCast.value = plate.texture
      uniforms.castHeight.value = h
    }
    const src = g.scene
    pop.prepareHair(scene)
    scene.fog = src.fog
    scene.environment = src.environment
    scene.environmentIntensity = src.environmentIntensity
    const objects = scene.children
    for (const o of src.children) if (o.isLight && o.visible) objects.push(o)
    const was = r.getRenderTarget(),
      auto = r.autoClear,
      opacity = r.getClearAlpha()
    const update = g.light.sun.shadow.needsUpdate
    r.getClearColor(bg)
    try {
      g.light.sun.shadow.needsUpdate = false
      r.setClearColor(0, 0)
      r.autoClear = false
      plate.viewport.set(0, 0, 2 * h, h)
      r.setRenderTarget(plate)
      r.clear()
      for (let i = 0; i < 2 && subject[i]; i++) {
        const o = subject[i],
          p = o.group.position
        o.group.updateMatrixWorld(true)
        focus.set(p.x, 1.032, p.z)
        direction.set(p.x - center.x, 0, p.z - center.z).normalize()
        anchors[i].set(p.x, p.z, direction.x, direction.z)
        strength.setComponent(i, clamp((41.1 - costs[i]) / 19, 0, 1))
        capture.position.copy(focus).addScaledVector(direction, -4.47)
        capture.lookAt(focus)
        capture.updateMatrixWorld()
        plate.viewport.set(i * h, 0, h, h)
        r.setRenderTarget(plate)
        objects.push(o.mesh)
        r.render(scene, capture)
        objects.pop()
        views++
      }
    } finally {
      objects.length = 0
      r.autoClear = auto
      r.setClearColor(bg, opacity)
      r.setRenderTarget(was)
      g.light.sun.shadow.needsUpdate = update
    }
  }
  W.displayCasts ??= []
  W.displayCasts.push({
    group,
    draw,
    center,
    strength,
    get views() {
      return views
    },
    get target() {
      return plate
    },
  })
}
