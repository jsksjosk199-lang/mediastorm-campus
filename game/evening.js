// After work, light the glazed wing, the arcade and the crossings together.
// All positions are in metres. The usable studios keep their real interiors.
// Only the closed office and the background wings use recessed window cards.
import { T, random } from './kit.js'
import { airShader } from './atmosphere.js'
import { rearWings, bayCount } from './workshops.js'

const pane = 0,
  strip = 1,
  light = 2
const amber = 0xffc384,
  honey = 0xffac61,
  mint = 0xcce5ff,
  ceiling = 0xffedd1

export function yardLamps(pathLights = []) {
  const panes = [],
    pools = []
  const r = random(520731)
  function rect(kind, centre, dx, dy, tint, energy, seed = 0) {
    const a = { kind, centre, dx, dy, tint, energy, seed }
    const batch = kind === light ? pools : panes
    batch.push(a)
  }
  // The mullions, sills and projecting fins in grounds.js remain in front.
  for (let floor = 0; floor < 2; floor++) {
    const y = 6.176 + floor * 4.125
    for (const side of [-1, 1]) {
      for (let bay = 0; bay < 8; bay++) {
        const on = side === 1 ? [0x9b, 0x6d][floor] : [0x97, 0x5c][floor]
        if (!(on & (1 << bay))) continue
        const x = 17.395 + (bay - 3.5) * 3.216
        const tone = bay > 4 && floor === 0 ? mint : bay < 3 ? honey : ceiling
        rect(
          pane,
          [x, y, 36.264 + side * 6.733],
          [0.886, 0, 0],
          [0, 2.613, 0],
          tone,
          0.515 + r() * 0.805,
          r(),
        )
      }
    }
    for (let bay = -1; bay <= 1; bay++) {
      if (bay === floor) continue
      rect(
        pane,
        [3.938, y + 0.054, 36.264 + bay * 3.487],
        [0, 0, 1.079],
        [0, 2.448, 0],
        floor ? amber : ceiling,
        0.56 + r() * 0.377,
        r(),
      )
    }
  }
  // Behind the fence, neighbouring offices share the actual spacing
  // of the window posts. Adjacent desks sometimes share a pool of light.
  const grouped = random(45369)
  for (const [x, z, yaw, width, depth, levels, corner] of rearWings) {
    const walls = [
      [0, width, depth],
      [Math.PI, width, depth],
      [-Math.PI / 2, depth, width],
    ]
    if (corner) walls.push([Math.PI / 2, depth, width])
    for (const [orientation, span, deep] of walls) {
      const c = Math.cos(yaw + orientation),
        s = Math.sin(yaw + orientation)
      const count = bayCount(span)
      const pitch = span / count
      const offset = deep * 0.5 + 0.085
      for (let j = 0; j < levels; j++) {
        let glow = false
        let tone = amber
        for (let k = 0; k < count; k++) {
          if (k % 2 === 0 || grouped() < 0.14) {
            glow = grouped() < (j === 0 ? 0.15 : 0.32)
            tone = grouped() < 0.61 ? amber : grouped() < 0.44 ? mint : ceiling
          }
          if (!glow) continue
          const u = pitch * (k + 0.5 - count * 0.5)
          if (corner && j === 0 && !orientation && Math.abs(u + width * 0.23) < 4) continue
          const dx = pitch - (k === 0 || k === count - 1 ? 0.53 : 0.13)
          rect(
            pane,
            [x + c * u + s * offset, 2.196 + j * 3.83, z - s * u + c * offset],
            [c * dx, 0, -s * dx],
            [0, 1.927, 0],
            tone,
            0.225 + 0.26 * grouped(),
            grouped(),
          )
        }
      }
    }
  }
  // Light is additive on the paving. Keep the patches below the raised
  // lawns and clear of the reflecting pool in the middle of the buildings.
  const pool = (x, z, w, d, tint, e, y = 0.019) => rect(light, [x, y, z], [w, 0, 0], [0, 0, d], tint, e)
  // Six sections of the orange arcade, between the column centres.
  const stations = [3.399, 9.604, 15.599, 21.597, 27.599, 33.629, 36.983]
  for (let j = 1; j < stations.length; j++) {
    const x = (stations[j] + stations[j - 1]) * 0.5,
      w = stations[j] - stations[j - 1]
    rect(strip, [x, 4.094, 48.808], [w - 0.34, 0, 0], [0, 0.069, 0], amber, 1.534)
    pool(x, 48.426, w * 1.58, 9.302, amber, 0.272)
  }
  for (let i = 0; i < 5; i++) pool(0.281, 19.639 + i * 5.414, 9.64, 7.676, ceiling, 0.206)
  pool(-6.591, 26.13, 9.442, 5.419, amber, 0.228)
  pool(-14.35, 26.166, 9.237, 5.646, amber, 0.186)
  // Spill from the lamps facing the pavement. The traffic lanes are
  // illuminated independently in pavement.js.
  for (let x of [-23.548, 0, 23.548]) pool(x, 63.57, 12.13, 9.623, ceiling, 0.322, 0.066)
  // Each path lamp is registered by the same builder as its post.
  for (let [x, z] of pathLights) pool(x, z, 4.576, 4.876, honey, 0.247, 0.048)
  return { panes, pools }
}

function cards(entries) {
  const pos = [],
    uv = [],
    props = [],
    tints = [],
    indices = []
  for (const { kind, centre, dx, dy, tint, energy, seed } of entries) {
    const n = pos.length / 3
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
    const c = new T.Color(tint)
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      for (let a = 0; a < 3; a++) pos.push(centre[a] + (u - 0.5) * dx[a] + (v - 0.5) * dy[a])
      uv.push(u, v)
      props.push(kind, energy, seed)
      tints.push(c.r, c.g, c.b)
    }
  }
  const geometry = new T.BufferGeometry()
  for (const [name, v, count] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['lamp', props, 3],
    ['colour', tints, 3],
  ]) {
    geometry.setAttribute(name, new T.Float32BufferAttribute(v, count))
  }
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  return geometry
}
const vs = `
  attribute vec3 lamp;
  attribute vec3 colour;
  varying vec3 source;
  varying vec3 warm;
  varying vec2 point;
  varying vec3 ray;
  void main(){
    source=lamp;warm=colour;point=uv;
    ray=position-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }
`
const fs =
  airShader +
  `
  varying vec3 source;
  varying vec3 warm;
  varying vec2 point;
  varying vec3 ray;
  void main(){
    float phase=smoothstep(.38,1.,lampPower);
    vec2 t=point*2.-1.;
    float level=source.y*phase;
    if(source.x<.5){
       // A fixed blind, lit ceiling and shelf. Fade fine slats at high altitude.
       float k=source.z;
       float curtain=1.-.387*step(.73,abs(t.x));
       float ceiling=.527+.58*smoothstep(.04,.921,point.y);
       float shadow=1.-.57*(1.-smoothstep(.08,.21,point.y))*(.19+.81*step(k*.66,point.x));
       float stripe=sin(point.y*138.4)*.068*(1.-smoothstep(.003,.028,fwidth(point.y)));
       float top=1.-smoothstep(.012,.086,abs(point.y-(.755+.085*k)));
       level*=curtain*ceiling*shadow*(1.+stripe)+.293*top;
    }else{
       level*=.881+.119*(1.-t.y*t.y);
    }
    vec3 surface=vec3(.012,.021,.029)+warm*level;
    gl_FragColor=vec4(airTo(surface,ray),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const poolFrag = `
 varying vec3 source;
 varying vec3 warm;
 varying vec2 point;
 varying vec3 ray;
 uniform float lampPower;
 void main(){
   vec2 t=point*2.-1.;
   float z=dot(t,t);
   float fade=1.-smoothstep(220.,368.,length(ray));
   float amount=exp(-2.771*z)*(1.-smoothstep(.52,1.,z));
   float e=source.y*smoothstep(.35,1.,lampPower)*fade*amount;
   if(e<.001)discard;
   gl_FragColor=vec4(warm,e);
   #include <colorspace_fragment>
 }
`
// Two small batches, no per-lamp draw calls or additional shadow maps.
export function fitYardLamps(world) {
  const { panes, pools } = yardLamps(world.pathLights)
  const uniforms = world.air.uniforms
  const group = new T.Group()
  group.name = '外廊 · 下班后'
  group.userData.noBake = true
  const shell = new T.Mesh(
    cards(panes),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vs,
      fragmentShader: fs,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  )
  const spread = new T.Mesh(
    cards(pools),
    new T.ShaderMaterial({
      uniforms: { lampPower: uniforms.lampPower },
      vertexShader: vs,
      fragmentShader: poolFrag,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    }),
  )
  spread.material.forceSinglePass = true
  spread.renderOrder = -4
  group.add(shell, spread)
  group.visible = false
  world.scene.add(group)
  world.glass.push((hour) => {
    group.visible = hour !== 0
  })
  return group
}
