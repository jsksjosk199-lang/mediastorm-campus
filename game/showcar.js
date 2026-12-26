// Small-batch bodywork. Keep the drawing in the local space of the
// vehicle (+Z is the front). Each piece carries its own paint response.
import { T, V, TAU } from './kit.js'
import { Faces, ink } from './stagecraft.js'
import { ranges } from './display-level.js'
import { projectRoom } from './room-light.js'
import { wallLight, onGlass, onMetal } from './hall-reflection.js'

export const coat = (color, metal = 0.04, rough = 0.65, style = 0, glow = 0) =>
  ink(color, metal, rough, glow, style)
export const pitch = coat(0x0d1013, 0.067, 0.713),
  trim = coat(0x303239, 0.118, 0.493),
  seal = coat(0x16171a, 0.012, 0.82)
export const alloy = coat(0xa5a6a5, 0.863, 0.232),
  fibre = coat(0x2f3134, 0.064, 0.854, 2)
export const lens = coat(0x333c40, 0.742, 0.087),
  laminate = coat(0x31454a, 0.514, 0.063, 4)
const unit = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)]
const asVec = (p) => (p.isVector3 ? p : V(...p))

export class Sheet extends Faces {
  piece(kind, begin, start, n = 0, m = 0, r = 0) {
    this.chunks ??= []
    this.chunks.push({ kind, begin, start, n, m, r, end: this.index.length })
  }
  polygon(points, material, n) {
    const p = points.map(asVec)
    for (let i = 1; i < p.length - 1; i++) {
      // Two consecutive arcs can share an endpoint when a cushion closes.
      // Omit the zero-area fan triangle, which has no defined surface normal.
      const normal = n || V().crossVectors(V().subVectors(p[i], p[0]), V().subVectors(p[i + 1], p[0]))
      if (!n && normal.lengthSq() < 1e-26) continue
      this.tri(p[0], p[i], p[i + 1], material, n || normal.normalize())
    }
  }
  // Flat panels reflect the room with a single normal, then roll into
  // a small lip. Shared highlights on the lip reveal the edge thickness.
  panel(points, material, hint, lip = 0.005) {
    const p = points.map(asVec),
      len = p.length
    let n = V()
    for (let i = 1; i < len - 1; i++) {
      n.crossVectors(p[i].clone().sub(p[0]), p[i + 1].clone().sub(p[0]))
      if (n.lengthSq() > 1e-12) break
    }
    if (n.lengthSq() < 1e-12) return
    n.normalize()
    if (hint && n.dot(asVec(hint)) < 0) {
      n.negate()
      p.reverse()
    }
    if (!lip) {
      this.polygon(p, material, n)
      return
    }
    const outside = p.map((a, i) => p[(i + 1) % len].clone().sub(a).normalize().cross(n).normalize())
    const edge = (a, i, k) => {
      const r = outside[(i + len - 1) % len].clone().add(outside[i])
      const den = Math.max(0.426, r.dot(outside[i]))
      return a.clone().addScaledVector(r, (-lip * k) / den)
    }
    const shoulder = p.map((a, i) => edge(a, i, 0.92))
    const corners = p.map((a, i) => edge(a, i, 0.189).addScaledVector(n, -lip * 0.251))
    this.polygon(shoulder, material, n)
    const base = this.index.length
    for (let i = 0; i < len; i++) {
      const j = (i + 1) % len
      const a = p[i].clone().addScaledVector(n, -lip * 1.045)
      const b = p[j].clone().addScaledVector(n, -lip * 1.045)
      const flat = outside[i],
        mid = flat.clone().lerp(n, 0.54).normalize()
      const start = this.size
      const end = (v, t, z, q) => {
        this.vertex(v, t, 0, q, material)
        this.vertex(z, t, 1, q, material)
      }
      end(shoulder[i], n, shoulder[j], 0)
      end(corners[i], mid, corners[j], 0.5)
      end(a, flat, b, 1)
      for (let k = start; k < start + 4; k += 2) this.index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
    this.piece('edge', base, 0, 0, 0, lip)
  }

  // Normal-continuous surface for formed steel, bent glass and lamp lenses.
  loft(n, m, surface, material) {
    const begin = this.index.length,
      start = this.size
    const at = (x, y) => asVec(surface(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))))
    const h = 0.0001
    const normalAt = (x, y) => {
      const a = at(x + h, y).sub(at(x - h, y))
      const b = at(x, y + h).sub(at(x, y - h))
      return a.cross(b)
    }
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const x = i / n,
          y = j / m
        let norm = normalAt(x, y)
        // At a mirror pole or the end of a grille, one grid direction
        // collapses to a point. Take the limiting tangent plane a tiny
        // distance inside the patch, keeping the vertex on its true rim.
        if (norm.lengthSq() < 1e-34) {
          norm = normalAt(Math.max(h, Math.min(1 - h, x)), Math.max(h, Math.min(1 - h, y)))
        }
        norm.normalize()
        const k = this.vertex(at(x, y), norm, x, y, material)
        if (j && i) this.index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    this.piece('loft', begin, start, n, m)
  }
  strip(a, b, material) {
    const begin = this.index.length,
      start = this.size
    for (let i = 1; i < a.length; i++)
      this.face(asVec(a[i - 1]), asVec(a[i]), asVec(b[i]), asVec(b[i - 1]), material)
    if (a.length >= 14) this.piece('rail', begin, start, a.length - 1)
  }
  line(points, r, material, width = 0, axis) {
    const begin = this.index.length,
      start = this.size
    const list = points.map(asVec)
    for (let i = 1; i < list.length; i++)
      if (width > 0) this.beam(list[i - 1], list[i], width, 2 * r, material, axis)
      else this.rod(list[i - 1], list[i], r, material, 8)
    this.piece('wire', begin, start, list.length - 1, width, r)
  }
  button(start, end, r, material, n = 14, r2 = r) {
    const begin = this.index.length
    const a = asVec(start),
      b = asVec(end)
    const f = V().subVectors(b, a).normalize()
    const x = f
      .clone()
      .cross(Math.abs(f.x) < 0.98 ? unit[0] : unit[1])
      .normalize()
    const y = f.clone().cross(x)
    const face = []
    for (let j = 0; j < n; j++) {
      const t = (j * TAU) / n
      face.push(
        b
          .clone()
          .addScaledVector(x, Math.cos(t) * r2)
          .addScaledVector(y, Math.sin(t) * r2),
      )
    }
    this.rod(a, b, r, material, n, r2)
    this.polygon(face, material, f)
    this.piece('dial', begin, 0, n, 0, r)
  }
  // Horizontal cross-sections, [y, x half-size, z half-size, x, z, radius].
  bolster(rows, mat, segments = 3) {
    let prev
    const loops = []
    for (const [y, w, d, x, z, k] of rows) {
      const t = Math.min(w, d, k)
      const loop = []
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= segments; j++) {
          const a = ((i + j / segments) * Math.PI) / 2
          const dx = i === 0 || i === 3 ? 1 : -1,
            dz = i < 2 ? 1 : -1
          loop.push(V(x + dx * (w - t) + t * Math.cos(a), y, z + dz * (d - t) + t * Math.sin(a)))
        }
      if (prev) this.strip([...prev, prev[0]], [...loop, loop[0]], mat)
      loops.push(loop)
      prev = loop
    }
    this.polygon(loops[0], mat)
    this.polygon(prev.slice().reverse(), mat)
  }
  build(b, mat, cast = true) {
    if (!this.size) return
    const g = this.geometry()
    ranges(this, g)
    g.setAttribute('color', g.attributes.ink)
    g.deleteAttribute('ink')
    const o = b.mesh(g, mat, cast)
    o.name = mat.name
    return o
  }
}

const parameters = `
varying vec4 finishData;
varying vec3 autoLocal;
float dustRoll(float x){
   float p=floor(x);
   float t=fract(x);
   float a=fract(.11369*p),b=fract(.11369*(p+1.));
   a*=a+33.871;b*=b+33.871;
   return mix(fract(a*(3.748+a)),fract(b*(3.748+b)),t*t*(3.-2.*t))-.5;
}
`
const mapTint = `
float modeOfPanel=finishData.w;
float brushMark=0.;
vec3 bodyN=normalize(cross(dFdx(autoLocal),dFdy(autoLocal)));
if(modeOfPanel>.5&&modeOfPanel<1.5){
   vec3 a=abs(bodyN);
   float along=a.y>.62?autoLocal.z:autoLocal.y;
   float lateral=a.x>.627?autoLocal.z:autoLocal.x;
   float p=along*1078.+lateral*.53;
   float footprint=fwidth(p);
   brushMark=(dustRoll(p)*.84+dustRoll(p*1.773)*.44)*(1.-smoothstep(.51,3.1,footprint));
   brushMark+=dustRoll(p*.209)*.413*(1.-smoothstep(3.,8.6,footprint));
   diffuseColor.rgb*=1.+.083*brushMark;
   // Skylight and a vertical falloff at wheel centre height.
   diffuseColor.rgb*=.812+.188*smoothstep(.289,1.289,autoLocal.y);
}else if(modeOfPanel>1.5&&modeOfPanel<2.5){
   vec2 uv=vec2(autoLocal.x+.771*autoLocal.z,autoLocal.y+.311*autoLocal.z)*763.;
   float h=sin(uv.x)*sin(uv.y);
   diffuseColor.rgb*=1.+.086*h*(1.-smoothstep(1.65,4.01,max(fwidth(uv.x),fwidth(uv.y))));
}
`
const normalTrim = `
if(modeOfPanel>.5&&modeOfPanel<1.5){
   vec3 axis=abs(bodyN.y)>.62?vec3(0.,0.,1.):vec3(0.,1.,0.);
   float mark=sin(dot(autoLocal,vec3(6.821,11.04,5.893)))*.00471;
   mark+=sin(dot(autoLocal,vec3(2.927,-8.93,14.115)))*.0031;
   vec3 span=normalize(mat3(viewMatrix)*mat3(autoBasis)*axis);
   normal=normalize(normal+span*(brushMark*.022+mark));
}
`
const carPaint = `
 if(modeOfPanel>2.5&&modeOfPanel<3.5){
   vec3 jet=autoLocal*726.;
   float footprint=length(fwidth(jet));
   float sparkle=fract(sin(dot(floor(jet),vec3(31.97,21.433,183.15)))*420.71);
   diffuseColor.rgb*=1.+.149*(sparkle-.5)*(1.-smoothstep(.716,2.81,footprint));
 }else if(modeOfPanel>5.5){
   vec2 twill=vec2(autoLocal.x+.743*autoLocal.y,autoLocal.z+.522*autoLocal.y)*382.;
   float angle=sin((twill.x+twill.y)*3.142)*sin((twill.x-twill.y)*2.36);
   diffuseColor.rgb*=1.+.258*angle*(1.-smoothstep(.791,1.74,length(fwidth(twill))));
 }
`
const varnish = `
 #ifdef USE_CLEARCOAT
   if(modeOfPanel>5.5){
     material.clearcoat=.847;
     material.clearcoatRoughness=.177+geometryRoughness;
   }else if(abs(modeOfPanel-3.)>.5){
     material.clearcoat=0.;
   }
 #endif
`
const steelResponse = `
 if(modeOfPanel>.5&&modeOfPanel<1.5){
    vec3 specularReturn=reflectedLight.indirectSpecular;
    float luma=dot(specularReturn,vec3(.215,.707,.078));
    outgoingLight+=mix(specularReturn,vec3(luma),.638)-specularReturn;
    outgoingLight*=vec3(1.,1.006,.995);
 }
`
const glassFinish = `
 #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
   float reflectFrac=.117+.705*pow(1.-nv,3.63);
   vec3 captured=getIBLRadiance(normalize(vViewPosition),normal,roughnessFactor);
   outgoingLight=mix(outgoingLight*.17+vec3(.016,.024,.023),captured,reflectFrac/diffuseColor.a);
 #endif
`
const tintGlass = `
 float nv=clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
 float windowReturn=pow(1.-nv,3.);
 float glassGrade=finishData.w;
 float strength=(glassGrade>4.6?.62:.435);
 diffuseColor.a=clamp(strength+.42*windowReturn,.267,.901);
`
export function showroomMaterial(center, truck, glass = false) {
  const lacquer = !truck && !glass
  const Base = lacquer ? T.MeshPhysicalMaterial : T.MeshStandardMaterial
  const material = new Base({
    name: glass ? 'Showroom windows' : 'Display coachwork',
    vertexColors: true,
    metalness: glass ? 0.534 : 0.537,
    roughness: 0.351,
    transparent: glass,
    side: T.DoubleSide,
    depthWrite: !glass,
  })
  if (lacquer) {
    material.clearcoat = 0.779
    material.clearcoatRoughness = 0.107
  }
  material.forceSinglePass = true
  if (truck) material.userData.hallDaylight = { value: new T.Vector3(1.05, 1.14, 1.24) }
  const yaw = truck ? 2.233 : 1.327
  const rotation = new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationY(yaw))
  material.onBeforeCompile = (s) => {
    s.uniforms.autoBasis = { value: rotation }
    if (truck) s.uniforms.hallDaylight = material.userData.hallDaylight
    s.vertexShader =
      'attribute vec4 part;varying vec3 autoLocal;varying vec4 finishData;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n autoLocal=position;finishData=part;',
      )
    s.fragmentShader =
      'uniform mat3 autoBasis;\n' +
      parameters +
      (truck ? wallLight : '') +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n' + mapTint + (lacquer ? carPaint : ''),
        )
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n' + (lacquer ? varnish : ''),
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=finishData.x;')
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(finishData.y+brushMark*.066,.036,1.);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n' + normalTrim + (glass ? tintGlass : ''),
        )
        .replace(
          '#include <opaque_fragment>',
          (glass ? glassFinish : steelResponse) +
            (truck ? (glass ? onGlass : onMetal) : '') +
            '\n#include <opaque_fragment>',
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*finishData.z;')
  }
  material.customProgramCacheKey = () =>
    glass ? (truck ? 'pickupGlass5' : 'standGlass4') : lacquer ? 'standRuby2' : 'pickupPaint5'
  return projectRoom(
    material,
    center,
    truck ? [9.17, 0.01, 10.61] : [-31.93, 0.012, -4.1],
    truck ? [22.187, 5.112, 21.101] : [-9.167, 9.71, 14.693],
  )
}
