import { T, TAU } from './kit.js'

// One transparent surface for each pair. The frame and the lenses share
// the same superellipse and optical centres. In scene views the reflection
// is sampled from the room environment already in use for metal and glass.
const coating = new T.MeshStandardMaterial({
  color: 0x889dab,
  metalness: 0.91,
  roughness: 0.111,
  envMapIntensity: 1.27,
  transparent: true,
  opacity: 0.042,
  depthWrite: false,
  side: T.FrontSide,
})
coating.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
     float cosine=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     float fresnel=pow(1.-cosine,3.);
     float luma=dot(outgoingLight,vec3(.213,.715,.072));
     diffuseColor.a=(opacity+.175*fresnel+.023*smoothstep(.74,3.,luma));
     // A thin antireflection layer with a restrained green-violet shift.
     vec3 ar=mix(vec3(.694,1.12,1.04),vec3(.931,.859,1.2),smoothstep(.02,.55,1.-cosine));
     outgoingLight=ar*outgoingLight/(1.+.28*luma)+vec3(.037,.062,.094);
     #include <opaque_fragment>
   `,
  )
}
const shared = new Map()
export function fitOptics(m, a, power, segments) {
  const key = power + ':' + (a.id === 'he') + ':' + a.f
  if (!shared.has(key)) {
    const vertices = [],
      indices = []
    const shift = (a.f ? 98 : 102) + 4
    for (const s of [-1, 1]) {
      const point = (x, y, d) => {
        vertices.push(
          0.001 * s * (34.69 + 29.34 * x),
          0.001 * (58 + (a.id === 'he' ? 22.53 : 20.7) * y - 1.11),
          0.001 * (shift + 35.4 - 3.61 * x + 1.5 * y + 4.44 * d),
        )
      }
      const centre = vertices.length / 3
      point(0, 0, 1)
      const tri = (i, j, k) => (s > 0 ? indices.push(i, j, k) : indices.push(i, k, j))
      for (let row = 1; row <= 6; row++) {
        const r = row / 6
        for (let i = 0; i < segments; i++) {
          const angle = (TAU * i) / segments,
            x = Math.cos(angle),
            y = Math.sin(angle)
          const lo = vertices.length / 3,
            hi = centre + 1 + (row - 1) * segments + ((i + 1) % segments)
          const q = r * Math.sign(x) * Math.abs(x) ** power,
            u = r * Math.sign(y) * Math.abs(y) ** power
          point(q, u, (1 - r * r) * (1 - 0.097 * u * u))
          if (row === 1) tri(centre, lo, hi)
          else {
            tri(lo - segments, lo, hi)
            tri(lo - segments, hi, hi - segments)
          }
        }
      }
    }
    const lens = new T.BufferGeometry()
    lens.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    lens.setIndex(indices)
    lens.computeVertexNormals()
    shared.set(key, lens)
  }
  const glass = new T.Mesh(shared.get(key), coating)
  glass.name = 'Spectacles'
  glass.renderOrder = 3
  glass.layers.mask = m.b.head.layers.mask
  m.b.head.add(glass)
}
