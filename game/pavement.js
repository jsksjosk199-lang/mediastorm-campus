// Asphalt, paint, puddles and light pools share the same metered domain.
// vUv.x = distance along the road, vUv.y = signed offset from the centre.
// vInk is the (interpolated) forward tangent. There are no painted images
// of vehicles, lights or skyline in the asphalt map.
import { T } from './kit.js'
import { Faces, surface, litVertex, sundown } from './stagecraft.js'
import { skyShader } from './atmosphere.js'
import { reflector, bounceShader } from './bounce.js'
import { EDGE, offset, frame, walks } from './traceway.js'

export const lightsEvery = 23.5
export const laneCenters = [2.277, 6.576]
export const carLights = 6

const asphalt =
  surface +
  skyShader +
  sundown +
  bounceShader +
  `
 uniform sampler2D tarMap;
 uniform sampler2D waves;
 uniform float lengthRoad;
 uniform float postStep;
 uniform float rainTime;
 uniform vec4 cars[${carLights}];
 uniform vec4 beams[${carLights}];

 float roadDelta(float from,float to) {
   return mod(from-to+lengthRoad*.5,lengthRoad)-lengthRoad*.5;
 }
 float nextPost(float s) {
   return mod(s+.5*postStep,postStep)-.5*postStep;
 }
 // Signed longitudinal offset to the nearest zebra crossing, including
 // the seam of the camera-car circuit under the front gate.
 vec2 nearestWalk(float s){
    float a=roadDelta(s,${walks[0].centre.toFixed(3)});
    float b=roadDelta(s,${walks[1].centre.toFixed(3)});
    return abs(a)<abs(b)?vec2(a,${walks[0].half.toFixed(3)}):vec2(b,${walks[1].half.toFixed(3)});
 }
 float whitePaint(vec2 q,vec2 pixel) {
   float x=q.x,y=abs(q.y),dy=pixel.y;
   float dashed=stripe(y-4.413,.079,dy);
   float breaks=stripe(mod(x+3.94,7.88)-3.94,1.682,pixel.x);
   float edge=stripe(y-8.728,.088,dy);
   vec2 walk=nearestWalk(x);float d=walk.x;
   float crossing=stripe(d,walk.y,pixel.x)*stripe(mod(q.y+.466,.933)-.466,.268,dy);
   float stop=stripe(d+3.543*sign(q.y),.161,pixel.x)*stripe(y-4.526,4.036,dy);
   float approach=step(6.87,abs(d));
   float a=approach*max(edge,dashed*breaks);
   if(abs(d)<6.)a=max(crossing,stop);
   if(pixel.x<.89) {
      float ax=(mod(x+21.999,43.998)-21.999)*sign(q.y);
      float ay=abs(abs(y-4.41)-2.139);
      float shaft=stripe(ax+.46,1.726,pixel.x)*stripe(ay,.137,dy);
      float chevron=stripe(ax-1.112,.978,pixel.x)*stripe(ay-.427*(2.106-ax),.134,dy+pixel.x*.43);
      float head=stripe(ax-1.669,.412,pixel.x)*stripe(ay,.243-.183*(ax-1.641),dy);
      float dist=d;
      float show=step(15.,abs(dist))*step(y,8.86);
      a=max(a,max(shaft,max(head,chevron))*show*(1.-smoothstep(.26,.83,pixel.x)));
   }
   return min(1.,a);
 }
 float lanePaint(vec2 q,vec2 pixel) {
    vec2 walk=nearestWalk(q.x);
    float median=stripe(abs(q.y)-.166,.077,pixel.y)*smoothstep(walk.y+.1,walk.y+.18,abs(walk.x));
    vec2 p=vec2(roadDelta(q.x,16.018),q.y);
    if(abs(p.x)>8.4||abs(p.y)>4.55)return median;
    vec2 inner=vec2(7.802,4.142)-abs(p);
    float rim=max(stripe(inner.x,.099,pixel.x)*step(-.099,inner.y),
      stripe(inner.y,.099,pixel.y)*step(-.099,inner.x));
    float stepSize=3.901;
    vec2 stripes=mod(vec2(p.x+p.y,p.x-p.y)+stepSize*.5,stepSize)-stepSize*.5;
    float w=pixel.x+pixel.y;
    float lattice=max(stripe(stripes.x,.109,w),stripe(stripes.y,.109,w));
    float inside=smoothstep(-.054,.03,min(inner.x,inner.y));
    return mix(median,max(rim,lattice*inside),step(-.065,min(inner.x,inner.y))*(1.-smoothstep(.47,1.07,w)));
 }
 // Area approximation of the adjacent lamp and its image on a rough plane.
 // Both are evaluated from the same post positions as the structure mesh.
 vec3 canopyLight(vec2 delta,vec3 v,vec3 r,float gloss,float height,vec3 hue){
   vec3 toLight=vec3(delta.x,height,delta.y);
   float d2=dot(toLight,toLight);
   vec3 h=toLight*inversesqrt(d2);
   float cover=clamp(1.-.0016*d2,0.,1.);
   float lit=height*inversesqrt(d2);
   float reflectance=max(0.,dot(h,r));
   float lobe=pow(reflectance,41.)*.23+pow(reflectance,225.)*.67+pow(reflectance,1149.)*1.49;
   float lengthening=pow(max(0.,dot(normalize(delta+vec2(.0001)),normalize(r.xz+vec2(.0001)))),165.);
   float stripe=lengthening*exp(-abs(h.y-r.y)*6.5);
   return hue*((lit*cover)*(.019+.096*lit)*47./d2+(lobe*.49+stripe*.044)*gloss);
 }

 void main(){
   vec3 ray=vWorld-cameraPosition;
   float d=length(ray);
   vec3 v=ray/max(.001,d);
   vec3 norm=normalize(vNorm), f=normalize(vInk), right=normalize(cross(f,norm));
   vec2 q=vUv,px=max(vec2(.0001),fwidth(q));
   float lat=abs(q.y);
   float inside=vPart.x;
   float underpass=vPart.y;
   float outside=1.-inside;
   float curb=smoothstep(7.67,9.21,lat);
   float rain=.186+.53*lampPower+.248*storm;
   float wetness=clamp(rain*(1.-.71*inside),0.,1.);
   float nW=whitePaint(q,px),nY=lanePaint(q,px);

   vec2 st=vec2(q.x,q.y);
   vec3 tex=texture2D(tarMap,st/4.625,-.36).rgb;
   vec3 tex2=texture2D(tarMap,st.yx*vec2(.168,-.146)+.419).rgb;
   vec3 data=mix(tex,tex2,.216);
   float a=dot(data,vec3(.1365,.471,.3925));
   vec2 tangent=vec2(data.r-a,a-data.g)*vec2(1.054,1.536);
   vec3 noise=texture2D(waves,st*vec2(.018,.041)).rgb-.5;
   vec3 micro=texture2D(waves,st.yx*.146).rgb-.5;
   vec2 location=vec2(q.x*.079,q.y*.417);
   float basin=.584*noise2d(location)+.236*noise2d(location*2.721)+.118*noise.b+.145*micro.r;
   float tyreLane=abs(abs(lat-4.41)-2.14);
   float tyres=1.-smoothstep(.156,.543,abs(tyreLane-.79+noise.g*.078+micro.g*.023));
   float wash=smoothstep(.723,.793,basin+wetness*.388+curb*.137-tyres*.114);
   float standing=wash*wetness;
   float gloss=clamp(.053+.073*tyres+wetness*(.28+.159*a)+standing*.371,.01,.96);
   float closeUp=1.-smoothstep(12.,71.,d);
   float scuff=clamp(.925+(a-.47)*1.6+.239*micro.y,.32,1.);
   float marking=max(nW,nY)*scuff;
   float grit=clamp(2.82*a-.482+noise.b*.166+.087*micro.b,.166,1.96);
   float pore=clamp(1.-standing*.856,.12,1.);
   vec2 bumps=tangent*(.86+.32*closeUp)+.053*micro.xy+.016*noise.xy;
   bumps*=pore;
   vec2 drip=texture2D(waves,vWorld.xz*.225+vec2(.14*weatherTime,-.087*weatherTime)).rg-.5;
   bumps+=drip*storm*standing*.031;
   vec3 n=normalize(norm+f*bumps.x+right*bumps.y);
   vec3 r=reflect(v,n);
   float cosine=clamp(dot(-v,n),0.,1.);
   vec3 reflected=normalize(reflect(v,normalize(norm+f*bumps.x*.242+right*bumps.y*.242)));
   vec3 rRoad=vec3(dot(reflected,f),dot(reflected,norm),dot(reflected,right));
   vec3 vRoad=vec3(dot(v,f),dot(v,norm),dot(v,right));
   float ao=1.-.65*smoothstep(8.26,9.237,lat);
   float sunFacing=max(0.,dot(n,weatherSun));
   float shade=outside*(1.-.78*underpass);
   float key=keyVisibility(vWorld,norm);
   float sunlight=shade*(.79+.21*noise.r)*key;
   vec3 ambient=skylight()*mix(.417,.828,shade)*(.74+.26*key);
   vec3 direct=sunLight()*sunFacing*sunlight;
   vec3 light=ambient+direct;
   vec3 albedo=vec3(.103,.108,.119)*mix(1.,.37,wetness);
   albedo*=1.-.18*tyres;
   albedo*=grit;
   vec3 dye=mix(vec3(.679,.671,.601),vec3(1.,.479,.048),nY);
   dye*=.684+.387*grit;
   albedo=mix(albedo,dye,marking);
   vec3 c=albedo*light;
   float fresnel=.022+.81*pow(1.-cosine,4.69);
   float shine=(.22+.84*gloss)*mix(.17,.93,fresnel)*(1.-.21*marking);
   shine*=mix(.198,1.05,wetness);
   vec2 uv=bounceCoord(vWorld);
   vec2 dist=vec2(bumps.y,bumps.x)*vec2(.168,.386);
   dist.y+=micro.b*.0029;
   float rough=(1.-gloss);
   vec2 here=uv+dist*(.76+.714*rough);
   vec2 smear=vec2(.00032,.0021)*(.593+rough*5.08);
   vec3 mirror=texture2D(bounceMap,here).rgb*.48;
   mirror+=.26*texture2D(bounceMap,here+smear).rgb+.26*texture2D(bounceMap,here-smear).rgb;
   float available=bounceWeight(here)*(1.-smoothstep(33.,137.,d));
   vec3 fake=skyRadiance(vec3(reflected.x,abs(reflected.y),reflected.z),4.86);
   fake*=mix(.013,.33,shade);
   vec3 liquid=mix(fake,min(mirror,vec3(5.)),available);
   c=mix(c,liquid,shine*(.71+.22*gloss));
   float sun=max(.0,dot(reflected,weatherSun));
   c+=sunLight()*sunlight*wetness*(pow(sun,39.)*.059+pow(sun,285.)*.197+pow(sun,1582.)*.517);

   float ds=nextPost(q.x);
   float side=sign(q.y);
   float hue=smoothstep(51.,173.,abs(roadDelta(q.x,0.)));
   vec3 lamp=mix(vec3(1.,.694,.386),vec3(1.,.477,.234),hue);
   lamp=mix(lamp,vec3(.467,.81,1.),vPart.z);
   float energy=lampPower*(1.-inside);
   vec3 flashLight=lamp*energy;
   vec3 nearest=canopyLight(vec2(-ds,side*7.62-q.y),vRoad,rRoad,gloss,8.24,flashLight);
   vec3 next=canopyLight(vec2(-ds+sign(ds)*postStep,side*7.62-q.y),vRoad,rRoad,gloss,8.24,flashLight);
   vec3 far=canopyLight(vec2(-ds,-side*7.62-q.y),vRoad,rRoad,gloss,8.24,flashLight);
   vec3 lit=nearest+next+far;
   float tunnelPost=mod(q.x+4.5,9.)-4.5;
   vec3 tube=mix(vec3(.29,.58,1.2),vec3(1.1,.36,.121),smoothstep(.15,.79,vPart.w));
   lit+=inside*canopyLight(vec2(-tunnelPost,side*5.355-q.y),vRoad,rRoad,gloss,5.86,tube*1.25);
   c+=lit*(.96+1.064*marking)*(.333+.771*grit);
   c+=inside*tube*(.031+.172*marking);
   c+=vec3(1.,.476,.127)*nY*lampPower*.125;
   c+=marking*dye*(.011+.049*lampPower);
   c*=ao;
   float shadow=1.;
   vec3 spot=vec3(0.);
   for(int j=0;j<${carLights};j++){
     vec4 car=cars[j];
     float dx=roadDelta(q.x,car.x)*car.z;
     float dy=(q.y-car.y)*car.z;
     float len=car.w;
     vec4 beam=beams[j];
     if(len>.1&&abs(dx)<56.){
       vec2 body=vec2(abs(dx)/len,abs(dy)*1.048);
       float sd=length(max(body-vec2(.762,.647),vec2(0.)));
       shadow=min(shadow,.106+.894*smoothstep(.03,.651,sd));
       float gap=dx-len,tail=-dx-len;
       float spread=max(.18,gap*.187+.28);
       vec2 heading=vec2(abs(dy-.69),abs(dy+.69))/spread;
       float mask=smoothstep(.38,3.56,gap)*(1.-smoothstep(16.,36.,gap));
       float cone=(exp(-heading.x*heading.x)+exp(-heading.y*heading.y))*mask;
       float halo=pow(max(0.,abs(dot(v,f))),7.);
       float throwDist=1./(1.+.023*gap*gap);
       spot+=beam.rgb*cone*throwDist*(.084+.81*marking+.072*halo)*grit;
       float back=exp(-sq((abs(dy)-.683)*1.553)-.583*abs(tail));
       spot+=vec3(.76,.019,.002)*back*beam.w*mix(.111,.29,gloss);
     }
   }
   c=(c+spot)*shadow;
   vec3 fogged=airTo(c,ray);
   c=mix(fogged,c,inside*.916);
   gl_FragColor=vec4(max(vec3(0.),c),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
export function pavement(g, parent, reflectSet, route, waves) {
  const mirror = reflector(g, reflectSet, '倒影 · 柏油')
  const postCount = Math.round(route.length / lightsEvery)
  const postStep = route.length / postCount
  const cars = Array.from({ length: carLights }, () => new T.Vector4(0, 0, 0, 0)),
    beams = cars.map(() => new T.Vector4())
  const uniforms = {
    ...g.world.air.uniforms,
    ...mirror.uniforms,
    waves: { value: waves },
    cars: { value: cars },
    beams: { value: beams },
    postStep: { value: postStep },
    lengthRoad: { value: route.length },
    rainTime: { value: 0 },
  }
  const mat = new T.ShaderMaterial({ uniforms, vertexShader: litVertex, fragmentShader: asphalt })
  const count = 32,
    per = 36,
    step = route.length / (count * per),
    m = route.marks
  const pieces = []
  for (let chunk = 0; chunk < count; chunk++) {
    const b = new Faces()
    for (let j = 0; j <= per; j++) {
      const s = (chunk * per + j) * step,
        a = route.sample(s)
      const { x, y, z } = a.f
      const blue =
        (s > m.eastStart && s < m.eastEnd) ||
        (s > m.ferry && s < m.tunnelIn) ||
        (s > m.westStart && s < m.westEnd)
          ? 1
          : 0
      const style = [x, y, z, route.tunnel(s, 16), 0, blue, (s - m.tunnelIn) / (m.tunnelOut - m.tunnelIn)]
      for (let lane = 0; lane <= 4; lane++) {
        const d = EDGE * (lane / 2 - 1),
          p = offset(a, d, -0.019)
        const id = b.vertex(p, a.up, s, d, style)
        if (j && lane) b.index.push(id - 6, id - 5, id - 1, id - 1, id - 5, id)
      }
    }
    pieces.push(b.mount(parent, mat, '湿路面 ' + chunk, -3))
  }
  const plane = frame()
  function update(g, preferred = null) {
    const c = g.camera
    const e = c.position
    const near = preferred ?? route.nearest(e.x, e.z)
    const close = near.distance < 23 && e.y < near.roadY + 12
    let seen = false
    for (const p of pieces) {
      p.visible = g.frustum.intersectsSphere(p.geometry.boundingSphere)
      seen = seen || p.visible
    }
    if (!seen || !close || g.quality === 0 || (g.state.day === 0 && g.quality < 2)) {
      uniforms.bounceReady.value = 0
      return
    }
    route.sample(near.s, plane)
    mirror.draw(c, plane.p, plane.up, g.quality === 2 ? 0.569 : 0.379)
  }
  return { update, uniforms, pieces, mirror, postCount, postStep, cars, beams }
}
