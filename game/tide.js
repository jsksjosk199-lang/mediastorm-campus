import { strip } from './valley.js'
import { T, V, TAU, random } from './kit.js'
import { Faces, litVertex, surface, sundown, ink, up } from './stagecraft.js'
import { skyShader } from './atmosphere.js'
import { reflector, bounceShader } from './bounce.js'
import { BANK_A as a, BANK_B as b } from './traceway.js'

// Periodic slopes for short capillary waves. Two dispersive scales slide
// across a third, sheared patch to break repetition at the water line.
export function swell() {
  const r = random(8716583),
    n = 256
  const data = new Uint8Array(n * n * 4),
    acc = new Float32Array(n * n * 3)
  for (let j = 0; j < 65; j++) {
    const freq = 2 + r() ** 1.3 * 46,
      angle = r() * TAU
    const k = Math.round(freq * Math.sin(angle)),
      l = Math.round(freq * Math.cos(angle) * 0.77)
    const amp = 1 / Math.sqrt(freq),
      phase = r() * TAU
    const waves = new Float32Array(n)
    for (let u = 0; u < n; u++) waves[u] = Math.cos((TAU * u) / n + phase) * amp
    for (let y = 0; y < n; y++) {
      let t = y * l
      for (let x = 0; x < n; x++) {
        const i = 3 * (y * n + x),
          w = waves[t & 255]
        t += k
        acc[i] += (w * k) / freq
        acc[i + 1] += (w * l) / freq
        acc[i + 2] += waves[(t + 64) & 255]
      }
    }
  }
  const byte = (x) => Math.min(255, Math.max(0, Math.round(128 + x * 38)))
  for (let i = 0; i < n * n; i++) {
    data[4 * i] = byte(acc[3 * i])
    data[4 * i + 1] = byte(acc[3 * i + 1])
    data[4 * i + 2] = byte(acc[3 * i + 2])
    data[4 * i + 3] = Math.floor(r() * 256)
  }
  const map = new T.DataTexture(data, n, n, T.RGBAFormat)
  map.generateMipmaps = true
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const datum = V(0, -4.2, 351)
export function river(g, parent, reflectSet, swells) {
  const water = new Faces(),
    mirror = reflector(g, reflectSet, '倒影 · 江岸')
  const uniforms = { ...g.world.air.uniforms, ...mirror.uniforms, waves: { value: swells } }
  strip(water, b + 3, -4.2, a - 3, -4.2, ink(0x283f47))
  const m = new T.ShaderMaterial({
    uniforms,
    vertexShader: litVertex,
    fragmentShader:
      surface +
      skyShader +
      sundown +
      bounceShader +
      `
    uniform sampler2D waves;
    void main(){
      vec3 ray=vWorld-cameraPosition;
      float t=weatherTime,d=length(ray);
      vec3 v=ray/d;
      vec2 p=vWorld.xz;
      vec3 wind=texture2D(waves,p*.001731+vec2(t*.0017,.0)).rgb-.5;
      p+=wind.xy*2.313;
      vec3 a=texture2D(waves,p*.069+vec2(t*.026,-t*.008)).rgb-.5;
      vec3 b=texture2D(waves,mat2(.7441,-.667,.667,.7441)*(p*vec2(.031,.025))+vec2(-t*.009,t*.006)).grb-.5;
      vec3 micro=texture2D(waves,p*.156+vec2(t*.039,t*.013)).rgb-.5;
      vec2 q=(a.xy*.61+b.xy+micro.xy*.265)*(.75+wind.z*.416)+.166*wind.xy;
      q+=.15*vec2(b.z*cos(p.y*1.5-t),a.z*sin(p.x*.8+t*1.2));
      vec3 n=normalize(vec3(q.x*.168,1.,q.y*.162));
      vec3 r=reflect(v,n);
      r.y=abs(r.y);
      float incidence=clamp(dot(-v,n),.0,1.);
      float fresnel=.041+.83*pow(1.-incidence,3.69);
      vec2 uv=bounceCoord(vWorld);
      float shear=dot(v.xz,q);
      vec2 shift=vec2(dot(vec2(v.z,-v.x),q)*.015,shear*.079);
      float f=clamp(1.-d*.00086,.36,1.);
      vec2 xy=uv+shift*f;
      vec3 spec=skyRadiance(r,2.46);
      vec3 mirror=texture2D(bounceMap,xy).rgb;
      vec2 s=vec2(0.,.003+abs(shift.y)*.21);
      mirror=.58*mirror+.21*(texture2D(bounceMap,xy+s).rgb+texture2D(bounceMap,xy-s).rgb);
      vec3 reflection=mix(spec,mirror,bounceWeight(xy));
      float spark=pow(max(0.,dot(weatherSun,r)),671.);
      float sun=pow(max(0.,dot(weatherSun,r)),49.);
      vec3 waterline=vec3(.081,.213,.227)*skylight()*(.476+.366*b.z);
      vec3 c=mix(waterline,reflection*vec3(.872,.937,.984),fresnel);
      c+=sunLight()*(min(1.,spark)*4.45+sun*.167);
      c+=skylight()*.038*(micro.b+a.b+.76);
      if(nightWash.w>.5) {
        vec3 origin=vec3(.0,92.,362.)-vWorld;
        float luminance=max(0.,dot(normalize(origin),r));
        float candle=max(0.,dot(normalize(vec3(.88,.306,-.395)),r));
        float sky=1.-smoothstep(360.,820.,length(origin));
        c+=nightWash.rgb*(.099*pow(luminance,13.)+.93*pow(luminance,136.))*(.41+.89*fresnel)*sky;
        c+=vec3(.87,.91,1.)*(.57*pow(candle,1198.)+.075*pow(candle,124.));
      }
      c=mix(c,airTo(c,ray),.373+.58*smoothstep(620.,1670.,d));
      c*=1.-.12*smoothstep(.75,.944,abs(wind.z));
      gl_FragColor=vec4(max(vec3(.0),c),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
  })
  const mesh = water.mount(parent, m, '江面', 11)
  const box = new T.Box3(V(-1110, -5, a), V(1110, -3.97, b))
  function update(g, enable) {
    const c = g.camera,
      e = c.position
    mesh.visible = enable && g.frustum.intersectsBox(box)
    if (!mesh.visible) return
    if (g.quality === 0) uniforms.bounceReady.value = 0
    else mirror.draw(c, datum, up, g.quality === 2 ? 0.47 : 0.297)
  }
  return { mirror, update, mesh }
}
