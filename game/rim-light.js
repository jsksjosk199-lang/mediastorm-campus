import { T } from './kit.js'
import { ink, litVertex, surface, finish, sundown } from './stagecraft.js'
import { airShader } from './atmosphere.js'
import { WHEEL } from './landing-wheel.js'

export const powder = (hex, gloss = 0.36, indirect = 0.92, wall = 0) => ink(hex, 0, gloss, indirect, wall)
export const stripLED = (hex, power, blend = 0, serial = 0) => ink(hex, 1, power, blend, serial)
export const capsule = (hex, rough = 0) => ink(hex, 2, rough)
export const pupil = ink(0x344146, 3)

const pivot = `
const vec3 axis=vec3(${WHEEL.x},${WHEEL.y},${WHEEL.z});
`
// The segmented bulbs have a finite width in metres. Increase it slightly
// at long range so the circumference never dissolves into crawling pixels.
const vertex = litVertex
  .replace(
    'vec4 p=modelMatrix*vec4(position,1.);',
    `
  vec4 a=vec4(position,1.);
  mat3 basis=mat3(1.);
  #ifdef USE_INSTANCING
    a=instanceMatrix*a;
    basis=mat3(instanceMatrix);
  #endif
  vec4 p=modelMatrix*a;
`,
  )
  .replace('mat3(modelMatrix)*normal', 'mat3(modelMatrix)*basis*normal')

const solid =
  surface +
  airShader +
  sundown +
  pivot +
  `
uniform float rimTime;
void main(){
 vec3 n=normalize(vNorm);
 vec3 eye=vWorld-cameraPosition;
 float dist=length(eye);
 vec3 v=eye/max(dist,.001);
 if(dot(v,n)>0.)n=-n;
 vec3 r=reflect(v,n);
 vec3 p=vWorld-axis;
 float fr=max(0.,1.+dot(v,n));
 float k=lampPower;
 vec3 c;
 vec3 sun=sunLight();
 vec3 sky=skylight();
 float h=dot(r,weatherSun);
 if(vPart.x<.5){
    float light=max(0.,dot(weatherSun,n))*keyVisibility(vWorld,n);
    vec3 fromAbove=sky*(.643+.329*n.y);
    vec3 dye=vInk;
    float g=vPart.y;
    float height=max(0.,vWorld.y);
    float down=exp(-.114*height);
    vec3 rim=vec3(.956,.188,.041)*down*1.84+vec3(.36,.593,.972)*(.34+.26*max(.0,abs(n.z)));
    vec3 bounce=rim*k*(.64+.38*fr);
    if(vPart.w>0.)bounce=mix(bounce,k*(vec3(.804,.393,.176)*(.61-.46*n.y)+vec3(.124,.196,.285)),vPart.w);
    float edge=.027+fr*fr*.489;
    c=dye*((fromAbove+bounce)*vPart.z+light*sun);
    c+=(sky*(.44+.43*r.y)+k*rim*.27)*(edge*g);
    c+=sun*pow(max(.0,h),117.)*g*light*1.872;
    c*=1.-.37*exp2(-max(0.,height-.1)*2.8);
 }else if(vPart.x<1.5){
    // Alternating sheets of light travel around the rim. There is no
    // texture scrolling on the spokes: these are individually timed LEDs.
    float radius=length(p.xy);
    float a=atan(p.y,p.x);
    float pulse=.5+.5*sin(a*3.-rimTime*1.25+radius*.176);
    float comet=pow(max(.0,cos(a*2.+rimTime*1.041-radius*.117)),18.);
    float breath=.5+.5*cos(rimTime*.556+radius*.181);
    vec3 base=vInk;
    float light=1.;
    if(vPart.z>.005){
      vec3 colour=mix(vec3(.037,.432,1.),vec3(1.,.068,.117),pulse);
      vec3 lightshow=mix(colour,vec3(1.,.491,.091),breath*.693+comet*.231);
      light=.37+pulse*.523+comet*.992;
      base=mix(base,lightshow,vPart.z);
    }
    float d=max(.0,dist-46.);
    float sizeGain=min(1.974,d*.00413);
    float perforation=abs(fract(vUv.y*5.714)-.5);
    float bulbs=1.-.49*smoothstep(.345,.46,perforation)*(1.-smoothstep(16.,48.,dist));
    c=base*(.156+bulbs*light*(.026+.76*k*k)*vPart.y*(1.+sizeGain));
 }else if(vPart.x<2.5){
    // Closed glazing on distant cabins: the lit return of the benches
    // is visible behind a dark green, sky-facing reflection.
    float line=1.-smoothstep(.047,.081,abs(r.y+.061));
    vec3 env=sky*(.042+.384*smoothstep(-.17,.249,r.y));
    float pane=smoothstep(.203,.628,vUv.y);
    c=mix(vInk*vec3(.158,.174,.223),env,fr*.42+.477);
    c+=vec3(1.,.47,.162)*(.049+.072*line+.132*pane)*k;
    c+=sun*pow(max(.0,h),287.)*.58;
 }else{
    // An optical iris set into the axle cap. Its blades are cut from
    // actual annular sectors, while the central glass is one surface.
    float z=length(p.xy);
    float ring=.5+.5*cos(44.*z);
    c=vec3(.027,.047,.081)*(.45+ring*.65);
    c+=vec3(.013,.154,.249)*(.34+.66*smoothstep(-.62,.74,p.y));
    float glint=length(p.xy-vec2(.44,.33));
    c+=vec3(.653,.821,.914)*exp(-14.*glint*glint);
 }
` +
  finish

const glazing =
  surface +
  airShader +
  `
void main(){
 vec3 n=normalize(vNorm);
 vec3 v=normalize(vWorld-cameraPosition);
 vec3 r=reflect(v,n);
 float fr=1.-clamp(abs(dot(v,n)),0.,1.);
 float fresnel=pow(fr,3.61);
 vec3 tint=mix(vec3(.144,.243,.283),vec3(.037,.082,.119),lampPower);
 float sun=pow(max(0.,dot(weatherSun,r)),182.);
 float edge=exp(-36.*max(0.,min(vUv.y,1.84-vUv.y)));
 vec3 c=tint+.35*airColor*smoothstep(.07,.44,r.y)+.56*sun*airLight;
 c+=vec3(.46,.191,.071)*lampPower*(edge+.18);
 float inside=smoothstep(2.193,5.13,distance(vWorld,cameraPosition));
 float alpha=clamp(.047+.224*inside+.262*edge+.367*fresnel+sun*.311,.063,.928);
 gl_FragColor=vec4(airTo(c,vWorld-cameraPosition),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
export function wheelMaterial(U, glass = false) {
  const m = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: vertex,
    fragmentShader: glass ? glazing : solid,
    side: T.DoubleSide,
    transparent: glass,
    depthWrite: !glass,
  })
  m.forceSinglePass = true
  m.name = glass ? '玻璃 · 观景舱' : '摩天轮 · 铝材与灯管'
  return m
}
