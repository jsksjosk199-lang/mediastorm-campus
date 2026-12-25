// Short forward trace used only on the inspection table. Lengths are relative
// to the clear radius. These are original illustrative front groups. No
// manufacturer's optical prescription, transmission or MTF is implied.
import { T } from './kit.js'

const entry = `
varying vec2 aperture;
varying vec3 incoming;
varying vec3 across;
varying vec3 vertical;
varying vec3 fore;
uniform float back;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  incoming=w.xyz-cameraPosition;
  aperture=uv*2.-1.;
  across=normalize(modelMatrix[0].xyz);
  vertical=normalize(modelMatrix[1].xyz);
  fore=normalize(modelMatrix[2].xyz);
  across*=1.-2.*back;
  fore*=1.-2.*back;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`
const objective = `
#include <common>
varying vec2 aperture;
varying vec3 incoming;
varying vec3 across;
varying vec3 vertical;
varying vec3 fore;
uniform float opening;
uniform float curvature;
uniform float back;
const float pi=3.14159265;

float traceSphere(vec3 p,vec3 v,float z,float radius,out vec3 hit,out vec3 n){
  vec3 c=vec3(0.,0.,z-radius);
  vec3 a=p-c;
  float b=dot(a,v);
  float disc=b*b-dot(a,a)+radius*radius;
  float t=-b+sign(radius*v.z)*sqrt(max(0.,disc));
  hit=p+v*max(0.,t);
  n=(hit-c)/radius;
  return step(0.,disc)*step(-.0001,t);
}
float band(float r,float x,float w) {
  return 1.-smoothstep(.16*w,w,abs(r-x));
}
float box(vec2 p,vec2 h,float e){
  vec2 q=abs(p)-h;
  return 1.-smoothstep(-e,e,max(q.x,q.y));
}
mat2 angle(float a){
  float s=sin(a),c=cos(a);
  return mat2(c,s,-s,c);
}
// Narrow edge lights, two overhead silks, and the light that reaches the
// stage through the tinted clerestory. Coordinates are world-space.
vec3 softbox(vec3 dir,float blur){
  vec3 v=mat3(across,vertical,fore)*dir;
  float e=blur;
  vec2 uv=v.xy/max(.23,v.z);
  vec2 panel=angle(.293)*(uv-vec2(-.36,.69));
  float top=box(panel,vec2(.42,.095),e);
  top*=.17+.83*smoothstep(.002,.014+e,abs(mod(panel.x+.09,.225)-.1125));
  float edge=box(angle(-.17)*(uv-vec2(.885,.056)),vec2(.05,.43),e);
  float high=box(angle(-.56)*(uv-vec2(.413,.58)),vec2(.15,.047),e);
  float left=box(angle(.437)*(uv-vec2(-1.,-.27)),vec2(.059,.267),e*1.8);
  float low=box(angle(.236)*(uv-vec2(.21,-1.11)),vec2(.42,.071),e*1.4);
  float lamp=1.-smoothstep(.04-e*.61,.04+e,length(uv-vec2(-.418,.196)));
  lamp+=.48*(1.-smoothstep(.023-e*.41,.023+e,length(uv-vec2(-.503,.196))));
  vec3 a=vec3(.019,.028,.036)*(.47+.5*v.y);
  a+=vec3(.29,.43,.61)*smoothstep(.85,.96,v.y);
  a+=vec3(.138,.08,.021)*smoothstep(.88,.99,-v.x);
  return a+step(.095,v.z)*(top*vec3(1.46,1.87,2.25)+
         edge*vec3(1.36,.931,.44)+high*vec3(.42,.706,.82)+
         left*vec3(.3,.83,1.14)+low*vec3(.29,.34,.57)+lamp*vec3(1.89,1.52,1.257));
}
vec3 glint(vec3 ray,vec3 normal,float coat,float spread){
  float c=abs(dot(ray,normal));
  float optical=coat*sqrt(max(.01,1.-(1.-c*c)*.517));
  vec3 interference=.5+.5*cos(optical*vec3(.01013,.01146,.01364)+pi*.397);
  vec3 reflected=.097+.52*interference*interference;
  return softbox(reflect(ray,normal),spread)*(reflected+.697*pow(1.-min(1.,c),4.));
}

vec3 shutter(vec2 uv,float stop,float aa){
  // Eleven overlapping leaves. Their tangencies and seams move together.
  const float count=11.,pitch=2.*pi/count;
  float x=length(uv);
  float theta=atan(uv.y,uv.x+.0000001)+stop*.52;
  float a=mod(theta+.5*pitch,pitch)-.5*pitch;
  float d=x*mix(cos(a),1.,.327);
  float leaf=smoothstep(stop-aa,stop+aa,d);
  float sweep=acos(clamp(stop/max(x,.01),.0,1.))*.72;
  float seam=mod(theta+sweep-.031,pitch);
  float frac=seam/pitch;
  float edge=seam*x;
  float streak=(pitch-seam)*x;
  float lid=(.48+.52*cos(theta+.67))*(.38+.62*frac);
  float satin=.84+.16*sin(398.*x+.821*theta)*(1.-smoothstep(.001,.008,aa));
  // Thin annular kicker rakes across the overlaps. A soft blocker to
   // camera right leaves a dark side, keeping the glints in the glass.
   float graze=.5+.5*cos(theta-.74+stop*.84);
   vec3 c=mix(vec3(.038,.061,.091),vec3(.196,.165,.119),graze*graze);
   c*=(.65+.765*lid)*(.568+.598*frac)*satin;
   c+=vec3(.053,.094,.158)*pow(1.-graze,6.)*pow(frac,3.);
  c*=.54+.46*smoothstep(.001,.032,edge);
  c+=vec3(.255,.269,.282)*(1.-smoothstep(.0,.0051+aa,streak))*(.26+.76*lid);
  c+=vec3(.263,.301,.363)*band(d,stop+.002,aa+.005);
  vec3 pupil=vec3(.00083,.00118,.00177)+vec3(.004,.006,.011)*pow(clamp(x/max(.04,stop),0.,1.),4.);
  vec3 col=mix(pupil,c,leaf);
  float socket=1.-smoothstep(.647,.673,x);
  col=mix(vec3(.004,.006,.008),col,socket);
  col+=vec3(.032,.043,.067)*band(x,.679,.018)*(.5+.41*cos(theta+.28));
  col+=vec3(.009,.012,.014)*band(x,.748,.016);
  return col;
}

float backThrough(inout vec3 p,inout vec3 v,float z,float r,float eta,float limit){
  vec3 q,n;
  float s=traceSphere(p,v,z,r,q,n);
  p=q;
  v=refract(v,-n,eta);
  return s*step(.8,dot(v,v))*(1.-smoothstep(limit-.023,limit,length(q.xy)));
}
void main(){
  vec3 d=normalize(incoming);
  vec3 ray=vec3(dot(d,across),dot(d,vertical),dot(d,fore));
  vec3 src=vec3(aperture,.029);
  float r=length(aperture);
  float pix=clamp(max(length(dFdx(aperture)),length(dFdy(aperture))),.00047,.049);
  float blur=.009+1.19*pix;
  float ra=curvature;
  float rb=5.48;
  float rc=2.24;
  float rd=-3.12;
  float a=0.,b=-.32,c=-.541,e=-.929;
  vec3 p1,n1,p2,n2,p3,n3,p4,n4;
  float m1=traceSphere(src,ray,a,ra,p1,n1);
  m1*=1.-smoothstep(1.012,1.038,length(p1.xy));
  vec3 t1=refract(ray,n1,1./1.571);
  float m2=m1*traceSphere(p1,t1,b,rb,p2,n2);
  m2*=1.-smoothstep(.949,.964,length(p2.xy));
  vec3 t2=refract(t1,n2,1.571);
  float m3=m2*traceSphere(p2,t2,c,rc,p3,n3)*step(.78,dot(t2,t2));
  m3*=1.-smoothstep(.84,.85,length(p3.xy));
  vec3 t3=refract(t2,n3,1./1.667);
  float m4=m3*traceSphere(p3,t3,e,rd,p4,n4);
  vec3 t4=refract(t3,n4,1.667);
  m4*=step(.78,dot(t4,t4))*(1.-smoothstep(.834,.85,length(p4.xy)));
  vec2 pupil=p4.xy+t4.xy*((1.102+p4.z)/max(.32,-t4.z));
  float blade=clamp(.616*opening,.065,.616);
  vec3 inside=shutter(pupil,blade,pix*.74);
  vec3 col=mix(vec3(.0019,.0021,.0028),inside,m4);
  // Internal rings are clipped by the group ahead of them.
  float centre=length(p3.xy);
  col+=m2*vec3(.021,.031,.036)*band(centre,.871,.014+pix)*(.4+.18*aperture.y);
  col+=m2*vec3(.021,.021,.037)*band(centre,.815,.014+pix);
  col+=m1*vec3(.06,.023,.031)*band(length(p2.xy),.908,.008+pix);
  vec3 exitPos,exitRay;
  // Fresnel and thin-film highlights traverse the actual moving front group.
  col+=m1*glint(ray,n1,1270.+back*362.,blur)*.613;
  exitPos=p2;
  exitRay=reflect(t1,n2);
  float amount=m2*backThrough(exitPos,exitRay,a,ra,1.571,1.031);
  col+=amount*softbox(exitRay,blur*2.28)*vec3(.046,.096,.178);
  exitPos=p3;
  exitRay=reflect(t2,n3);
  amount=m3*backThrough(exitPos,exitRay,b,rb,1./1.571,.971);
  amount*=backThrough(exitPos,exitRay,a,ra,1.571,1.03);
  col+=amount*softbox(exitRay,blur*1.81)*vec3(.137,.032,.146);
  exitPos=p4;
  exitRay=reflect(t3,n4);
  amount=m4*backThrough(exitPos,exitRay,c,rc,1.667,.845);
  amount*=backThrough(exitPos,exitRay,b,rb,1./1.571,.967);
  amount*=backThrough(exitPos,exitRay,a,ra,1.571,1.03);
  col+=amount*softbox(exitRay,blur*2.57)*vec3(.053,.18,.118);
  // Clear edge, blackened recess and the bevel on the retaining ring.
  col*=1.-.73*smoothstep(.911,.993,r);
  float key=.5+.5*dot(aperture,vec2(-.666,.74));
  col+=vec3(.149,.172,.21)*band(r,.987,pix+.007)*pow(key,5.);
  col+=vec3(.037,.066,.072)*band(r,.944,pix+.006)*(.3+.5*(1.-key));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
export function frontGroup(mm, rear = false) {
  return new T.ShaderMaterial({
    name: rear ? '后组' : '前组 · ' + mm,
    uniforms: {
      curvature: { value: rear ? 2.31 : mm < 20 ? 1.99 : mm < 32 ? 2.24 : mm < 64 ? 2.68 : 3.27 },
      back: { value: rear ? 1 : 0 },
      opening: { value: 0.5 },
    },
    vertexShader: entry,
    fragmentShader: objective,
  })
}
