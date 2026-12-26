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
  // boneMatX already includes the actor's world rotation. Undo the
  // attached skin's inverse bind before transforming the view direction.
  mat3 skull=mat3(bindMatrixInverse)*head;
  vec3 viewInSkull=normalize(toward*mat3(modelViewMatrix)*skull);
  vDress=vec3(localEye.xy-gaze.xy,textile.x*8.58905)*.001;
  vPlate=vec4(localEye.xy,localEye.z+top.y*min(1.,(height+.48)/12.4),localEye.w-bottom.y*min(1.,height/5.));
  vec3 keyDirection=mix(vec3(-.62,.656,.431),studioKey.xyz,studioKey.w);
  vEyeKey=normalize(keyDirection*mat3(modelMatrix)*skull).xy;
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
  float radius=mm.z;
  vec2 p=mm.xy;
  p.x+=studioKey.w*scalp*.245;
  vec2 ray=vSurface.xy;
  vec3 toEye=normalize(vec3(ray,sqrt(max(.001,1.-dot(ray,ray)))));
  // Fit a spherical tear film over a recessed iris. Intersect the ray
  // *after* refraction with the iris plane in millimetres. At the limbus
  // the cap falls back into the sclera instead of folding at grazing views.
  float rho=8.394;
  float crown=sqrt(max(2.49,rho*rho-dot(p,p)));
  vec3 capNormal=normalize(vec3(p,crown));
  vec3 transmitted=refract(-toEye,capNormal,.741);
  float distanceToIris=max(.47,3.49-rho+crown);
  vec2 offsetUV=distanceToIris*transmitted.xy/max(.443,-transmitted.z);
  float bounds=1.-smoothstep(.922,1.39,length(p)/radius);
  vec2 irisUV=(p+mix(-ray*.692,offsetUV,bounds))/(radius*.951);
  float r=length(irisUV);
  float feather=clamp(.47*spread/radius,.018,.49);
  float day=.65;
  #if NUM_HEMI_LIGHTS > 0
   day=clamp((hemisphereLights[0].skyColor.g-.38)*.866,0.,1.);
  #endif
  // A translucent limbal ring, a collarette with short radial crypts and a
  // warmer lower crescent seen through the bevel. Keep the pupil round.
  float pigment=vSurface.z;
  float azimuth=atan(irisUV.y,irisUV.x+.000001);
  float spokes=azimuth*76.+1.61*sin(azimuth*17.+2.*r)+.656*sin(azimuth*31.-r*5.);
  float tissue=sin(spokes)*sin(azimuth*39.+r)+.34*sin(spokes*2.+r*3.);
  float radiusAtEdge=r+.006*micro*tissue;
  float iris=1.-smoothstep(.966-feather,1.061+feather,radiusAtEdge);
  float pupil=.49+.05*pigment-.147*day;
  float shadeEye=0.;
  #ifdef EDIT_BAY_LIGHT
    // The crew share a material. Restrict the response to the near desk,
    // leaving portrait passes and the rest of the campus untouched.
    vec3 nearDesk=abs(probePosition-vec3(27.7545,1.14,-12.358));
    if(nearDesk.x<.49&&nearDesk.y<.44&&nearDesk.z<.43&&studioKey.w<.5){
      shadeEye=bayBlackout;
      pupil+=.163*bayPupil;
    }
  #endif
  float pupilMask=1.-smoothstep(pupil-.013-feather,pupil+.009+feather,r);
  float lace=exp(-pow(abs(r-pupil-.129-.031*sin(spokes*.5))*17.,2.));
  float border=smoothstep(.758,1.028,radiusAtEdge);
  vec3 irisColour=mix(vec3(.035,.017,.012),vec3(.082,.038,.023),pigment);
  irisColour*=max(.25,1.+micro*(.43*tissue+.211*lace)-.61*irisUV.y);
  irisColour+=vec3(.037,.014,.003)*lace*micro;
  irisColour=mix(irisColour,vec3(.0125,.0092,.011),border*.978);
  irisColour=mix(irisColour,vec3(.0031,.0025,.0037),pupilMask);
  vec2 socket=vPlate.xy;
  float upper=1.-smoothstep(-.487,5.16,vPlate.z);
  float lower=1.-smoothstep(-.371,1.59,vPlate.w);
  float edge=smoothstep(5.42,13.44,abs(socket.x));
  float canal=smoothstep(8.63,12.4,-socket.x*scalp);
  float tissueDepth=max(upper*.54,lower*.41)+edge*.51;
  vec3 sclera=diffuseColor.rgb*vec3(.837,.858,.894);
  float caruncle=smoothstep(.42,.99,canal+lower*canal*.33);
  sclera=mix(sclera,vec3(.497,.212,.175),min(.944,tissueDepth*.327+caruncle*.828));
  // Tiny branching vessels at the corners and a soft blue scleral edge.
  float path=socket.y*.67+.245*sin(socket.x*1.47)+.136*sin(socket.x*3.1+socket.y);
  float veins=sin(path*6.22+socket.x*socket.y*.16);
  sclera*=1.-vec3(.018,.15,.128)*smoothstep(.824,.99,veins)*edge*micro;
  sclera=mix(sclera,vec3(.167,.156,.193),.489*(1.-smoothstep(.96,1.234,r)));
  float attenuation=1.-min(.86,.591*upper+.196*lower+.289*edge);
  diffuseColor.rgb=mix(sclera,irisColour,iris)*attenuation;
  retina=iris*detail;
  ocularSheen=detail*attenuation;
  // The overhead diffuser and the darker window mullions are reflected
  // in the moving corneal normal. The window direction is fixed in world space.
  vec3 bounce=reflect(-toEye,capNormal);
  float delta=clamp(spread/rho,.009,.362);
  vec2 room=vec2(-.387,.462)+vEyeKey*vec2(.179,.188);
  vec2 windowUV=bounce.xy-mix(room,vEyeKey*.87,studioKey.w);
  vec2 panels=abs(windowUV+vec2(.077*windowUV.y,0.));
  float borderDistance=max(panels.x*.72,panels.y);
  float windowShape=(1.-smoothstep(.109-.42*delta,.133+1.23*delta,borderDistance));
  float louvre=.347+.61*smoothstep(.005,.037+delta,abs(panels.x-.029));
  float glow=windowShape*mix(louvre,.81,1.-micro)+.24*exp(-37.*dot(windowUV,windowUV));
  float strip=length((bounce.xy-vec2(.321,-.336))*vec2(.617,1.5));
  float sparkle=1.-smoothstep(.047-delta*.32,.066+delta*.67,strip);
  float sky=smoothstep(.05,.74,bounce.y)*(1.-smoothstep(.57,1.045,length(bounce.xy)));
  float coverage=smoothstep(-.1,.68,bounce.z)*(1.-smoothstep(.89,1.21,r));
  vec3 skyColor=mix(vec3(.44,.602,.93),vec3(.836,.947,1.),day);
  // The overhead strip disappears immediately. Keep a cooler, smaller
  // catchlight at screen height, even during the iris response.
  vec3 lit=skyColor*(glow+.133*sky)+vec3(.384,.281,.167)*sparkle;
  vec3 dark=skyColor*(.104*glow+.052*sky)+vec3(.24,.37,.55)*sparkle;
  cornealLight=coverage*ocularSheen*mix(lit,dark,shadeEye);
  float tear=(1.-smoothstep(.08,.463+.213*spread,abs(vPlate.w-.11)));
  float sparkleLine=.423+.565*sin(socket.x*.78+3.7*lower);
  cornealLight+=tear*detail*skyColor*(.074+.182*sparkleLine)*(.7+.297*edge)*(1.-.45*shadeEye);
}
`
