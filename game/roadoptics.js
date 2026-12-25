// Three actual views of the current road. Only update the mirrors in
// the driver's frustum. Each reflector has a separate rear optical axis.
import { T, V } from './kit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

function glass(side, w, h) {
  const geo = new T.PlaneGeometry(w, h, side ? 22 : 32, 12)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const s = uv.getX(i) * 2 - 1,
      t = uv.getY(i) * 2 - 1
    const m = Math.max(Math.abs(s), Math.abs(t)),
      n = side ? 2.58 : 9
    const k = m / Math.max(0.0001, (Math.abs(s) ** n + Math.abs(t) ** n) ** (1 / n))
    const x = s * k,
      y = t * k * (1 - 0.094 * s * side) + s * side * 0.118
    position.setXYZ(i, (w * x) / 2, (h * y) / 2, side ? 0.011 * (1 - x * x - 0.3 * y * y) : 0)
    uv.setXY(i, 0.5 - 0.5 * x, 0.5 + 0.5 * y)
  }
  return geo
}
function silver(target, side, U) {
  return new T.ShaderMaterial({
    uniforms: { ...U, viewBack: { value: target.texture }, side: { value: side } },
    vertexShader: `
    varying vec2 reflection;
    void main(){
       reflection=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
    `,
    fragmentShader: `
    varying vec2 reflection;
    uniform sampler2D viewBack;
    uniform float side,storm;
    void main(){
      vec2 axis=reflection-.5;
      float d=dot(axis,axis);
      vec2 p=.5+axis*(.964+.121*d);
      vec3 colour=texture2D(viewBack,clamp(p,.0,1.)).rgb;
      float flare=max(.0,.538-p.y)*smoothstep(.13,.56,abs(axis.x));
      if(side!=0.){
        vec2 cell=p*vec2(42.,21.);
        vec2 q=fract(cell)-.5;
        float r=fract(sin(dot(floor(cell),vec2(37.11,98.177)))*21578.631);
        float a=length(q-.321*vec2(cos(6.28*r),sin(6.28*r)));
        float water=(1.-smoothstep(.0,.187,a))*smoothstep(.563,.861,r)*storm;
        colour+=vec3(.096,.156,.214)*water;
        colour=colour*vec3(.812,.939,1.046)+vec3(.086,.127,.162)*flare;
      }else{
        colour*=vec3(.832,.923,1.072);
        float led=1.-smoothstep(.010,.026,length(vec2((reflection.x-.952)*3.79,reflection.y-.106)));
        colour+=vec3(.016,.61,.259)*led;
      }
      colour=colour*(1.-.37*d)+vec3(.009,.014,.022);
      gl_FragColor=vec4(colour,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
    `,
  })
}
export function rearview(parent, g, root, street, vehicle) {
  const scene = new T.Scene()
  const sky = g.world.air.dome.clone(),
    r = g.renderer
  const type = r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  scene.add(sky)
  scene.children.push(root, ...street.pieces)
  const graphite = new T.MeshBasicMaterial({ color: 0x121519 })
  const brushed = new T.MeshBasicMaterial({ color: 0x515963 })
  const units = [0, -1, 1].map((side) => {
    const mount = new T.Group()
    let w, h, res
    if (side) {
      mount.position.set(1.004 * side, 0.957, -0.519)
      mount.rotation.set(-0.081, -0.268 * side, 0, 'YXZ')
      w = 0.196
      h = 0.085
      res = 216
      const rim = new T.Mesh(glass(side, w + 0.014, h + 0.014), graphite)
      rim.position.z = -0.0019
      const lip = new T.Mesh(glass(side, w + 0.0164, h + 0.0164), brushed)
      lip.position.z = -0.0038
      mount.add(rim, lip)
    } else {
      mount.position.set(-0.125, 1.227, -0.261)
      mount.rotation.y = -0.483
      mount.rotation.x = 0.08
      w = 0.231
      h = 0.059
      res = 448
      const frame = new T.Mesh(new RoundedBoxGeometry(w + 0.014, h + 0.014, 0.026, 2, 0.009), graphite)
      frame.position.z = -0.014
      const stem = new T.Mesh(new RoundedBoxGeometry(0.023, 0.129, 0.026, 1, 0.005), graphite)
      stem.position.set(0, 0.068, -0.021)
      stem.rotation.x = 0.32
      const lip = new T.Mesh(new RoundedBoxGeometry(w + 0.0153, h + 0.0153, 0.013, 2, 0.006), brushed)
      lip.position.z = -0.0137
      mount.add(frame, stem, lip)
    }
    const target = new T.WebGLRenderTarget(res, Math.round((res * h) / w), { type })
    const screen = new T.Mesh(glass(side, w, h), silver(target, side, g.world.air.uniforms))
    screen.name = side ? (side === 1 ? '右后视镜' : '左后视镜') : '车内流媒体镜'
    mount.add(screen)
    parent.add(mount)
    const eye = side ? V(side * 1.025, 0.964, -0.504) : V(0, 1.225, 2.384)
    const sight = side ? V(side * 4.807, 0.662, 9.261) : V(0, 1.107, 18.813)
    const lens = new T.PerspectiveCamera(side ? 29 : 25, w / h, 0.138, 526)
    return { mount, screen, target, lens, eye, sight, side, last: -99, frames: 0 }
  })
  const ready = street.uniforms.bounceReady,
    at = V()
  const mask = new Uint8Array(street.pieces.length)
  const api = {
    units,
    active: false,
    cut() {
      for (const u of units) u.last = -99
    },
    render() {
      const on = api.active && vehicle.visible
      for (const u of units) {
        if (u.side) u.mount.visible = on
        if (!on) u.last = -99
      }
      if (!on) return
      // Interleave centre and wing views. After a cut all newly visible
      // mirrors are filled before the first frame reaches the player.
      let order = null,
        priority = 0.99
      const fresh = []
      for (const u of units) {
        if (!g.frustum.intersectsObject(u.screen)) continue
        const age = g.t - u.last
        const rate = (u.side ? [7, 15, 21] : [12, 22, 30])[g.quality]
        if (age > 0.243 || age < 0) fresh.push(u)
        else if (age * rate > priority) {
          order = u
          priority = age * rate
        }
      }
      if (!fresh.length) {
        if (!order) return
        fresh.push(order)
      }
      const old = r.getRenderTarget(),
        save = r.shadowMap.enabled,
        bounce = ready.value
      try {
        r.shadowMap.enabled = false
        vehicle.visible = false
        ready.value = 0
        for (let j = 0; j < street.pieces.length; j++) {
          const obj = street.pieces[j]
          mask[j] = +obj.visible
          obj.visible = true
        }
        for (const u of fresh) {
          const camera = u.lens
          camera.position.copy(u.eye).applyMatrix4(vehicle.matrixWorld)
          at.copy(u.sight).applyMatrix4(vehicle.matrixWorld)
          camera.up.set(0, 1, 0).applyQuaternion(vehicle.quaternion)
          camera.lookAt(at)
          camera.updateMatrixWorld()
          sky.position.copy(camera.position)
          r.setRenderTarget(u.target)
          r.render(scene, camera)
          u.last = g.t
          u.frames++
        }
      } finally {
        r.setRenderTarget(old)
        r.shadowMap.enabled = save
        street.pieces.forEach((q, i) => (q.visible = !!mask[i]))
        ready.value = bounce
        vehicle.visible = true
      }
    },
  }
  return api
}
