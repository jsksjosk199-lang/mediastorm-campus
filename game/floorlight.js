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
#ifdef WET_YARD
 uniform float wetClock;
#endif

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
 #ifdef WET_YARD
 {
   // Rain on the south apron. A single tangent plane covers the walkway
   // and paving slabs. Drainage along the joints breaks up the film of water.
   if(abs(glazeState.y+.017)>.0005)return base;
   vec2 paver=glazeWorld.xz;
   float shed=smoothstep(48.62,50.45,paver.y);
   float shade=1.-smoothstep(40.31,44.52,paver.x);
   float openAir=shed*shade;
   float basin=.55*daub(paver*.365)+.292*daub(paver*1.95)+.158*daub(paver*6.1);
   vec2 cell=fract((paver+vec2(.253,.724))*vec2(1.067,1.648));
   vec2 border=min(cell,1.-cell);
   float seam=smoothstep(.0,.022,min(border.x,border.y));
   float pool=smoothstep(.326,.692,basin)*mix(.46,1.,seam);
   float rain=openAir*(.25+.75*pool);
   float sheen=mask*glazeFinish.x*(.095+rain*.905);
   if(sheen<.002)return base;
   float wetRough=mix(.327,.071,pool);
   vec2 bump=vec2(daub(paver*9.31),daub(paver.yx*14.22+4.17))-.5;
   bump+=vec2(.35,.71)*(daub(paver*3.13)-.5);
   // Small concentric disturbances on the open slabs. Stable per cell,
   // tied to the same clock as the falling drops. Skip them beyond 14 m.
   if(rcp>.071 && rain>.17){
     vec2 field=paver*1.38;
     vec2 plot=floor(field);
     float seed=daub(plot*5.77+3.25);
     float time=fract(wetClock*(.81+.48*seed)+seed*16.);
     vec2 delta=fract(field)-mix(vec2(.36),vec2(.64),fract(seed*vec2(21.,37.)));
     float r=length(delta);
     float wave=r-.229*time;
     float ripple=sin(wave*131.)*exp(-498.*wave*wave);
     bump+=delta/max(.004,r)*ripple*(1.-time)*rain*1.55*smoothstep(.071,.18,rcp);
   }
   float width=glazeState.z*reach*wetRough*wetRough;
   float lod=clamp(log2(max(1.,width*(.182+.31*cosV))),.1,4.785);
   vec2 at=uv+bump*glazeState.w*vec2(.986,2.19)*reach*(1.1+wetRough*3.17);
   vec2 smear=glazeState.ww*min(width,36.)*vec2(.071,.25);
   vec3 reflection=textureLod(glazeScene,at,lod).rgb*.48;
   reflection+=.26*(textureLod(glazeScene,at-smear,lod).rgb+textureLod(glazeScene,at+smear,lod).rgb);
   float film=.057+.81*pow(1.-cosV,3.6);
   vec3 diff=max(base-ibl*sheen,vec3(0.))*(1.-.332*sheen);
   return mix(diff,min(reflection,vec3(3.72)),sheen*film);
 }
 #else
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
 #endif
}
`

function install(mat, uniforms, finish) {
  if (finish.z < 0) mat.defines = { ...mat.defines, WET_YARD: 1 }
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
  mat.customProgramCacheKey = () => cache + '|floor-v2'
  mat.needsUpdate = true
}

// Rects bound each possible camera position, including the doorway. The mesh
// check below excludes over-the-shoulder shots that don't see the floor.
const halls = [
  [
    'yard',
    -0.017,
    -45.6,
    44.6,
    46.41,
    65.89,
    /^(园区 · 廊架与场地|街道与河面|庭院 · 绿地与照明|3号楼 · (金属立面|天窗)|5号楼 · (玻璃厂房|廊顶天窗)|6号楼 · (主体结构|侧高窗)|门灯)/,
  ],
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
  yard: V(0.963, 0.182, -1),
  pit: V(0.638, 0.324, 0),
  oak: V(0.621, 0.372, 0.91),
  foyer: V(0.658, 0.268, 0.05),
  hall: V(0.639, 0.281, 0.024),
  sample: V(0.489, 0.412, 0.22),
}
function match(name, mat) {
  const kind = mat?.userData?.surface
  if ((kind === 'pavers' || kind === 'sidewalk') && (name === '园区 · 廊架与场地' || name === '街道与河面'))
    return 'yard'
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
    wetClock: g.world.air.uniforms.weatherTime,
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
      if (
        id === 'yard' &&
        (g.state.day !== 2 || g.drive || g.editShot || g.trip || (__DEV__ && g.dryPavement))
      )
        continue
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
    if (zone.id === 'yard') {
      // Reflect the lamp shades, never the additive pools on the floor.
      const windows = g.world.evening
      if (windows?.visible) scene.children.push(windows.children[0])
      const trees = g.district?.trees
      if (trees) {
        scene.children.push(trees.forest)
        for (const { fronds, limbs } of trees.pools) {
          if (limbs.count) scene.children.push(limbs, fronds)
        }
      }
      scene.children.push(g.light.dome)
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
      g.population.prepareHair(scene)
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
