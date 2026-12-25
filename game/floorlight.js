// A single moving lens for polished indoor floors. The depth of a reflected
// object distinguishes a crisp contact at a chair foot from a broad reflection
// of the clerestory above it. Only one level needs a target at a time.
import { T, V } from './kit.js'
import { planeCamera } from './bounce.js'
import { up } from './stagecraft.js'

const header = `
varying vec3 glazeWorld;
uniform mat4 glazeProject;
uniform mat4 glazeRebuild;
uniform sampler2D glazeScene;
uniform sampler2D glazeDepth;
uniform vec4 glazeState;
uniform vec3 glazeFinish;

float daub(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 x=vec4(0.,1.,157.,158.)+i.x+157.*i.y;
  vec4 v=fract(x*.1031);
  v=v*(v+33.33);
  v=fract(v*(v+v));
  return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}

vec3 roomGloss(vec3 base, vec3 ibl, vec3 n,vec3 albedo){
 if(glazeState.x<=0.||abs(glazeWorld.y-glazeState.y)>.013)return base;
 vec4 q=glazeProject*vec4(glazeWorld,1.);
 vec2 uv=.5+.5*q.xy/max(.0001,q.w);
 vec2 guard=min(uv,1.-uv);
 float mask=glazeState.x*smoothstep(.002,.072,min(guard.x,guard.y));
 vec3 v=cameraPosition-glazeWorld;
 float rcp=1./max(length(v),.023);
 float cosV=clamp(dot(v*rcp,n),.002,1.);
 float nearZ=texture2D(glazeDepth,uv).r;
 vec4 loc=glazeRebuild*vec4(uv*2.-1.,nearZ*2.-1.,1.);
 vec3 p=loc.xyz/max(.0001,loc.w);
 float gap=nearZ>=.99999 ? 36. : min(36.,length(p-glazeWorld));
 // A cone with a wider footprint at the far end of the reflection ray.
 float reach=gap*rcp/(1.+gap*rcp);
 vec2 xy=glazeWorld.xz*vec2(1.+glazeFinish.z*2.,1.);
 float grain=daub(xy*2.15)+.42*daub(xy*10.714)-.71;
 float rough=glazeFinish.y*(1.+.186*grain);
 float blur=rough*rough*reach*glazeState.z*(.321+.465*sqrt(cosV));
 float lod=clamp(log2(max(1.,blur)),0.,5.89);
 vec2 spill=glazeState.ww*vec2(.41,1.)*min(blur,41.);
 vec3 spec=textureLod(glazeScene,uv,lod).rgb*.5;
 spec+=textureLod(glazeScene,uv+spill*vec2(.64,.457),lod).rgb*.25;
 spec+=textureLod(glazeScene,uv-spill*vec2(.64,.457),lod).rgb*.25;
 float roll=pow(1.-cosV,5.);
 float reflectance=.042+(.958-rough*.816)*roll;
 // Compensate the environment term already present in the BRDF. Keep the
 // original room map for the edges of the capture and for vertical risers.
 float weight=mask*glazeFinish.x;
 vec3 muted=max(vec3(0.),base-ibl*weight);
 vec3 tint=mix(vec3(.965),vec3(.92)+albedo*.18, .61);
 return mix(muted,min(spec,vec3(3.7))*tint,weight*reflectance);
}
`

function install(mat, uniforms, finish) {
  const previous = mat.onBeforeCompile,
    cache = mat.customProgramCacheKey()
  mat.onBeforeCompile = function (s, r) {
    previous.call(this, s, r)
    Object.assign(s.uniforms, uniforms)
    s.uniforms.glazeFinish = { value: finish }
    s.vertexShader =
      'varying vec3 glazeWorld;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      glazeWorld=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    s.fragmentShader =
      header +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight=roomGloss(outgoingLight,reflectedLight.indirectSpecular,
        inverseTransformDirection(normal,viewMatrix),diffuseColor.rgb);
      #include <opaque_fragment>
    `,
      )
  }
  mat.customProgramCacheKey = () => cache + '|floor-v1'
  mat.needsUpdate = true
}

// Rects bound each possible camera position, including the doorway. The mesh
// check below excludes over-the-shoulder shots that don't see the floor.
const halls = [
  ['pit', -0.39, -29.44, -8.39, 29.22, 46.18, /^(3号楼 · (金属立面|天窗|下沉客厅|吧台)|吧台 · 卷帘)/],
  [
    'oak',
    0.011,
    -32,
    -8.65,
    -17.75,
    8.473,
    /^(6号楼 · (主体结构|侧高窗|共享中庭|创意工区|器材)|自动移门|看片会)/,
  ],
  ['foyer', 0.009, -33, -6, 3.37, 23, /^(6号楼 · (主体结构|侧高窗|发布展厅|红色展车|共享中庭)|展车灯)/],
  [
    'hall',
    0.007,
    7.28,
    30.7,
    -25.4,
    22.6,
    /^(5号楼 · (玻璃厂房|廊顶天窗|摇臂与展车|银色展车|会议与后期)|展车灯)/,
  ],
  ['sample', 4.506, 9.15, 30.74, -24.97, 10.74, /^5号楼 · (玻璃厂房|廊顶天窗|设计与样衣)/],
]
const finishes = {
  pit: V(0.638, 0.324, 0),
  oak: V(0.621, 0.372, 0.91),
  foyer: V(0.658, 0.268, 0.05),
  hall: V(0.639, 0.281, 0.024),
  sample: V(0.489, 0.412, 0.22),
}
function match(name, mat) {
  const kind = mat?.userData?.surface
  if (kind === 'resin') return 'pit'
  if (kind === 'planks') return 'oak'
  if (kind === 'vinyl') return 'sample'
  if (kind === 'tile') {
    if (name === '6号楼 · 发布展厅') return 'foyer'
    if (name === '5号楼 · 玻璃厂房') return 'hall'
  }
}
export function floorLight(g) {
  const r = g.renderer,
    world = g.world,
    src = g.scene
  const depth = new T.DepthTexture(4, 4, T.UnsignedIntType)
  depth.magFilter = depth.minFilter = T.NearestFilter
  const hdr = r.extensions.has('EXT_color_buffer_float')
  const rt = new T.WebGLRenderTarget(4, 4, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: depth,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
    stencilBuffer: false,
  })
  rt.texture.name = '厂房 · 地面反射'
  const matrix = new T.Matrix4(),
    rebuild = new T.Matrix4(),
    state = new T.Vector4(0, 0, 0, 0)
  const uniforms = {
    glazeProject: { value: matrix },
    glazeRebuild: { value: rebuild },
    glazeScene: { value: rt.texture },
    glazeDepth: { value: depth },
    glazeState: { value: state },
  }
  const known = new Set(),
    zones = halls.map(([id, y, l, r, t, b, show]) => ({ id, y, l, r, t, b, show, surfaces: [] }))
  for (const group of src.children) {
    group.traverse((o) => {
      const m = o.material
      if (!m?.isMeshStandardMaterial || o.isInstancedMesh) return
      const id = match(group.name, m)
      if (!id) return
      zones.find((room) => room.id === id).surfaces.push(o)
      if (known.has(m)) return
      known.add(m)
      install(m, uniforms, finishes[id])
    })
  }
  const scene = new T.Scene(),
    mirror = new T.PerspectiveCamera()
  const point = V(),
    size = new T.Vector2(),
    place = planeCamera()
  const hidden = []
  const previous = V(),
    look = V(),
    axis = V()
  let last = null,
    shots = 0,
    previousT = -Infinity,
    prevDay,
    prevMode,
    prevFov,
    prevRole,
    prevW,
    prevH
  const joined =
    /^(6号楼 · (主体结构|侧高窗|发布展厅|红色展车|共享中庭|创意工区|器材)|展车灯|自动移门|看片会)/
  function draw() {
    state.x = 0
    const c = g.camera,
      eye = c.position
    if (g.quality !== 2 || eye.y > 9.48 || g.light.sun.shadow.needsUpdate || (__DEV__ && g.disableFloor)) {
      last = null
      return
    }
    c.getWorldDirection(axis)
    let zone = null
    for (const entry of zones) {
      const { l, r, t, b, y, id } = entry
      if (eye.x < l || eye.x > r || eye.z < t || eye.z > b || eye.y < y + 0.056) continue
      if (id === 'hall' && eye.y > 4.481 && eye.z < 9.21) continue
      if (eye.y - y > 5.315) continue
      if (!entry.surfaces.some((obj) => obj.parent.visible && g.frustum.intersectsObject(obj))) continue
      if (zone && (zone.id !== 'oak' || eye.z + axis.z * 7.1 < 3.69)) continue
      zone = entry
    }
    if (!zone) {
      last = null
      return
    }
    // The wood and tile meet across a two millimetre seam. A shared
    // mirror plane at the threshold keeps a continuous virtual image.
    const span = zone.id === 'oak' || zone.id === 'foyer'
    point.y = span ? 0.01 : zone.y
    r.getDrawingBufferSize(size)
    const elapsed = g.t - previousT
    // Small rotations reproject exactly. Reuse at most one 30 Hz frame for
    // lateral drift, and force an update for cuts, moving subjects and photos.
    if (
      last === zone.id &&
      elapsed > 0 &&
      elapsed < 0.044 &&
      g.mode === 'play' &&
      prevMode === g.mode &&
      g.state.day === prevDay &&
      g.state.role === prevRole &&
      prevFov === c.fov &&
      size.x === prevW &&
      size.y === prevH &&
      eye.distanceToSquared(previous) < 0.00078 &&
      look.dot(axis) > 0.99981 &&
      !g.walking &&
      !g.path &&
      !g.trip &&
      g.speed < 0.045
    ) {
      state.x = 1
      return
    }
    if (!place(c, point, up, mirror, matrix, 0.004)) {
      last = null
      return
    }
    rebuild.multiplyMatrices(mirror.matrixWorld, mirror.projectionMatrixInverse)
    const scale = Math.min(0.412, 680 / size.x, 456 / size.y)
    const w = Math.max(64, Math.ceil(size.x * scale)),
      h = Math.max(64, Math.ceil(size.y * scale))
    if (w !== rt.width || h !== rt.height) rt.setSize(w, h)
    // Keep the live lighting, wardrobe, display film and serving shutters.
    // Traversing the other side of the campus would be prohibitively expensive.
    const show = span && eye.z > -3.65 && eye.z < 10.58 ? joined : zone.show
    scene.children.length = 0
    for (const o of src.children) {
      if (!o.visible) continue
      if (o.isLight || o === g.population.root || show.test(o.name)) scene.children.push(o)
    }
    scene.fog = src.fog
    scene.background = src.fog.color
    scene.environment = src.environment
    scene.environmentIntensity = src.environmentIntensity
    const target = r.getRenderTarget()
    try {
      for (const mat of known)
        if (mat.visible) {
          hidden.push(mat)
          mat.visible = false
        }
      r.setRenderTarget(rt)
      r.render(scene, mirror)
      previous.copy(eye)
      look.copy(axis)
      previousT = g.t
      prevMode = g.mode
      prevDay = g.state.day
      prevRole = g.state.role
      prevFov = c.fov
      prevW = size.x
      prevH = size.y
      state.set(1, point.y, h * Math.abs(c.projectionMatrix.elements[5]) * 0.5, 1 / h)
      shots++
      last = zone.id
    } finally {
      r.setRenderTarget(target)
      for (const mat of hidden) mat.visible = true
      hidden.length = 0
    }
  }
  return {
    draw,
    rt,
    mirror,
    zones,
    finishes,
    state,
    get last() {
      return last
    },
    get shots() {
      return shots
    },
  }
}
