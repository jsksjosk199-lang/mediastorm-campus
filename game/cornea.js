import { clamp, TAU } from './kit.js'

// The globe, lid boundary and muscle rig share millimetres. The transparent
// layer and the iris below it are evaluated analytically in the eye shader.
// The pupil and highlight can therefore move independently at oblique angles.
export function eyes(m, a, H) {
  const front = a.f ? 15.89 : 17.65
  const inner = 1.75
  const n = 32,
    rings = 14
  m.bone('iris', 'head', 0, 1641, 77)
  m.use('head', 'iris')
  m.irisLo = m.n
  m.cornea = []
  for (const side of [-1, 1]) {
    const cx = side * (a.f ? 32.1 : 33.25),
      first = m.n
    const add = (x, y, z) => {
      const v = m.n
      m.vert(...H(cx + x, -0.67 + y, z), 0xd0c4ba)
      m.skin[4 * v + 2] = m.b.lid.userData.index
      m.skin[4 * v + 3] = m.b.squint.userData.index
    }
    add(0, 0, front + 0.436)
    for (let ring = 1; ring <= rings; ring++) {
      const arc = (1.194 * ring) / rings
      for (let j = 0; j < n; j++) {
        const t = (TAU * j) / n
        const x = 18.03 * Math.sin(arc) * Math.cos(t)
        const y = 14.674 * Math.sin(arc) * Math.sin(t)
        const bulge = 0.436 * clamp(1 - (x * x + y * y) / 43, 0, 1) ** 2
        const z = inner + (front - inner) * Math.cos(arc) + bulge
        const i = m.n,
          k = first + 1 + (ring - 1) * n + ((j + 1) % n)
        add(x, y, z)
        if (ring === 1) m.i.push(first, i, k)
        else m.i.push(i - n, i, k, i - n, k, k - n)
      }
    }
    m.cornea.push({ side, first, last: m.n })
    m.surfaces.push([first, m.n, 3])
  }
  m.irisHi = m.n
}

const pack = (mm) => Math.round(65535 * clamp(mm / 48 + 0.5, 0, 1))
// This attribute otherwise holds face atlas coordinates. Project the upper
// and lower edge curves sampled by eyelidEdges onto each globe in bind pose.
export function eyeData(m, geometry, a, surface) {
  const data = geometry.attributes.follicle.array
  for (const { first, last, side, upper, lower } of m.cornea) {
    const cx = 1e3 * m.v[3 * first] + 0.11 * side
    const h = upper(Math.abs(cx)),
      l = lower(Math.abs(cx))
    const cy = (h + l) * 0.5 + 0.073 * (h - l)
    const diameter = Math.round(a.features.iris * 7630)
    const tint = Math.round((0.2 + 0.738 * Math.abs(Math.sin(a.features.seed * 0.0031))) * 65535)
    for (let i = first; i < last; i++) {
      const j = 4 * i
      const x = m.v[3 * i] * 1000,
        y = m.v[3 * i + 1] * 1000 - 1642
      data[j] = pack(x - cx)
      data[j + 1] = pack(y - cy)
      data[j + 2] = pack(upper(Math.abs(x)) - y)
      data[j + 3] = pack(y - lower(Math.abs(x)))
      surface[j] = diameter
      surface[j + 1] = tint
      surface[j + 2] = side > 0 ? 65535 : 0
    }
  }
}

// Re-use the 4 matrices Three has already fetched for skinning. Only the
// skull contributes to globe position. The other matrices steer the iris
// and follow the two lid edges, including asymmetric brow/cheek motion.
export const eyeVertex = `
#ifdef USE_SKINNING
if(abs(textile.w-.375)<.015){
  mat3 head=mat3(boneMatX);
  // The head frame includes the real body scale and the portrait atlas's
  // pixels per metre. Undo the scale of both the vector and its basis.
  vec3 toMM=1000./max(vec3(.0001),vec3(dot(head[0],head[0]),dot(head[1],head[1]),dot(head[2],head[2])));
  vec3 gaze=(boneMatY[3].xyz-boneMatX[3].xyz)*head*toMM;
  vec3 top=(boneMatZ[3].xyz-boneMatX[3].xyz)*head*toMM;
  vec3 bottom=(boneMatW[3].xyz-boneMatX[3].xyz)*head*toMM;
  vec4 localEye=follicle*48.-24.;
  float height=max(.01,localEye.z+localEye.w);
  vec3 toward=isOrthographic?vec3(0.,0.,1.):-(modelViewMatrix*vec4(transformed,1.)).xyz;
  vec3 viewInSkull=normalize(toward*mat3(modelViewMatrix)*head);
  vDress=vec3(localEye.xy-gaze.xy,textile.x*8.58905)*.001;
  vPlate=vec4(localEye.xy,localEye.z+top.y*min(1.,(height+.48)/12.4),localEye.w-bottom.y*min(1.,height/5.));
  vSurface.xy=viewInSkull.xy;
  vSurface.z=textile.y;
  scalp=textile.z*2.-1.;
}
#endif
`

export const eyeColor = `
float ocularSheen=0.;
vec3 cornealLight=vec3(0.);
if(part==3.){
  // The pupil is slightly recessed. Refracted rays displace its apparent
  // position across a curved cornea. Use a finite pupil even in bright sun.
  float radius=mm.z;
  vec2 p=mm.xy;
  vec2 ray=vSurface.xy;
  vec2 irisUV=(p-.97*ray)/radius;
  float r=length(irisUV);
  float feather=clamp(.47*spread/radius,.017,.49);
  float iris=1.-smoothstep(.98-feather,1.02+feather,r);
  float pupil=.397+.075*vSurface.z;
  float pupilMask=1.-smoothstep(pupil-feather,pupil+feather,r);
  float azimuth=atan(irisUV.y,irisUV.x+.000001);
  float spoke=azimuth*39.+.6*sin(azimuth*13.)+sin(azimuth*9.+r*7.);
  float threads=sin(spoke)*sin(spoke*.64)+.4*sin(spoke*2.+r*3.);
  float ring=smoothstep(.487,.562,r)*(1.-smoothstep(.62,.718,r));
  float crypt=(.206*threads+.25*ring)*micro;
  float border=smoothstep(.747,1.,r);
  vec3 irisColour=mix(vec3(.023,.011,.012),vec3(.065,.030,.017),vSurface.z);
  irisColour*=max(.22,1.+crypt-.36*irisUV.y-.43*border);
  irisColour=mix(irisColour,vec3(.0034,.0029,.0043),pupilMask);
  vec2 socket=vPlate.xy;
  float upper=1.-smoothstep(-1.1,4.47,vPlate.z);
  float lower=1.-smoothstep(-.41,1.47,vPlate.w);
  float edge=smoothstep(7.3,14.,abs(socket.x));
  float canal=smoothstep(9.84,13.331,-socket.x*scalp);
  float red=max(upper*.55,lower*.63)+edge*.63;
  vec3 sclera=diffuseColor.rgb*vec3(.80,.865,.95);
  sclera=mix(sclera,vec3(.417,.213,.162),min(1.,red*.39+canal*.85));
  float perfusion=sin(atan(socket.y+1.,abs(socket.x)-12.)*6.+.54*sin(socket.x*2.4)+socket.y);
  sclera*=1.-vec3(.017,.077,.083)*smoothstep(.92,1.,perfusion)*edge*micro;
  float attenuation=1.-min(.9,.616*upper+.303*lower+.315*edge);
  diffuseColor.rgb=mix(sclera,irisColour,iris)*attenuation;
  retina=iris*detail;
  ocularSheen=detail*attenuation;
  // Two differently sized reflections of the sky and a warm edge light,
  // positioned on the outer cornea, not painted onto the iris.
  vec2 reflected=p/radius-ray*.76;
  vec2 offset=reflected-vec2(-.324,.353);
  float highlight=length(offset*vec2(.81,1.25));
  float delta=clamp(spread/radius,.012,.43);
  vec2 spot=reflected-vec2(.342,-.37);
  float glow=(1.-smoothstep(.045-delta*.32,.107+delta*.71,highlight));
  float glint=1.-smoothstep(.023-delta*.21,.06+delta*.57,length(spot));
  float sky=smoothstep(.20,.53,reflected.y)*(1.-smoothstep(.55,.94,length(reflected)));
  cornealLight=(vec3(.673,.774,.82)*(glow+.126*sky)+vec3(.47,.349,.226)*glint)*ocularSheen;
}
`
