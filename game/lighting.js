import { T, V, clamp } from './kit.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const schemes = [
  {
    sky: 0x84b6dd,
    horizon: 0xf4f6f4,
    haze: 0xf6f7f5,
    sun: 0xffecd1,
    hemi: 0xe8f2ff,
    bounce: 0xe9e3d8,
    power: 2.267,
    ambient: 1.668,
    pos: [10, 73, -43],
    exposure: 1.016,
  },
  {
    sky: 0x7a94ba,
    horizon: 0xffce9f,
    haze: 0xf6c3a0,
    sun: 0xffba71,
    hemi: 0xd9e6ff,
    bounce: 0xefb388,
    power: 2.628,
    ambient: 1.284,
    pos: [-69, 25, -29],
    exposure: 1.045,
  },
  {
    sky: 0x0d1932,
    horizon: 0x45628d,
    haze: 0x23375a,
    sun: 0x97bcff,
    hemi: 0xabcaff,
    bounce: 0x716871,
    power: 0.397,
    ambient: 0.668,
    pos: [29, 63, -18],
    exposure: 1.04,
  },
]
function skyDome(scene) {
  const m = new T.ShaderMaterial({
    uniforms: {
      zenith: { value: new T.Color() },
      horizon: { value: new T.Color() },
      sunColor: { value: new T.Color() },
      sunDir: { value: V() },
      day: { value: 0 },
    },
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `
   varying vec3 direction;
   void main(){
    direction=position;
    vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position=p.xyww;
   }`,
    fragmentShader: `
   uniform vec3 zenith,horizon,sunColor,sunDir;
   uniform float day;
   varying vec3 direction;
   float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
   }
   void main(){
    vec3 d=normalize(direction);
    float h=max(0.,d.y),s=max(dot(d,sunDir),0.);
    vec3 c=mix(horizon,zenith,1.-exp(-h*2.58));
    vec2 p=d.xz/(h+.137)*vec2(4.,7.);
    float cloud=noise(p)*.54+noise(p*2.23)*.27+noise(p*4.92)*.165+noise(p*11.41)*.094+noise(p*24.91)*.045;
    float veil=smoothstep(.48,.899,cloud)*smoothstep(.015,.36,h);
    c=mix(c,day>1.5?vec3(.12,.17,.27):mix(horizon,vec3(1.),.51),veil*.68);
    c+=sunColor*(pow(s,14.)*.228+pow(s,480.)*.867+smoothstep(.9995,.99987,s)*3.1);
    if(day>1.5)c+=step(.99946,hash(floor(p*152.)))*.48;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(220, 48, 24), m)
  mesh.name = '天空'
  mesh.frustumCulled = false
  mesh.renderOrder = -40
  scene.add(mesh)
  return mesh
}
export function compactGPU(renderer) {
  return (
    renderer.capabilities.maxTextureSize <= 4096 ||
    (navigator.maxTouchPoints > 0 && Math.min(innerWidth, innerHeight) < 936)
  )
}
export function shadowSize(renderer, q) {
  const size = compactGPU(renderer) ? [1024, 2048, 3072] : [1536, 3072, 4096]
  return Math.min(size[q], renderer.capabilities.maxTextureSize)
}
export function lightsFor(scene, renderer, world, quality = 1) {
  const hemi = new T.HemisphereLight(0xeaf3ff, 0xffe7cf, 2)
  const sun = new T.DirectionalLight(0xffecd1, 2.358)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(shadowSize(renderer, quality))
  sun.shadow.camera.left = -57
  sun.shadow.camera.right = 57
  sun.shadow.camera.top = 57
  sun.shadow.camera.bottom = -57
  sun.shadow.camera.near = 0.41
  sun.shadow.camera.far = 192
  sun.shadow.camera.updateProjectionMatrix()
  sun.target.position.set(0, 2, 8)
  sun.shadow.bias = -0.000074
  sun.shadow.normalBias = 0.032
  sun.shadow.radius = 2.32
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(hemi, sun, sun.target)
  const dome = skyDome(scene)
  scene.fog = new T.FogExp2(0xe5e9ee, 0.0061)
  if (!world.env.room) {
    const gen = new T.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    world.env.room = gen.fromScene(room, 0.03)
    room.dispose()
    gen.dispose()
  }
  scene.environment = world.env.room.texture
  scene.environmentIntensity = 0.823
  const machine = new T.SpotLight(0xffecb9, 120, 12, 0.85, 0.657, 1.89)
  machine.position.set(-20.67, 3.744, -20.714)
  machine.target.position.set(-20.75, 0.35, -23.52)
  scene.add(machine, machine.target)
  const rim = new T.PointLight(0xc7e4ff, 32, 9.5, 1.94)
  rim.position.set(-20.629, 2.802, -22.04)
  scene.add(rim)
  const glow = new T.PointLight(0xffe1aa, 18, 9.11, 2)
  glow.position.set(-12.91, 3.743, 12.598)
  scene.add(glow)
  function daylight(k) {
    const style = schemes[k]
    sun.color.set(style.sun)
    sun.intensity = style.power
    sun.position.set(...style.pos).add(sun.target.position)
    hemi.color.set(style.hemi)
    hemi.groundColor.set(style.bounce)
    hemi.intensity = style.ambient
    scene.fog.color.set(style.haze)
    scene.fog.density = [0.00435, 0.00515, 0.006][k]
    renderer.toneMappingExposure = style.exposure
    scene.environmentIntensity = [0.679, 0.534, 0.314][k]
    const u = dome.material.uniforms
    u.zenith.value.set(style.sky)
    u.horizon.value.set(style.horizon)
    u.sunDir.value.set(...style.pos).normalize()
    u.sunColor.value.set(style.sun)
    u.day.value = k
    glow.intensity = [3.8, 6.9, 12.3][k]
    sun.shadow.needsUpdate = true
    world.lighting?.setTime?.(k)
    world.changeLandscape?.(k)
    world.glass?.forEach((f) => f(k))
  }
  daylight(0)
  function setLight(temp = 4900, power = 65) {
    const t = clamp((temp - 2900) / 3900, 0, 1),
      a = power / 100
    machine.color.set(0xff953b).lerp(new T.Color(0xc2e5ff), t)
    machine.intensity = power * 1.145
    rim.intensity = power * 0.512
    if (world.lightPanel) world.lightPanel.color.copy(machine.color).multiplyScalar(0.14 + a * 1.284)
    if (world.stageSurface) world.stageSurface.emissive.copy(machine.color).multiplyScalar(0.02 + 1.295 * a)
  }
  setLight()
  let prev = -1
  return {
    sun,
    dome,
    hemi,
    daylight,
    setLight,
    update(t, camera) {
      dome.position.copy(camera.position)
      if (world.pond) world.pond.material.uniforms.t.value = t
      if (prev === -1 || Math.abs(t - prev) > 1) {
        prev = t
        if (world.dynamicShadows) sun.shadow.needsUpdate = true
      }
    },
  }
}
export function makeRenderer(canvas, quality = 1) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    preserveDrawingBuffer: false,
  })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.setPixelRatio(1)
  renderer.setSize(innerWidth, innerHeight, false)
  return renderer
}
