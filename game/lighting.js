import { T, clamp } from './kit.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const schemes = [
  {
    sky: 0x84b6dd,
    horizon: 0xf4f6f4,
    haze: 0xbbcde3,
    sun: 0xffecd1,
    hemi: 0xe8f2ff,
    bounce: 0xe9e3d8,
    power: 3.113,
    ambient: 1.668,
    pos: [-31, 73, 36],
    exposure: 1.016,
  },
  {
    sky: 0x7a94ba,
    horizon: 0xffce9f,
    haze: 0xb37e75,
    sun: 0xffa35c,
    hemi: 0xbacdfb,
    bounce: 0xe49882,
    power: 3.79,
    ambient: 1.015,
    pos: [-93, 14.86, -16.32],
    exposure: 1.045,
  },
  {
    sky: 0x0d1932,
    horizon: 0x45628d,
    haze: 0x304469,
    sun: 0x97bcff,
    hemi: 0xabcaff,
    bounce: 0x716871,
    power: 0.397,
    ambient: 0.668,
    pos: [-95, 7.91, 7.82],
    exposure: 1.04,
  },
]
export const sunDirections = schemes.map(({ pos }) => pos)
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
  const dome = world.air.dome
  scene.add(dome)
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
    scene.fog.density = [0.00388, 0.00464, 0.00559][k]
    renderer.toneMappingExposure = style.exposure
    scene.environmentIntensity = [0.62, 0.353, 0.196][k]
    world.air.set(k, style.pos, scene.fog.color)
    glow.intensity = [3.8, 6.9, 12.3][k]
    sun.shadow.needsUpdate = true
    world.lighting?.setTime?.(k)
    world.walkLight?.set(k)
    world.changeLandscape?.(k)
    world.glass?.forEach((f) => f(k))
  }
  // Night exteriors are metered for the lit windows. During a still the sky
  // bounce is lower than in the navigable scene. Keep the interior readable
  // from the street, without adding any lights to the walking route.
  // daylight() resets all of these values when the two captures finish.
  function balanceWindows(plate) {
    const near = plate === 6
    const glass = plate === 5
    const ambient = near ? 0.305 : glass ? 0.063 : 0.29
    sun.intensity *= near ? 0.395 : glass ? 0.075 : 0.322
    hemi.intensity *= ambient
    scene.environmentIntensity *= near ? 0.28 : glass ? 0.078 : 0.34
    renderer.toneMappingExposure *= near ? 0.791 : glass ? 0.843 : 0.906
    const air = world.air.uniforms
    scene.fog.color.multiplyScalar(Math.pow(ambient, 0.842))
    air.airColor.value.copy(scene.fog.color)
    air.skyMeter.value.set(ambient * 0.433, ambient * 0.845, ambient * 1.321)
    const u = world.lighting?.uniforms
    if (u) {
      u.indoorTint.value.multiplyScalar(near ? 1.85 : glass ? 7.498 : 2.569)
      u.irradianceGain.value.y *= near ? 1.08 : glass ? 1.948 : 1.21
      u.irradianceGain.value.x *= 0.635
    }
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
    balanceWindows,
    setLight,
    update(t, camera) {
      dome.position.copy(camera.position)
      world.air.uniforms.weatherTime.value = t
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
