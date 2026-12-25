import { T } from './kit.js'
import { passes, printUV } from './press-pass.js'
import { eyeData } from './cornea.js'
import { tailor, cotton } from './tailor.js'
import { lightPortrait } from './portrait-light.js'
import { bytes } from './rig.js'
import cuts from './art/textiles.json'
import ensemble from './art/ensemble.json'
import nuancePlate from './art/nuances.json'
import { atlasUV, baseColors } from './complexion.js'
import pigmentPhoto from './art/pigment.json'
import hair from './art/fibres.json'
import { comb } from './comb.js'
import atlas from './art/dermis.json'
import contacts from './art/contacts.json'

// The four atlas quadrants contain the face areas of CC0 skin materials.
// The rest of each body is modelled separately. Skin, eyes, hair and fabric
// share a single indexed draw, skeleton and shadow receiver per actor.
const mat = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  alphaToCoverage: false,
  vertexColors: true,
  roughness: 0.78,
  metalness: 0.006,
  envMapIntensity: 0.29,
})
const gallery = ensemble.sources.map(() => {
  const t = new T.Texture()
  t.flipY = false
  t.anisotropy = 2
  return t
})
const nuance = new T.Texture()
nuance.flipY = false
nuance.anisotropy = 2
const facePlate = new T.Texture()
facePlate.flipY = false
facePlate.anisotropy = 2
const threads = new T.Texture()
threads.flipY = false
threads.anisotropy = 2
const fibres = new T.Texture()
const directions = new T.DataTexture()
fibres.flipY = false
fibres.anisotropy = 2
const dermis = new T.Texture()
dermis.flipY = false
dermis.anisotropy = 2
// Keep a single CPU source for switching quality. Resize before the
// first upload on compact displays, and release replaced GPU copies.
const sheets = []
export function sizeSkin(quality, compact) {
  const limit = quality === 0 ? 768 : quality === 1 && compact ? 1024 : Infinity
  for (const [map, image] of sheets) {
    const scale = Math.min(1, limit / Math.max(image.width, image.height))
    const w = Math.round(image.width * scale),
      h = Math.round(image.height * scale)
    if (map.image.width === w && map.image.height === h) continue
    let dest = image
    if (scale < 1) {
      dest = document.createElement('canvas')
      dest.width = w
      dest.height = h
      const ctx = dest.getContext('2d', { willReadFrequently: true })
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, w, h)
    }
    map.dispose()
    map.image = dest
    map.needsUpdate = true
  }
}
let load
export function prepareSkin() {
  if (!load) {
    load = Promise.all(
      [
        [dermis, atlas],
        [fibres, hair],
        [threads, cuts],
        [facePlate, pigmentPhoto],
        [nuance, nuancePlate],
        ...gallery.map((t, i) => [t, ensemble.sources[i]]),
      ].map(async ([target, source]) => {
        const image = new Image()
        image.src = source.source
        await image.decode()
        if (target === fibres) comb(directions, image)
        target.image = image
        sheets.push([target, image])
        target.needsUpdate = true
      }),
    )
  }
  return load
}

const vertex = `
attribute vec4 textile;
attribute vec2 occlusion;
varying float scalp;
attribute vec4 follicle;
varying vec4 vPlate;
varying vec4 vSurface;
varying vec2 vEyeKey;
varying vec3 vDress;
`
const frag = `
varying float scalp;
varying vec4 vPlate;
uniform sampler2D filmPlate;
uniform sampler2D filmPass;
uniform sampler2D extraSkin;
uniform sampler2D portraitsOne;
uniform sampler2D portraitsTwo;
uniform vec3 skinTone[31];
uniform float skinLayer;
varying vec4 vSurface;
varying vec2 vEyeKey;
varying vec3 vDress;
uniform sampler2D filmDermis;
uniform sampler2D filmHair;
uniform sampler2D hairAxis;
uniform sampler2D filmDress;
uniform vec3 filmNeutral[4];
// Micro-fibres live on the rest mesh. Fade them before they alias at a distance.
float mottling(vec3 k){
  k=fract(k*vec3(.1031,.1030,.0973));
  k+=dot(k,k.zyx+33.33);
  return fract((k.x+k.y)*k.z)-.5;
}
`
const pigment = `
float part = floor(vSurface.w*8.+.5);
vec3 mm=vDress*1000.;
vec3 footprint=fwidth(mm);
float spread=max(footprint.x,max(footprint.y,footprint.z));
float micro=1.-smoothstep(.38,2.6,spread);
float grain=micro*mottling(floor(mm*1.81));
float nail=0.;
float clothHeight=0.;
vec2 weft=vec2(0.);
float combShift=0.;
if(part==8.){
  // A rounded nail bed, translucent free edge and darker cuticle. Fade
  // from material detail to vertex colour before the lines turn subpixel.
  vec3 tip=(vSurface.xyz*2.-1.)*vec3(3.,10.,12.);
  float closeView=1.-smoothstep(2.6,9.,spread);
  float back=smoothstep(.68,3.17,tip.z);
  vec2 pad=abs(tip.xy);
  float outline=length(max(vec2(0.),pad-vec2(.31,.27)))-.648;
  float aa=.047+.123*min(spread,1.8);
  nail=(1.-smoothstep(-aa,aa,outline))*back*closeView;
  float rim=(1.-smoothstep(.018,.185+aa,abs(outline-.061)))*back*closeView;
  float edge=smoothstep(.593,.881,tip.y);
  float flex=abs(tip.y+3.21+.152*cos(tip.x*1.69)+.021*sin(tip.x*8.));
  float fold=(1.-smoothstep(.082,.24,flex))*back*closeView;
  float blush=(1.-smoothstep(1.1,3.,abs(tip.y)))*closeView;
  diffuseColor.rgb*=vec3(1.,1.-.084*blush,1.-.069*blush)*(1.-.192*rim-.169*fold);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.971,.784,.812)+vec3(.053,.047,.051)+vec3(.187,.19,.196)*edge,nail);
  diffuseColor.rgb*=1.+grain*.082+.026*closeView*mottling(floor(mm*.37));
} else if(part==7.&&vSurface.w>.898) {
  // A bias cut over the moving shoulder, ribbing at the hems and
  // a pair of zipper tapes. All coordinates stay on the bind pose.
  float panel=vSurface.z;
  float x=abs(mm.x);
  float ride=.021*mm.y+sin(.023*mm.x+.014*mm.z);
  float drift=mm.y*.067+.029*mm.x+.037*mm.z+1.52*cos(ride);
  float rise=.42*sin(drift)+.28*sin(drift*1.92)+.30*cos(ride*2.2+.052*mm.x);
  float closeView=1.-smoothstep(1.2,4.3,spread);
  float loops=sin(4.55*mm.y+mm.x*1.22)*cos(mm.x*3.3+mm.z*.861+.434*sin(mm.y*1.24));
  float bias=.019*rise+.116*grain+.081*loops*micro;
  clothHeight=.281*rise;
  if(panel<.26){
    float joining=abs(mm.x)-(185.-.43*(mm.y-1310.));
    float tape=1.-smoothstep(.55,1.82+spread*.75,abs(joining));
    float raglan=tape*smoothstep(1310.,1330.,mm.y);
    bias-=raglan*.135;
    clothHeight-=raglan*.29;
    if(panel<.12&&mm.z>34.){
       float teeth=1.-smoothstep(.65,1.57+spread*.34,x);
       float trim=1.-smoothstep(4.,6.46+spread*.41,x);
       float thread=(1.-smoothstep(.25,1.13+.32*spread,abs(x-6.86)))*closeView;
       float tooth=.5+.5*cos(mm.y*2.3);
       bias+=.069*thread-.164*trim-.264*teeth;
       diffuseColor.rgb+=vec3(.019+.039*closeView*tooth)*teeth;
       clothHeight+=trim*.56+teeth*(.39+.28*tooth*closeView);
    }
  }
  diffuseColor.rgb*=1.+bias;
} else if(part==7.){
  vec3 texel=texture2D(filmDress,vSurface.xy).rgb;
  float mean=dot(texel,vec3(.28,.55,.17));
  float dye=clamp(mean/max(.10,vSurface.z),.15,1.82);
  // Keep the crew-neck tees unprinted. Let the weave and folds read through.
  if(vSurface.x<.333 && vSurface.y>.5 && mm.y>1030.){
    float rear=1.-smoothstep(-55.,-6.,mm.z);
    float smoothPanel=(1.-smoothstep(143.,171.,abs(mm.x)))*smoothstep(1136.,1187.,mm.y)*(1.-smoothstep(1409.,1442.,mm.y));
    float front=smoothstep(23.,78.,mm.z)*(1.-smoothstep(74.,112.,abs(mm.x-92.)));
    dye=mix(dye,.96+.057*sin(.047*mm.x+.032*mm.y),max(front,rear)*smoothPanel);
  }
  // The original outer jacket and shirt use a very bold woven stripe.
  // Retain its directional detail but mute the contrast at the neckline.
  if(vSurface.y<.5 && vSurface.x> .333 && mm.y>1030.){
    float band=smoothstep(1220.,1450.,mm.y);
    dye=mix(dye,.947,mix(.348,.57,band));
  }
  // Compress contrast on the light exercise fabrics. The material ID
  // still rounds to cloth, including its fine normal map and edge fuzz.
  if(vSurface.w<.858)dye=.965+.314*(dye-1.);
  vec3 tint=(texel-mean)*(vSurface.w<.858?.15:.26);
  diffuseColor.rgb*=dye*dye*(1.+tint+grain*.12);
  ${cotton}
 } else if(part==0. && vSurface.z>.916) {
  float u=atan(mm.x,mm.z-13.);
  float h=mm.y-1642.-.052*(mm.z-13.)-.047*mm.x;
  float cuff=1.-smoothstep(60.,63.,h);
  float phase=u*116.+.007*h+.157*sin(.296*h+u*3.);
  float clear=1.-smoothstep(1.18,3.42,fwidth(phase));
  float columns=cos(phase);
  float loops=cos(h*2.11+1.79*abs(sin(.5*phase)));
  float seam=exp(-10.*abs(sin(3.*u+.26+.016*sin(h*.28))));
  float yarn=(columns*.186+loops*.087)*clear+grain*.202;
  diffuseColor.rgb*=1.+yarn-(1.-cuff)*(.051+seam*.35);
} else if(part==5. && vPlate.w>.91){
  diffuseColor.rgb*=texture2D(filmPass,vPlate.xy).rgb;
} else if(part==6.){
  vec4 lock=texture2D(filmHair, vSurface.xy);
  float alpha=lock.a;
  float edge=.306;
  float hairDye=0.;
  float tendril=0.;
  if(scalp<.88){
    float pulled=1.-step(.03,vSurface.z)+step(.22,vSurface.z)*(1.-step(.30,vSurface.z))+step(.485,vSurface.z);
    float motion=mix(.353,-.078,pulled);
    float p=mm.x+motion*mm.y+.72*sin(mm.x*.187+mm.y*.056)+.24*sin(mm.x*.28-mm.y*.228);
    float lockGroup=sin(.708*p+.66*sin(.187*p)+.74*grain);
    float fibre=sin(5.37*p+.034*mm.z)*micro;
    float opacity=smoothstep(.459,.696,scalp+.059*lockGroup+.049*fibre+grain*.06);
    if(opacity<.17 && alpha<.96)discard;
    if(opacity<.095 && alpha<.999)discard;
    if(opacity<.026)discard;
    hairDye=.14*pulled*(1.-opacity)*(1.-opacity);
    tendril=(1.-opacity)*(.315+.411*fibre)*micro;
    edge+=.118*(1.-opacity);
  }
  if(alpha<edge*.79) discard;

  vec4 axis=texture2D(hairAxis,vSurface.xy);
  weft=axis.rg*2.-vec2(256./255.);
  float raw=lock.g-axis.b;
  float contrast=clamp(raw/(.069+axis.a*.277),-1.38,1.36);
  combShift=clamp(contrast*.628+(axis.b-.5)*1.08,-.99,.99);
  float streak=max(.394,.984+1.256*(axis.b-.485)+.421*contrast);
  diffuseColor.rgb*=streak*streak*(.667+.419*alpha);
  diffuseColor.rgb+=vec3(.0024,.0016,.0012)*(.799+streak*.25);
  diffuseColor.rgb*=1.+tendril;
  diffuseColor.rgb+=hairDye*vec3(.61,.339,.234);
  if(vPlate.w<.84){
    float rooted=1.-step(.221,vSurface.z);
    float az=atan(mm.x,mm.z-18.);
    float u=az*79.-mm.y*(.118+.068*sin(az*16.));
    float q=sin(u*1.161+.42*sin(u*2.38+mm.y*.142));
    float strays=.059*(q+.52*sin(.694*u+.13*mm.y))+.071*micro*sin(5.981*u+1.48*grain)+grain*.037;
    float coverage=vPlate.w+strays;
    if(coverage<mix(.428,.492,rooted))discard;
    float haze=1.-smoothstep(.426,.799,coverage);
    float blend=mix(.056,.39,rooted)*haze*haze;
    diffuseColor.rgb=mix(diffuseColor.rgb,vPlate.rgb*.737,blend);
  }
} else if(part==1.){
  vec2 uvSkin = vSurface.xy;
  int doc=int(step(.5,uvSkin.x)+2.*step(.5,uvSkin.y));
  vec3 c = texture2D(filmDermis,uvSkin).rgb;
  vec3 rel=clamp(c/filmNeutral[doc],.19,1.41);
  vec3 shaped=rel*rel;
  float lip=smoothstep(57.,71.,1642.-mm.y)*(1.-smoothstep(88.,107.,1642.-mm.y));
  shaped=mix(shaped,vec3(dot(shaped,vec3(.42,.46,.12))),lip*.33);
  vec3 tone=mix(vec3(1.),shaped,vSurface.z);
  if(vPlate.z>.001){
    int number=int(floor(vPlate.w*32.+.5));
    vec3 target=number<4 ? texture2D(filmPlate,vPlate.xy).rgb : number<13?texture2D(extraSkin,vPlate.xy).rgb:number<22?texture2D(portraitsOne,vPlate.xy).rgb:texture2D(portraitsTwo,vPlate.xy).rgb;
    vec3 diffuseAvg=skinTone[number];
    vec3 sampleTone=clamp(target/diffuseAvg,.125,1.37);
    vec3 pigment=sampleTone*sampleTone;
    float weight=vPlate.z*skinLayer*(doc<2?.772:.86);
    pigment=mix(pigment,vec3(dot(pigment,vec3(.37,.49,.14))),.124);
    float eyeArc=1.-smoothstep(7.,18.,abs(mm.y-1642.));
    pigment=mix(pigment,sqrt(pigment),eyeArc*.336);
    // Keep painted cast shadows from doubling the shadow of a shaped corner.
    float lipY=(vSurface.w*65535.-8192.)/78.;
    float ends=smoothstep(12.,21.,abs(mm.x))*(1.-smoothstep(21.,30.,abs(mm.x)))*(1.-smoothstep(1.25,7.6,abs(lipY)));
    pigment=mix(pigment,sqrt(pigment),ends*.78);
    tone=mix(tone,pigment,weight);
    tone=mix(tone,vec3(1.),.211*ends);
  }
  diffuseColor.rgb*=tone;
  float noiseLine=grain*.88+.7*sin(mm.x*.673+mm.y*.067+sin(mm.x*.21+mm.y*.12))+micro*.64*sin(mm.x*4.13+mm.y*.562+1.6*sin(mm.x*.23-mm.z*.12+mm.y*.075));
  float wisps=smoothstep(.285,.683,scalp+noiseLine*.033)*step(1596.,mm.y);
  diffuseColor.rgb*=1.-wisps*.512;
  diffuseColor.rgb*=1.+grain*.074;
} else if(part==0.){
  float thread=sin(mm.y*3.31+sin(mm.x*.126+mm.z*.18))*sin(3.71*(mm.x+mm.z));
  float mottled=mottling(floor(mm*.2))*(1.-smoothstep(2.,8.,spread));
  diffuseColor.rgb*=1.+micro*thread*.068+grain*.18+.052*mottled;
} else if(part==2.){
  if(vSurface.w>.265&&spread>2.4)discard;
  diffuseColor.rgb*=1.+grain*.16;
}
`
const skinLayer = { value: 1 }
export const setComplexion = (v) => {
  skinLayer.value = v
}
mat.onBeforeCompile = (s) => {
  s.uniforms.skinTone = { value: baseColors.map((c) => new T.Vector3(...c).multiplyScalar(1 / 255)) }
  s.uniforms.extraSkin = { value: nuance }
  s.uniforms.portraitsOne = { value: gallery[0] }
  s.uniforms.portraitsTwo = { value: gallery[1] }
  s.uniforms.skinLayer = skinLayer
  s.uniforms.filmPlate = { value: facePlate }
  s.uniforms.filmPass = { value: passes }
  s.uniforms.filmDress = { value: threads }
  s.uniforms.hairAxis = { value: directions }
  s.uniforms.filmHair = { value: fibres }
  s.uniforms.filmDermis = { value: dermis }
  s.uniforms.filmNeutral = { value: atlas.neutral.map((c) => new T.Vector3(...c).multiplyScalar(1 / 255)) }
  s.vertexShader =
    vertex +
    s.vertexShader
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vSurface=textile; vDress=position; vPlate=follicle; vEyeKey=vec2(0.);',
      )
      .replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      vec3 spread = textile.w>.10 && textile.w<.17 ? vec3(.76,.91,1.) : vec3(.96,.975,1.);
      vColor.rgb*=vec3(1.)-spread*occlusion.x; scalp=occlusion.y;
    `,
      )
  s.fragmentShader =
    frag +
    s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + pigment)
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      if(part==1.) roughnessFactor=.606+.093*grain;
      if(part==8.) roughnessFactor=mix(.598+.11*grain,.347,nail);
      if(part==2.||part==6.) roughnessFactor=.73+.09*grain;
      if(part==3.) roughnessFactor=.28;
      if(part==4.) roughnessFactor=.435;
      if(part==5.) roughnessFactor=.57;
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      if(part==8.)outgoingLight+=diffuseColor.rgb*vec3(.079,.028,.013)*(1.-max(dot(normal,normalize(vViewPosition)),0.));
      if(part==1.) {
        float fresnel=1.-max(dot(normal,normalize(vViewPosition)),0.);
        outgoingLight+=diffuseColor.rgb*vec3(.056,.022,.014)*fresnel;
        float inner=(vSurface.w*65535.-8192.)/78.;
        float crease=1.-smoothstep(.99,3.25,abs(inner));
        float recess=(1.-step(1596.,mm.y))*smoothstep(.339,.928,scalp)*(.29+.71*crease);
        outgoingLight=mix(outgoingLight,vec3(.027,.0047,.0042)+diffuseColor.rgb*.055,.997*recess);
      }
      #include <opaque_fragment>
    `,
      )
  lightPortrait(s)
}
mat.customProgramCacheKey = () => 'crew-surface/2'

// Only the portrait softbox needs a live shadow. Treat the hair card
// cutouts like the colour pass and let light pass through the clear glass.
export function portraitCaster() {
  const mat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.hairCoverage = { value: fibres }
    s.vertexShader =
      'attribute vec4 textile;attribute vec4 follicle;attribute vec2 occlusion;varying vec4 makeup;varying vec2 fine;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nmakeup=textile;fine=vec2(follicle.w,occlusion.y);',
      )
    s.fragmentShader =
      'uniform sampler2D hairCoverage;varying vec4 makeup;varying vec2 fine;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
      float part=floor(makeup.w*8.+.5);
      if(part==6.&&(texture2D(hairCoverage,makeup.xy).a<.26||fine.y<.45))discard;
      if(part==6.&&fine.x<.435)discard;
      if(part==3.)discard;
      #include <alphatest_fragment>
      `,
      )
  }
  return mat
}

export function finishSkin(m, a, mesh) {
  mesh.geometry.userData.faceOffset = m.cheeks
  mesh.userData.styleParts = m.styleParts
  const uv = new Uint16Array(bytes(a.f ? atlas.female : atlas.male))
  const surface = new Uint16Array(m.n * 4)
  for (const [start, end, type] of m.surfaces) {
    for (let i = start; i < end; i++) {
      const j = i * 4
      surface[j + 3] = type * 8192
    }
  }
  for (const { start, src, box, type, slot } of m.patches) {
    const [x, y, w, h] = box
    for (let i = 0, j = start * 4; i < src.length; i += type === 7 ? 8 : 5, j += 4) {
      const u = src[i + 3] < 0 ? -1 - src[i + 3] : src[i + 3]
      surface[j] = Math.round(65535 * (x + (w * u) / 32767))
      surface[j + 1] = Math.round(65535 * (y + (h * src[i + 4]) / 32767))
      surface[j + 2] = type === 7 ? cuts.median[slot * 4 + (src[i + 7] >> 8)] * 257 : slot * 4096
      surface[j + 3] = type * 8192
    }
  }
  for (const { start, marks } of m.hands || []) {
    for (let i = 0, j = start * 4; i < marks.length; i += 3, j += 4) {
      surface[j] = marks[i]
      surface[j + 1] = marks[i + 1]
      surface[j + 2] = marks[i + 2]
      surface[j + 3] = 65535
    }
  }
  if (m.brow) for (let i = m.brow[0]; i < m.brow[1]; i++) surface[i * 4 + 3] = 17960
  if (m.knit)
    for (let i = m.knit[0]; i < m.knit[1]; i++) {
      surface[i * 4 + 3] = 0
      surface[i * 4 + 2] = 65535
    }
  const mature = a.id === 'gao' || a.id === 'yan' || a.id === 'li' || (a.style === 3 && !a.id)
  atlasUV(m, mesh, a)
  tailor(m, mesh.geometry.attributes.follicle.array)
  eyeData(m, mesh.geometry, a, surface)
  printUV(m, mesh.geometry.attributes.follicle)
  if (m.fringe?.trim) {
    const buf = mesh.geometry.attributes.follicle.array
    const c = new T.Color(a.skin)
    const { start, trim } = m.fringe
    for (let j = 0; j < trim.length; j++) {
      const q = (start + j) * 4
      buf[q] = Math.round(65535 * c.r)
      buf[q + 1] = Math.round(65535 * c.g)
      buf[q + 2] = Math.round(65535 * c.b)
      buf[q + 3] = trim[j]
    }
  }
  const u = a.f ? 32768 : 0,
    v = mature ? 32768 : 0
  for (let i = 0, j = m.cheeks * 4; i < uv.length; i += 3, j += 4) {
    surface[j] = u + (uv[i] >> 1)
    surface[j + 1] = v + (uv[i + 1] >> 1)
    const k = (j >> 2) * 3
    const neck = T.MathUtils.smoothstep(m.v[k + 1], 1.509, 1.544)
    surface[j + 2] = Math.round(uv[i + 2] * neck)
    // One material code spans 8192 steps. Keep the signed, sub-millimetre
    // lip coordinate inside that band, without another vertex fetch.
    surface[j + 3] = 8192 + Math.round(78 * (m.lipTrack?.[i / 3] ?? 0))
  }
  mesh.geometry.setAttribute('textile', new T.Uint16BufferAttribute(surface, 4, true))
  const contact = new Uint8Array(m.n * 2)
  if (m.fringe)
    for (let i = 0; i < m.fringe.fade.length; i++) contact[2 * (m.fringe.start + i) + 1] = m.fringe.fade[i]
  if (m.hairline)
    for (let j = 0; j < m.hairline.length; j++) contact[2 * (m.cheeks + j) + 1] = m.hairline[j]
  const entry = contacts[a.en || a.id]
  if (entry && entry[0] === m.n) {
    const nibbles = new Uint8Array(bytes(entry[1]))
    for (let i = 0; i < m.n; i++) {
      const q = (nibbles[i >> 1] >> ((i & 1) * 4)) & 15
      contact[2 * i] = Math.round(255 * 0.82 * (q / 15) ** 2)
    }
  }
  // The scalp mask is only needed above the brow. Reuse it below the
  // nose for the recessed lip edge without adding another vertex attribute.
  for (const [i, v] of m.oral) contact[2 * i + 1] = v
  for (let i = m.enamel[0]; i < m.enamel[1]; i++) contact[2 * i] = Math.min(155, contact[2 * i])
  mesh.geometry.setAttribute('occlusion', new T.Uint8BufferAttribute(contact, 2, true))
  // Remove specular pinches where the irregular cut meets the neck rings.
  const { normal, position } = mesh.geometry.attributes
  const n = m.neck
  if (m.cuffs) {
    const left = new T.Vector3(),
      right = new T.Vector3()
    for (const [i, j] of m.cuffs.joints) {
      left.fromBufferAttribute(normal, i).add(right.fromBufferAttribute(normal, j)).normalize()
      normal.setXYZ(i, left.x, left.y, left.z)
      normal.setXYZ(j, left.x, left.y, left.z)
      contact[i * 2] = contact[j * 2] = Math.min(contact[i * 2], contact[j * 2])
    }
  }
  const vertexNormal = new T.Vector3(),
    local = new T.Vector3()
  for (let k = n.first; k < n.last; k++) {
    if (k >= n.end && k < n.start) continue
    const x = position.getX(k),
      y = position.getY(k),
      z = position.getZ(k)
    if (y > 1.534 || y < 1.412) continue
    const w =
      T.MathUtils.smoothstep(y, 1.412, 1.486) * (1 - T.MathUtils.smoothstep(y, 1.514, 1.539)) * 0.876
    const h = 1000 * y
    const front = T.MathUtils.smoothstep(z, 0.0, 0.051)
    const muscle = Math.exp(
      -Math.pow(
        (Math.abs(Math.atan2(x, z - 0.005)) - 1.07 + 0.62 * T.MathUtils.smoothstep(1495 - h, 0, 72)) / 0.24,
        2,
      ),
    )
    local.set(x, 0.0042 + 0.0036 * muscle - 0.0019 * front, z - 0.005).normalize()
    const seam = T.MathUtils.smoothstep(h, 1465, 1492) * (1 - T.MathUtils.smoothstep(h, 1520, 1536))
    contact[k * 2] = Math.round(
      T.MathUtils.lerp(
        contact[k * 2],
        Math.min(87, contact[k * 2] * 0.493 + 5),
        seam * (0.65 + 0.34 * front),
      ),
    )
    vertexNormal.fromBufferAttribute(normal, k).lerp(local, w).normalize()
    normal.setXYZ(k, vertexNormal.x, vertexNormal.y, vertexNormal.z)
  }
  // Position and tint stay in full precision for animation and wardrobe
  // edits. Normalized integer normals are decoded by the vertex fetch.
  const packed = new Int16Array(normal.array.length)
  for (let i = 0; i < packed.length; i++) packed[i] = Math.round(normal.array[i] * 32767)
  mesh.geometry.setAttribute('normal', new T.BufferAttribute(packed, 3, true))
  mesh.material = mat
  if (a.equipment && entry?.length === 4 && entry[0] === m.n)
    return gripShade(mesh.geometry.attributes.occlusion, entry)
}

// Most actors have a single static occlusion buffer. Four carry equipment.
// Keep the two hands separate so the lens stays shaded during a greeting.
// Only update the sparse records when contact changes.
function gripShade(attribute, entry) {
  const rest = attribute.clone()
  const base = rest.array,
    out = attribute.array
  const layers = entry.slice(2).map((s) => new Uint8Array(bytes(s)))
  let previous = -1
  function update(wave, free) {
    const level = free ? -1 : Math.round(12 * (1 - T.MathUtils.smoothstep(wave, 0, 0.136)))
    if (level === previous) return
    previous = level
    for (const layer of layers) {
      for (let i = 0; i < layer.length; i += 3) {
        const j = (layer[i] | (layer[i + 1] << 8)) * 2
        out[j] = base[j]
      }
    }
    if (!free) {
      for (let side = 0; side < 2; side++) {
        const layer = layers[side],
          weight = (side ? 1 : level / 12) / 255
        for (let i = 0; i < layer.length; i += 3) {
          const j = (layer[i] | (layer[i + 1] << 8)) * 2
          out[j] += Math.round((255 - out[j]) * layer[i + 2] * weight)
        }
      }
    }
    attribute.needsUpdate = true
  }
  return { rest, update }
}
