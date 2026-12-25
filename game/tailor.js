// Measure garment pattern borders in millimetres on the rest mesh. Reuse
// one chart per pattern. No per-frame search and no extra GPU attributes.
import { bytes } from './rig.js'
import fabric from './art/textiles.json'
const cards = new Map()
function inset(slot, v) {
  if (cards.has(slot)) return cards.get(slot)
  const ix = new Uint16Array(bytes(fabric.mesh[slot][1]))
  const n = v.length / 8,
    edges = new Map()
  for (let i = 0; i < ix.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = ix[i + k],
        b = ix[i + ((k + 1) % 3)]
      const key = Math.min(a, b) * n + Math.max(a, b)
      if (edges.has(key)) edges.delete(key)
      else edges.set(key, [a, b])
    }
  // Topstitching is restricted to coats and shirts. Keep the cell size a
  // little larger than the width of the widest visible sewn border.
  const grid = new Map(),
    radius = 29 * 16
  const cell = (x, y, z) => x + 512 * (y + 512 * z)
  const pos = (id, k) => v[8 * id + k]
  for (const [a, b] of edges.values()) {
    const ax = pos(a, 0),
      ay = pos(a, 1),
      az = pos(a, 2)
    const bx = pos(b, 0),
      by = pos(b, 1),
      bz = pos(b, 2)
    if (Math.max(ay, by) < 1030 * 16) continue
    const x = bx - ax,
      y = by - ay,
      z = bz - az
    const len = x * x + y * y + z * z
    if (len < 1) continue
    const segment = [ax, ay, az, x, y, z, 1 / len]
    for (
      let i = Math.floor(Math.min(ax, bx) / radius) - 1;
      i <= Math.floor(Math.max(ax, bx) / radius) + 1;
      i++
    )
      for (
        let j = Math.floor(Math.min(ay, by) / radius) - 1;
        j <= Math.floor(Math.max(ay, by) / radius) + 1;
        j++
      )
        for (
          let k = Math.floor(Math.min(az, bz) / radius) - 1;
          k <= Math.floor(Math.max(az, bz) / radius) + 1;
          k++
        ) {
          const key = cell(i, j, k)
          if (!grid.has(key)) grid.set(key, [])
          grid.get(key).push(segment)
        }
  }
  const chart = new Uint16Array(n)
  for (let i = 0; i < n; i++) {
    const x = pos(i, 0),
      y = pos(i, 1),
      z = pos(i, 2)
    let nearest = radius * radius
    if (y > 1030 * 16) {
      const bucket = grid.get(cell(Math.floor(x / radius), Math.floor(y / radius), Math.floor(z / radius)))
      if (bucket)
        for (let k = 0; k < bucket.length; k++) {
          const line = bucket[k]
          const dx = x - line[0],
            dy = y - line[1],
            dz = z - line[2]
          const t = Math.max(0, Math.min(1, (dx * line[3] + dy * line[4] + dz * line[5]) * line[6]))
          const a = dx - t * line[3],
            b = dy - t * line[4],
            c = dz - t * line[5]
          nearest = Math.min(nearest, a * a + b * b + c * c)
        }
    }
    chart[i] = Math.round((65535 * Math.sqrt(nearest)) / radius)
  }
  cards.set(slot, chart)
  return chart
}
export function tailor(m, head) {
  for (const { start, src, slot, type } of m.patches) {
    if (type !== 7 || slot > 3) continue
    const chart = inset(slot, src)
    for (let j = 0; j < chart.length; j++) {
      const p = 4 * (start + j)
      head[p] = chart[j]
      head[p + 1] = 8192 * (slot + 1)
    }
  }
}
export const cotton = `
  if(vPlate.y>.026&&mm.y>1040.){
    float closeCloth=1.-smoothstep(.93,2.94,spread);
    float edge=vPlate.x*29.;
    float zone=smoothstep(1040.,1112.,mm.y);
    float rise=sin(mm.y*.058+mm.x*.04+mm.z*.062);
    float pitch=mm.x*.052-mm.y*.074+mm.z*.039+rise*.85;
    float spun=sin(3.28*mm.x+.042*mm.z+rise*.36)*sin(4.38*mm.y+.79*mm.x+mm.z*1.6);
    float ripple=.44*sin(pitch)+.28*sin(1.82*pitch)+.25*cos(mm.z*.25+mm.x*.053);
    float stripe=smoothstep(.47,.91,cos(2.19*mm.y+1.61*mm.x-1.4*mm.z));
    float crisp=exp(-.997*(edge-3.1)*(edge-3.1));
    float thread=exp(-2.1*(edge-3.9)*(edge-3.9));
    float rim=smoothstep(.47,2.3,edge)*(1.-smoothstep(2.3,5.7,edge));
    float lowSeam=1.-smoothstep(.02,1.6,edge);
    float bias=.057*rim-.151*lowSeam-.118*crisp;
    bias+=closeCloth*(thread*(.36-.38*stripe)+grain*.14+spun*.084);
    float nearSeam=1.-smoothstep(4.,18.,edge);
    float shaped=vPlate.y>.47?.29:1.;
    clothHeight=(.31*ripple*(.32+nearSeam)-.33*crisp+.45*rim-.31*lowSeam)*zone*shaped;
    diffuseColor.rgb*=1.+zone*shaped*(bias+.063*ripple*(.39+nearSeam));
    // Button and thread relief on the centre placket of the two open shirts.
    if(vPlate.y<.31&&abs(mm.x)<19.&&mm.z>68.&&mm.y<1361.){
      float u=mm.x-1.6*sin(.071*mm.y);
      float v=mod(mm.y-1350.+37.,74.)-37.;
      float r=length(vec2(u,v));
      float edge=1.-smoothstep(5.63,6.16,r);
      float raised=smoothstep(3.63,4.3,r)*(1.-smoothstep(4.9,5.95,r));
      float shadow=length(vec2(u-.14,v+1.78));
      float hole=1.-smoothstep(.41,.94,length(abs(vec2(u,v))-vec2(1.47,1.26)));
      float stitch=(1.-smoothstep(.2,.56,abs(abs(u)-1.42)))*(1.-smoothstep(.81,1.48,abs(v)));
      vec3 resin=mix(vec3(.045,.038,.033),diffuseColor.rgb,.31);
      diffuseColor.rgb*=.448+.552*smoothstep(5.23,7.86,shadow);
      diffuseColor.rgb=mix(diffuseColor.rgb,resin*(1.+raised*.76-.8*hole+.84*stitch),edge);
      clothHeight+=1.36*edge+.52*raised-.61*hole+.29*stitch;
    }
  }
`
export const ribbed = `
if(part==7. && detail>.02){
 vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
 vec3 e=cross(py,normal),f=cross(normal,px);
 float z=dot(px,e);
 vec3 gr=sign(z)*(dFdx(clothHeight)*e+dFdy(clothHeight)*f);
 vec3 bump=gr*(.00054*detail/max(1.e-12,abs(z)));
 normal=normalize(normal-bump*min(1.,.49/max(length(bump),.001)));
}
`
