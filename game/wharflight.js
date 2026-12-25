// Floating luminaires along both banks. Geometry, beam directions and
// flares share an origin, also when the river reflects them from below.
import { T, V } from './kit.js'
import { Faces } from './stagecraft.js'
import { Flashes, steel, lumen } from './fixtures.js'
import { BANK_A, BANK_B } from './traceway.js'

function barges(parent, metal) {
  const mesh = new Faces(),
    heads = [],
    glow = new Flashes()
  const paint = steel(0x1d2535),
    frame = steel(0x768099)
  for (const dir of [-1, 1]) {
    const z = dir < 0 ? BANK_A + 5.76 : BANK_B - 5.76
    for (let i = 0; i < 6; i++) {
      const x = 39 * i - 95
      mesh.box(V(x, -3.92, z), 8.174, 1.44, 3.753, paint)
      mesh.box(V(x, -3.18, z), 8.446, 0.136, 3.834, frame)
      for (let k of [-1, 1]) {
        mesh.box(V(x, -3.69, z + k * 1.912), 8.23, 0.16, 0.14, 0xd4791d)
        const head = V(x + k * 2.416, -1.23, z)
        mesh.box(V(head.x, -2.905, z), 1.36, 0.461, 1.77, paint)
        mesh.rod(V(head.x, -2.76, z), V(head.x, -2.51, z), 0.468, frame, 12)
        for (let j of [-1, 1]) {
          const a = V(head.x + j * 0.498, -2.589, z)
          const b = V(head.x + j * 0.498, -1.766, z)
          mesh.beam(a, b, 0.19, 0.334, paint)
        }
        mesh.rod(V(head.x, -2.326, z), V(head.x, -1.322, z), 0.368, paint, 14, 0.431)
        mesh.rod(V(head.x, -1.323, z), head, 0.382, lumen(0xafd8ff, 2.411), 14)
        const lamp = dir > 0 ? 0x83acff : 0xffc286
        glow.add(head, lamp, 5.2, 1.29, 1.51)
        heads.push({ head, dir, slot: i, k })
      }
    }
  }
  mesh.mount(parent, metal, '趸船与摇头灯', 8)
  return { heads, glow }
}

export function riverLights(parent, U, art, metal) {
  const { heads, glow } = barges(parent, metal)
  glow.mount(parent, U, '江岸 · 射灯光晕')
  const geo = new T.InstancedBufferGeometry()
  // A circumscribed octagon bounds the finite cone. The radiance integral
  // uses the eye ray's point of closest approach to the central axis.
  const xyz = [],
    ix = [],
    sides = 10
  for (let j = 0; j < sides; j++) {
    const a = (j * Math.PI * 2) / sides,
      i = 2 * j,
      n = (i + 2) % (2 * sides)
    xyz.push(Math.cos(a), 0, Math.sin(a), Math.cos(a), 1, Math.sin(a))
    ix.push(i, n, i + 1, n, n + 1, i + 1)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(ix)
  geo.setAttribute(
    'source',
    new T.InstancedBufferAttribute(new Float32Array(heads.flatMap(({ head }) => head.toArray())), 3),
  )
  geo.setAttribute(
    'design',
    new T.InstancedBufferAttribute(
      new Float32Array(heads.flatMap(({ dir, slot, k }) => [dir, slot, k])),
      3,
    ),
  )
  geo.instanceCount = heads.length
  const material = new T.ShaderMaterial({
    uniforms: { ...art, nightWash: U.nightWash },
    transparent: true,
    side: T.FrontSide,
    blending: T.AdditiveBlending,
    depthTest: true,
    depthWrite: false,
    vertexShader: `
   attribute vec3 source;
   attribute vec3 design;
   uniform float sequence;
   uniform vec4 nightWash;
   varying vec3 eyeRay;
   varying vec3 origin;
   varying vec3 beam;
   varying vec3 radiance;
   varying float fade;
   void main(){
     float a=sequence*6.28318530718/56.;
     float side=design.x;
     float station=design.y-2.5;
     float pair=design.z;
     float sweep=sin(a*5.+station*.612);
     float x=sin(station*1.12+3.*a+pair*.69)*.274+pair*.176;
     float z=side*(-.197+pair*.177+.248*sweep);
     beam=normalize(vec3(x,1.,z));
     vec3 u=normalize(cross(beam,vec3(0.,0.,1.)));
     vec3 v=cross(u,beam);
     float h=position.y*141.;
     float radius=.451+h*.059;
     vec3 pos=source+beam*h+(u*position.x+v*position.z)*radius;
     origin=source-cameraPosition;
     eyeRay=pos-cameraPosition;
     vec3 base=pair>0.?vec3(.188,.38,.982):vec3(.851,.434,.19);
     radiance=mix(base,nightWash.rgb,.29);
     fade=(.57+.41*pow(.5+.5*cos(station*.8+a*8.),2.))*(1.-smoothstep(486.,913.,length(origin)));
     gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
    fragmentShader: `
   varying vec3 eyeRay;
   varying vec3 origin;
   varying vec3 beam;
   varying vec3 radiance;
   varying float fade;
   void main(){
     vec3 d=normalize(eyeRay);
     float e=dot(beam,d);
     float h=clamp((dot(d,origin)*e-dot(beam,origin))/max(.0001,1.-e*e),0.,141.);
     vec3 pos=origin+beam*h;
     float t=max(0.,dot(d,pos));
     float radius=.41+h*.052;
     vec3 p=pos-t*d;
     float r=dot(p,p)/(radius*radius);
     if(r>1.||t<.032)discard;
     float core=.76*exp(-4.31*r)+.24*sqrt(1.-r);
     float profile=core*fade*(1.-smoothstep(42.,139.,h));
     profile*=.44/(1.+.065*h)*(.48+.41*e*e+.198*e);
     profile*=smoothstep(.35,8.,t);
     gl_FragColor=vec4(radiance*profile,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  const item = new T.Mesh(geo, material)
  item.name = '双岸 · 空中光束'
  item.frustumCulled = false
  item.renderOrder = 729
  parent.add(item)
  return item
}
