import { ribbed } from './tailor.js'
import { T } from './kit.js'

// Each pass uses the same pose, BRDF and campus light probes. Extra terms are
// limited to surfaces with enough screen coverage to show the difference.
// Display scale is read from the footprint, so a telephoto still works too.
import { eyeVertex as optic, eyeColor } from './cornea.js'
const features = `
float detail = (1.-smoothstep(2.6,8.4,spread))*portraitDetail;
float skinBloom=0.;
float lips=0.;
float glaze=0.;
float hairFlow=0.;
vec3 strand=vec3(0.);
float fuzz=0.;
float retina=0.;
${eyeColor}
if (detail>.001) {
  vec2 loc=vec2(abs(mm.x),mm.y-1642.);
  float front=smoothstep(91.,116.,mm.z);
  if(part==1.){
    float cheek=smoothstep(1.,31.,loc.x)*(1.-smoothstep(53.,72.,loc.x));
    float nostril=(1.-smoothstep(8.,18.,loc.x))*(1.-smoothstep(4.,16.,abs(loc.y+44.)))*front;
    float ear=smoothstep(66.,89.,loc.x)*(1.-smoothstep(27.,65.,abs(loc.y+19.)))*(1.-front);
    float tips=1.-smoothstep(765.,870.,mm.y);
    skinBloom=(.027+.32*ear+.10*nostril+.105*tips)*detail;
    // Signed coordinate along the lip, before jaw, seal and smile skinning.
    // The outer mouth is lit like skin. Only the wet inner edge occludes.
    float female=step(.5,vSurface.x);
    float mouth=(vSurface.w*65535.-8192.)/78.;
    float xLip=loc.x*mix(.934,1.055,female);
    float lipRidge=exp(-.057*(xLip-7.)*(xLip-7.));
    float upperLip=smoothstep(-1.,.7,mouth);
    float depth=mix(8.43,6.93+.76*lipRidge,upperLip);
    float profile=depth*pow(max(0.,1.-.00193*xLip*xLip),.687);
    float rim=(abs(mouth)-profile);
    float corner=smoothstep(13.8,23.,xLip)*(1.-smoothstep(21.,27.,xLip))*(1.-smoothstep(.43,6.,abs(mouth)));
    lips=(1.-smoothstep(16.5,24.,xLip))*(1.-smoothstep(-1.07,1.19,rim))*front;
    float foldTrack=mm.x*.916+.089*mouth*sin(mm.x*.51)+.06*mm.x*mouth;
    float crevice=fract(foldTrack*.65+.185*sin(foldTrack*2.21));
    float lipLine=exp(-47.*(crevice-.5)*(crevice-.5))*micro;
    float strokes=lipLine*smoothstep(.61,4.,abs(mouth));
    float bowLight=(1.-smoothstep(.0,1.12,abs(rim+.16)))*lipRidge*upperLip;
    diffuseColor.rgb*=1.+detail*front*vec3(.151,.13,.105)*bowLight;
    diffuseColor.rgb*=1.+lips*detail*(vec3(.032,-.045,-.062)+.051*(.5-upperLip)-.065*strokes);
    float Tzone=(1.-smoothstep(4.,19.,loc.x))*(1.-smoothstep(31.,54.,abs(loc.y)))*front;
    float sheen=smoothstep(-15.,-8.,loc.y+15.)*(1.-smoothstep(49.,71.,loc.y))*front;
    float wetStrip=smoothstep(-8.,-4.,mouth)*(1.-smoothstep(-4.5,-.4,mouth));
    glaze=detail*(1.-.97*corner)*min(.247,lips*(.066+.132*wetStrip-.032*strokes)*(1.-scalp)+Tzone*.12+sheen*.04+cheek*front*.051);
    float box = smoothstep(14.,25.,loc.x)*(1.-smoothstep(41.,52.,loc.x))*front;
    float groove = exp(-.71*abs(loc.y-7.5+.016*(loc.x-34.)*(loc.x-34.)));
    diffuseColor.rgb*=1.-.098*box*groove*detail;
    diffuseColor.rgb*=vec3(1.)+vec3(.041,-.019,-.028)*nostril;
    float lidWeight = exp(-.33*abs(loc.y-8.1+.018*(loc.x-33.)*(loc.x-33.)));
    float trough = exp(-.39*abs(loc.y+10.3-.013*(loc.x-35.)*(loc.x-35.)));
    diffuseColor.rgb*=1.-box*(.071*lidWeight+.062*trough)*detail;
    // Lateral falloff below the jaw and two soft transverse neck folds.
    float neck = (1.-smoothstep(1485.,1522.,mm.y))*smoothstep(1406.,1431.,mm.y)*(1.-smoothstep(63.,92.,loc.x));
    float foldY=mm.y-.003*mm.x*mm.x-.79*sin(.062*mm.x);
    float folds=exp(-abs(foldY-1455.2)*.89)+.8*exp(-abs(foldY-1473.9)*.88);
    float lateral=abs(mm.x)+.343*(mm.y-1463.);
    float sternum=exp(-pow(abs(lateral-34.)*.113,2.));
    float jugular=exp(-pow(abs(lateral-20.)*.094,2.));
    float chin=smoothstep(1433.,1515.,mm.y)*smoothstep(-9.,44.,mm.z);
    diffuseColor.rgb*=1.-neck*(.061+.063*folds+.081*grain+.061*jugular-.043*sternum+.327*chin);
    diffuseColor.rgb*=1.-neck*vec3(.01,.043,.036)*(.57+.27*sin(mm.y*.194+mm.x*.017));
    float stubble = smoothstep(56.,109.,-loc.y)*(1.-female)*front*(1.-lips);
    diffuseColor.rgb*=1.-stubble*detail*(.035+grain*.29);
  } else if(part==6.){
    // Perpendicular to the strongest gradient in UV space, transported
    // through the deformed triangle. Orient ambiguous axes by growth.
    float longitude=atan(mm.x,mm.z-14.);
    float sweep=longitude+.094*sin(mm.y*.019+longitude*1.75);
    vec3 tx=dFdx(vViewPosition),ty=dFdy(vViewPosition);
    vec3 flow=ty*dFdx(sweep)-tx*dFdy(sweep);
    flow*=inversesqrt(max(1.e-23,dot(flow,flow)));
    float theta=atan(weft.y,weft.x+.00001)*.5;
    vec2 across=vec2(-sin(theta),cos(theta));
    vec3 along=ty*dot(across,dFdx(vSurface.xy))-tx*dot(across,dFdy(vSurface.xy));
    along*=inversesqrt(max(1.e-23,dot(along,along)));
    along*=dot(along,flow)<0.?-1.:1.;
    flow=mix(flow,along,smoothstep(.047,.486,length(weft)));
    strand=flow*inversesqrt(max(1.e-14,dot(flow,flow)));
    hairFlow=detail*min(1.,dot(strand,strand));
  } else if(part==0.||part==7.) fuzz=detail;
}
`
// Contributions use Three's shadowed incident light. Thin areas show some warm
// backlight. Broader soft diffuse light and pore-scale specular stay separate.
const extra = `
if(detail>0. && directLight.visible){
  vec3 F = geometryNormal;
  vec3 L = directLight.direction;
  vec3 V = geometryViewDir;
  vec3 Hh = normalize(L+V);
  float nl = dot(F,L);
  float nv = max(.0,dot(F,V));
  vec3 e = max(vec3(0.),directLight.color);
  if(part==1.){
    float grazing=max(0.,(nl+.265)*.790514-max(0.,nl));
    float trans=pow(max(0.,dot(-normalize(L+F*.23),V)),3.);
    vec3 wrap=vec3(.198,.116,.058)*grazing*detail;
    reflectedLight.directDiffuse+=e*diffuseColor.rgb*(wrap+vec3(.91,.28,.105)*skinBloom*trans);
    float shine=pow(max(0.,dot(Hh,F)),61.)*min(1.,max(.0,nl)*5.);
    reflectedLight.directSpecular+=e*glaze*shine*.044;
  }else if(hairFlow>0.){
    float alignment=dot(strand,Hh);
    float at=alignment+.061*combShift;
    float primary=exp(-41.*(at-.091)*(at-.091));
    float second=exp(-19.*(at+.194)*(at+.194));
    float grazing=.64+.54*pow(1.-min(nv,1.),2.);
    float cuticle=(.14+.86*max(.0,nl))*(.43+.57*clamp(nl+.77,0.,1.));
    vec3 dye=sqrt(max(diffuseColor.rgb,vec3(.003)));
    vec3 shine=mix(vec3(.552),dye,.33);
    reflectedLight.directSpecular+=hairFlow*e*cuticle*grazing*(shine*(primary*.025)+dye*second*.042);
    reflectedLight.directDiffuse+=hairFlow*e*dye*max(0.,-nl)*pow(1.-clamp(nv,0.,1.),3.)*vec3(.059,.031,.018);
  }else if(fuzz>0.){
    float grazing=pow(1.-min(nv,1.),3.)*(.20+.80*max(nl,0.));
    reflectedLight.directSpecular+=e*fuzz*sqrt(max(diffuseColor.rgb,vec3(.003)))*.064*grazing;
  }else if(ocularSheen>0.){
    float glint=pow(max(0.,dot(Hh,F)),177.);
    reflectedLight.directSpecular+=e*glint*ocularSheen*.068;
  }
}
`

const localNormal = `
${ribbed}
if(detail>.05 && (part==1. || part==7.)){
  vec3 grad=vec3(mottling(floor(mm*1.51)),mottling(floor(mm*1.51)+7.23),mottling(floor(mm*1.51)-12.8));
  float relief=part==1.?.058:.112;
  normal=normalize(normal + grad*micro*relief*detail);
}
`
const optical = `
  #ifdef USE_ENVMAP
  if(hairFlow>.0){
    vec3 eye=normalize(vViewPosition);
    vec3 projected=eye-strand*dot(eye,strand);
    vec3 lobed=normalize(normal*.618+projected*.44+strand*(.087+.094*combShift));
    vec3 glint=getIBLRadiance(eye,lobed,.414+.057*combShift);
    glint=glint/(1.+1.286*max(glint.r,max(glint.g,glint.b)));
    float grazing=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
    outgoingLight+=hairFlow*glint*(.038+.071*grazing)*(.931+.29*combShift);
  }
  #endif
  outgoingLight+=cornealLight;
  #include <opaque_fragment>
`
const direct =
  'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
const lights = T.ShaderChunk.lights_fragment_begin.replaceAll(direct, direct + '\n' + extra)
// The set lends its key to the corneal reflections for one render pass.
export const softboxDirection = { value: new T.Vector4(0, 0, 0, 0) }
const level = { value: 1 }
export function setPortraitDetail(value) {
  level.value = value
}
export function lightPortrait(s) {
  s.uniforms.portraitDetail = level
  s.uniforms.studioKey = softboxDirection
  s.vertexShader = 'uniform vec4 studioKey;\n' + s.vertexShader
  s.vertexShader = s.vertexShader.replace(
    '#include <skinning_vertex>',
    '#include <skinning_vertex>\n' + optic,
  )
  s.fragmentShader =
    'uniform float portraitDetail;uniform vec4 studioKey;\n' +
    s.fragmentShader
      .replace('#include <alphatest_fragment>', features + '\n#include <alphatest_fragment>')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + localNormal)
      .replace('#include <lights_fragment_begin>', lights)
      .replace('#include <opaque_fragment>', optical)
      .replace('roughnessFactor=.606+.093*grain', 'roughnessFactor=.607-glaze+.052*grain')
      .replace('roughnessFactor=.28;', 'roughnessFactor=.255-.083*retina;')
}
