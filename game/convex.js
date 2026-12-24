// Local live reflections for the small, curved mirror in the truck display.
// A single wide-angle probe supplies the reflected rays in the forward cone.
import { T, V, PI, clamp } from './kit.js'
export function roundMirror(W, px, pz, heading) {
  const n = V(Math.sin(heading), 0, Math.cos(heading))
  const u = V(-n.z, 0, n.x)
  const center = V(px, 1.588, pz).addScaledVector(n, 0.081)
  const aperture = 0.289,
    curve = 0.675
  const angle = Math.asin(aperture / curve)
  const lens = new T.SphereGeometry(curve, 68, 28, 0, 2 * PI, 0, angle)
  lens.rotateX(PI / 2)
  const ref = new T.PerspectiveCamera(114, 1, 0.043, 117)
  ref.position.copy(center).addScaledVector(n, 0.126)
  ref.lookAt(center.clone().add(n))
  const uniforms = { probe: { value: null }, outward: { value: n }, rightward: { value: u } }
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
   varying vec3 wp,wn;
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    wn=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }
  `,
    fragmentShader: `
   varying vec3 wp,wn;
   uniform vec3 outward,rightward;
   uniform sampler2D probe;
   void main(){
    vec3 ray=reflect(normalize(wp-cameraPosition),normalize(wn));
    float f=dot(ray,outward);
    vec2 t=.5+vec2(dot(ray,rightward),ray.y)*.324704/max(f,.001);
    float fade=smoothstep(.0,.091,min(min(t.x,t.y),min(1.-t.x,1.-t.y)))*smoothstep(.21,.343,f);
    vec3 pattern=vec3(.193,.224,.218)+max(.0,ray.y)*vec3(.215,.23,.24);
    vec3 c=mix(pattern,texture2D(probe,clamp(t,.002,.998)).rgb,fade);
    c=vec3(.013,.014,.015)+min(c,vec3(3.))*vec3(.891,.913,.911);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
  })
  const mesh = new T.Mesh(lens, mat)
  mesh.position.copy(center).addScaledVector(n, -curve * Math.cos(angle))
  mesh.rotation.y = heading
  mesh.userData.noBake = true
  mesh.name = '5号楼 · 凸面镜'
  W.scene.add(mesh)
  const bounds = new T.Sphere(center, 0.367)
  const d = V(),
    actorPos = V(),
    oldEye = V()
  let target,
    last = -100,
    lastRole = -1,
    lastDay = -1
  W.mirror = (G) => {
    const cam = G.camera,
      r = G.renderer,
      a = G.state
    d.copy(cam.position).sub(center)
    if (d.lengthSq() > 106 || d.dot(n) < 0.045 || !G.frustum.intersectsSphere(bounds)) return
    const rate = [0.127, 0.068, 0.034][G.quality]
    if (
      G.t - last < rate &&
      lastRole === a.role &&
      lastDay === a.day &&
      oldEye.distanceToSquared(cam.position) < 0.046
    )
      return
    oldEye.copy(cam.position)
    last = G.t
    lastRole = a.role
    lastDay = a.day
    const close = d.lengthSq() < (target?.width >= 608 ? 11.65 : 8.91)
    const size = (close ? [640, 1088, 1536] : [224, 384, 512])[G.quality]
    if (!target || target.width !== size) {
      target?.dispose()
      const half = r.extensions.has('EXT_color_buffer_float')
      target = new T.WebGLRenderTarget(size, size, {
        type: half ? T.HalfFloatType : T.UnsignedByteType,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      uniforms.probe.value = target.texture
    }
    const actor = G.population.player[a.role]
    const oldShow = actor.group.visible,
      rot = actor.group.rotation.y
    actorPos.copy(actor.group.position)
    const pond = W.pond.visible,
      rt = r.getRenderTarget(),
      sun = G.light.sun
    const shadow = sun.shadow.needsUpdate
    try {
      W.pond.visible = false
      mesh.visible = false
      if (!oldShow && a.y < 1.72 && !G.flight) {
        actor.group.visible = true
        actor.group.position.set(a.x, G.viewY + 0.012 + G.jump, a.z)
        actor.group.rotation.y = a.yaw + PI
        actor.pose(G.t, G.gait, G.speed, 0, 0, {
          clearance: 0.012,
          ground: W.footing,
          lift: G.jump,
          air: clamp(G.jump * 2.32, 0, 1),
          wave: G.mode === 'photo' ? 0.901 + 0.061 * Math.sin(G.t * 4.71) : 0,
        })
      }
      sun.shadow.needsUpdate = false
      r.setRenderTarget(target)
      r.render(G.scene, ref)
    } finally {
      r.setRenderTarget(rt)
      actor.group.visible = oldShow
      actor.group.position.copy(actorPos)
      actor.group.rotation.y = rot
      mesh.visible = true
      W.pond.visible = pond
      sun.shadow.needsUpdate = shadow
    }
  }
}
