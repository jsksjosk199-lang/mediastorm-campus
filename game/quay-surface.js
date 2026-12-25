import { T } from './kit.js'
import { litVertex, surface, sundown } from './stagecraft.js'
import { airShader } from './atmosphere.js'
import { spillLight } from './quay-maps.js'
import { bounceShader } from './bounce.js'
const vertex =
  'attribute vec2 quayUV; varying vec2 vChart;\n' + litVertex.replace('vUv=uv;', 'vUv=uv;vChart=quayUV;')
const context =
  surface +
  airShader +
  sundown +
  spillLight +
  `
varying vec2 vChart;
uniform highp sampler2DArray masonry;
uniform sampler2D nameplates;
uniform vec2 nameGrid;
uniform sampler2D quayMap;
uniform sampler2D quayAO;
uniform float quayReady;
uniform sampler2D tarMap;
uniform sampler2D waves;

mat3 bumpFrame(vec3 n,vec2 st) {
 vec3 x=dFdx(vWorld),y=dFdy(vWorld);
 vec2 gx=dFdx(st),gy=dFdy(st);
 vec3 dx=cross(y,n);
 vec3 dy=cross(n,x);
 vec3 a=dx*gx.x+dy*gy.x;
 vec3 b=dx*gx.y+dy*gy.y;
 float k=inversesqrt(max(.00000000001,max(dot(a,a),dot(b,b))));
 return mat3(a*k,b*k,n);
}
float cover(vec3 p) {
 // The continuous shop canopies keep a dry strip along the window line.
 float aisle=abs(p.x-153.42);
 return mix(1.,.23,smoothstep(4.228,6.24,aisle)*step(104.,p.z)*(1.-step(174.,p.z)));
}
vec3 windowGlass(vec3 base,vec3 N,vec3 v,vec3 H,float fres,vec3 sun,vec3 sky){
 // Recessed commercial windows. A rear wall, ceiling and vertical returns
 // are intersected independently inside each bay.
 vec2 at=vec2(dot(v,vec3(N.z,0.,-N.x)),v.y)/max(.061,abs(dot(v,N)));
 vec2 frameSize=vec2(1.683,1.812);
 vec2 st=vUv/frameSize+vPart.z*vec2(15.82,2.01);
 vec2 t=fract(st);
 vec2 signV=step(vec2(.0),at);
 vec2 depth=abs(signV-t)*frameSize/max(abs(at),vec2(.0001));
 float last=min(3.18,min(depth.x,depth.y));
 vec3 pos=vec3(t+last*at/frameSize,last);
 vec2 cell=floor(st);
 float which=hash21(cell+vPart.z);
 float wall=step(depth.x,depth.y);
 float ceilOrFloor=step(.998,pos.y);
 float bright=(.16+vPart.w+step(.59,which)*.73)*(.25+lampPower*.85);
 vec3 glow=mix(vec3(1.,.478,.185),vec3(.56,.855,1.),step(.784,which));
 float tube=(1.-smoothstep(.031,.113,abs(pos.x-.46)))*(1.-smoothstep(.43,.578,abs(pos.z-1.827)))*ceilOrFloor;
 vec3 room=glow*bright*(.042+.164*pos.y+.147*wall+.197*ceilOrFloor+1.687*tube);
 float curtain=sin(78.4*st.x)*.16;
 room*=1.-vPart.y*(.72+curtain);
 float h=dot(H,weatherSun);
 vec3 tint=base+.61*sky*(.27+smoothstep(-.17,.54,H.y));
 tint+=sun*pow(max(0.,h),262.)*1.241;
 return mix(room,tint,.167+.66*fres+.231*vPart.y);
}
`
const material = `
void main(){
 vec3 look=vWorld-cameraPosition;
 float d=max(.001,length(look));
 vec3 v=look/d;
 vec3 gn=normalize(vNorm);
 if(dot(gn,v)>0.)gn=-gn;
 vec3 n=gn;
 float type=vPart.x;
 vec3 paint=vInk;
 float metal=.037;
 float roughness=.618;
 float wetness=0.;
 float depth=.5;

 vec3 emissive=vec3(0.);
 vec2 st=vUv;
 vec3 sun=sunLight();
 vec3 sky=skylight();
 vec2 grainUV=abs(n.y)>.59?vWorld.xz:vec2(n.x*.012+n.z*vWorld.x-n.x*vWorld.z,vWorld.y);
 vec3 dust=texture2D(tarMap,grainUV*.082,.941).rgb;
 float remote=smoothstep(41.,157.,d);
 vec3 noise=texture2D(waves,vWorld.xz*.0173).rgb;
 if(type<.5){
    metal=vPart.z;
    roughness=vPart.y;
    paint*=.827+.34*dust.g;
 }else if(type<4.5){
    float layer=type-1.;
    vec2 tex=vUv/vPart.z;
    vec2 tx=dFdx(tex),ty=dFdy(tex);
    mat3 tbn=bumpFrame(gn,tex);
    vec4 normalMap=texture(masonry,vec3(tex,layer+4.));
    float relief=normalMap.b-(type<1.5?.813:type<2.5?.642:.491);
    vec2 off=vec2(dot(v,tbn[0]),dot(v,tbn[1]))*relief*(1.-remote)*.0086;
    tex-=off;
    vec4 col=textureGrad(masonry,vec3(tex,layer),tx,ty);
    depth=normalMap.b;
    roughness=clamp(col.a,.137,.94);
    vec2 bump=normalMap.xy*2.-1.;
    float exposed=step(.5,gn.y)*cover(vWorld);
    float saturation=storm*(.36+.64*exposed);
    if(type<1.5){
       paint*=pow(max(vec3(.021),col.rgb),vec3(2.17))*vec3(.997,.957,.936);
       paint*=.746+.453*dust.b;
       paint*=1.-(.198+.263*dust.g)*exp(-.76*vWorld.y);
       paint=mix(paint,vec3(.069,.075,.071),.42*(1.-smoothstep(.082,.253,vWorld.y)));
       wetness=.241*saturation;
       bump*=.659;
    }else if(type<2.5){
       vec3 stone=col.rgb;
       paint*=pow(max(vec3(.03),mix(stone,stone.ggg,.418)),vec3(1.946))*1.932;
       paint*=.631+.717*dust.g;
       bump*=.643;
       wetness=exposed*storm;
    }else if(type<3.5){
       paint*=pow(max(col.rgb,vec3(.024)),vec3(1.91))*1.793;
       metal=clamp(normalMap.a*.39+.186,.0,.891);
       wetness=.451*saturation;
       bump*=.48;
    }else{
       paint*=pow(max(col.rgb,vec3(.027)),vec3(1.76))*2.85;
       paint*=.787+.386*dust.y;
       bump*=.55;
       wetness=saturation*.712;
    }
    n=normalize(tbn*vec3(bump,sqrt(max(.016,1.-dot(bump,bump)))));
 }else if(type<5.5) {
    emissive=paint*(vPart.z+vPart.y*(.061+lampPower*.939))*(1.+.118*remote);
    paint*=.107;
 }else if(type<6.5) {
    vec2 tile=vec2(mod(vPart.y,nameGrid.x),floor(vPart.y/nameGrid.x));
    vec2 uv=(tile+clamp(vUv,vec2(.007,.019),vec2(.993,.981)))/nameGrid;
    vec3 raw=texture2D(nameplates,uv).rgb;
    paint*=raw*raw;
    float strong=vPart.z;
    emissive=paint*strong*(.147+.921*lampPower);
    roughness=.448;
 }else if(type<7.5) {
    metal=.724;roughness=.084;
 }else if(type<8.5||type>9.5&&type<10.5) {
    // Folded sheets and the much broader pans on the old sawtooth roofs.
    vec2 st=vUv/vPart.z;
    float w=fwidth(st.x);
    float x=fract(st.x)-.5;
    float relief=smoothstep(.254,.384,abs(x))*(1.-smoothstep(.22,1.16,w));
    float side=sign(x)*smoothstep(.211,.311,abs(x))*(1.-smoothstep(.36,.455,abs(x)));
    n=normalize(n+bumpFrame(gn,st)[0]*side*(1.-smoothstep(.218,.711,w))*.718);
    paint*=(1.-.24*relief)*(.842+.283*dust.r);
    metal=.419;
    roughness=.461;
    wetness=storm*.517;
 }else if(type<9.5){
    float run=st.y/vPart.z;
    float board=floor(run);
    float grain=sin(12.3*run+noise2d(st*.91)*3.4+.316*sin(st.x*4.33));
    float edge=stripe(fract(run)-.5,.474,fwidth(run));
    paint*=.751+.189*hash21(vec2(board,1.937))+.147*grain+.142*edge;
    paint*=.83+.27*dust.g;
    roughness=.395;
    wetness=.639*storm*cover(vWorld);
 }else{
    paint*=.59+.51*dust.g;
    wetness=.81*storm;
 }
 float shade=keyVisibility(vWorld,gn);
 vec3 key=sun*shade*max(0.,dot(n,weatherSun));
 float skylit=.536+.358*gn.y;
 vec3 local;
 if(quayReady>.5&&vChart.x>.0){
     vec3 enc=texture2D(quayMap,vChart).rgb;
     local=(exp2(enc*5.67243)-1.)/8.;
     skylit=texture2D(quayAO,vChart).r;
 }else{
     local=spill(vWorld+gn*.197);
     skylit*=.851+.139*dust.y;
 }
 float lamp=.132+.868*lampPower;
 float macro=1.-.487*exp(-max(.0,vWorld.y-.141)*3.731)*(1.-abs(gn.y));
 paint*=macro*(1.-.415*wetness);
 vec3 incident=(sky*skylit*1.074+local*lamp);
 vec3 c=paint*(key+incident)*(1.-.59*metal)+emissive;
 vec3 r=reflect(v,n);
 float fres=pow(clamp(1.+dot(v,n),0.,1.),4.);
 float l=pow(max(0.,dot(r,weatherSun)),mix(112.,15.,roughness));
 float spec=.032+.47*metal+fres*.388;
 c+=sun*l*shade*spec*(1.-roughness)*1.411;
 c+=(sky*skylit+local*.713*lamp)*spec*(1.-roughness)*(.552+.324*r.y);
 if(type>6.5&&type<7.5)c=windowGlass(paint,n,v,r,fres,sun,sky);
`
const pool =
  bounceShader +
  `
vec3 wet(vec3 under,vec3 v,vec3 n,float t,float height,float d){
   float exposed=cover(vWorld);
   vec2 p=vWorld.xz;
   vec3 macro=texture2D(waves,p*.039,1.134).rgb-.5;
   vec2 eddy=texture2D(waves,p*.249+vec2(weatherTime*.055,-.018*weatherTime)).rg-.5;
   float ground=.38*macro.x+.86*macro.z+.31*(height-.63)+.39*(1.-exposed);
   float water=1.-smoothstep(-.031,.103,ground);
   float far=smoothstep(9.,52.,d);
   vec2 uv=bounceCoord(vWorld);
   vec2 rough=mix(n.xz*.043,vec2(0.),water);
   vec2 noise=rough+.0137*macro.xy+.0081*eddy*storm+.00213*eddy;
   float q=.72+.28*far;
   vec2 loc=uv+noise*q;
   vec2 band=vec2(.53,1.916)*bounceGrid*(1.+(1.-water)*2.27);
   vec3 refl=texture2D(bounceMap,loc).rgb*.404;
   refl+=.177*(texture2D(bounceMap,loc+band).rgb+texture2D(bounceMap,loc-band).rgb);
   refl+=.121*(texture2D(bounceMap,loc+band*2.71).rgb+texture2D(bounceMap,loc-band*2.71).rgb);
   float use=bounceWeight(loc)*(1.-smoothstep(35.,82.,d));
   float gloss=pow(1.-clamp(abs(v.y),.0,1.),4.362);
   float fres=(.055+.862*gloss)*(.241+.761*water);
   float film=(.036+.133*lampPower+.847*storm)*mix(.41,.998,exposed);
   vec3 reflected=mix(skylight()*.536,refl,use);
   return under*(1.-film*.367*water)+min(reflected,vec3(8.132))*(fres*film+.072*t);
}
`
const end = `
 gl_FragColor=vec4(airTo(max(vec3(0.),c),vWorld-cameraPosition),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
const windowMat = `
void main(){
 vec3 n=normalize(vNorm);
 vec3 v=normalize(vWorld-cameraPosition);
 float fr=pow(1.-clamp(abs(dot(n,v)),0.,1.),4.);
 vec3 r=reflect(v,n);
 vec3 env=skylight()*(.31+smoothstep(-.173,.463,r.y));
 float sun=pow(max(.0,dot(weatherSun,r)),147.);
 vec3 c=env+sun*sunLight()*3.71+vInk*.34+spill(vWorld)*lampPower*.427;
 float alpha=clamp(vPart.y+fr*.35+sun*.24,.027,.794);
`
export function quaySurface(uniforms, kind) {
  const path = kind === 'path',
    glass = kind === 'glass'
  const fill = path ? 'c=wet(c,v,n,wetness,depth,d);' : ''
  const finish = 'float alpha=1.;'
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: context + (path ? pool : '') + (glass ? windowMat : material + fill + finish) + end,
    side: T.DoubleSide,
    transparent: glass,
    depthWrite: !glass,
  })
  mat.forceSinglePass = true
  mat.name = '潮生里 · ' + kind
  return mat
}
