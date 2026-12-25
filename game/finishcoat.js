// Pigmented base, short-lobe dielectric varnish, metal and glass. The
// environment is evaluated in linear light; exposure is shared with the set.
import { T, canvas, texture, txt, en, clamp } from './kit.js'
import { surface, litVertex, sundown } from './stagecraft.js'
import { skyShader } from './atmosphere.js'
import { offset } from './traceway.js'

function lettering() {
  return texture(
    canvas(1024, 512, (p, w, h) => {
      p.fillStyle = '#090b11'
      p.fillRect(0, 0, 1024, 512)
      p.fillStyle = '#101521'
      p.fillRect(0, 0, 1024, 256)
      p.strokeStyle = '#dee3df'
      p.lineWidth = 6
      p.strokeRect(9, 10, 1006, 236)
      p.fillStyle = '#ffd02c'
      p.fillRect(18, 19, 123, 219)
      txt(p, '07', 80, 122, 72, '#101010', 'center', en, 800, 107)
      txt(p, 'C A M   0 1', 558, 122, 173, '#eef1eb', 'center', en, 700, 784)
      txt(p, 'L  U  M  E  N', 512, 385, 166, '#e0e5e9', 'center', en, 700, 933)
    }),
  )
}

const finish =
  surface +
  skyShader +
  sundown +
  `
 uniform float coatBrake;
 uniform samplerCube coatEnv;
 uniform float probeWeight;
 uniform vec3 coatOrigin;
 uniform float coatBlink;
 uniform vec3 coatTint;
 uniform float coatTunnel;
 uniform vec3 coatLamp;
 uniform vec4 coatFixtures[8];
 uniform sampler2D trim;
 uniform float carWet;
 uniform sampler2D waves;
 uniform float driverView;
 uniform sampler2D calf, nap;
 varying vec3 rest;
 vec3 spec(vec3 v,vec3 n,vec3 l,float rough,vec3 f0);
 // The upholstery lives in a shaded cabin. Its irradiance comes from
 // the windows, road lights and displays. Bare paint reflects the sky.
 vec3 upholstered(vec3 n, vec3 v, vec3 base, float kind) {
   vec2 q=vec2(rest.x+.364*rest.z,rest.y+.87*rest.z);
   bool suede=kind>1.5&&kind<2.5;
   bool fibre=kind>2.5&&kind<3.5;
   vec2 uv=q*(suede?4.28:3.917);
   vec3 skin=(suede?texture2D(nap,uv):texture2D(calf,uv)).rgb-.5;
   vec3 e1=dFdx(vWorld),e2=dFdy(vWorld);
   vec3 perp1=cross(e2,n);
   vec3 perp2=cross(n,e1);
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   vec3 tanU=perp1*dx.x+perp2*dy.x;
   vec3 tanV=perp1*dx.y+perp2*dy.y;
   float scale=inversesqrt(max(.000000000000001,max(dot(tanU,tanU),dot(tanV,tanV))));
   n=normalize(n+(tanU*skin.x-tanV*skin.y)*scale*vPart.z);
   float nv=clamp(dot(n,v),.0,1.);
   float rim=pow(1.-nv,3.);
   float facing=clamp(n.y*.48+.52,.0,1.);
   float sky=1.-coatTunnel;
   vec3 diffuse=vec3(.117,.186,.278)*(.78+.34*facing)+vec3(.134,.062,.029)*lampPower;
   diffuse+=skylight()*sky*(.254+.233*facing);
   diffuse+=.203*coatLamp*(coatTunnel+.66*lampPower);
   diffuse+=sunLight()*.174*max(.0,dot(n,weatherSun))*sky;
   vec3 specular=vec3(.0);
   vec3 fill=vec3(.961,.925,.873)+vec3(-.19,.028,.18)*lampPower;
   for(int i=0;i<8;i++){
      vec3 delta=coatFixtures[i].xyz-vWorld;
      float dist=dot(delta,delta)+.1;
      vec3 dir=delta*inversesqrt(dist);
      float strength=coatFixtures[i].w*19.7/(dist+2.);
      diffuse+=strength*coatLamp*max(.0,dot(dir,n));
      specular+=spec(v,n,dir,vPart.y,vec3(.044))*strength*coatLamp;
   }
   float shadow=mix(.39,1.,smoothstep(-.36,.41,n.y));
   vec3 c=base*(diffuse+vec3(.073,.096,.121))*(1.+skin.z*.83)*shadow;
   float napRim=suede?.089:.038;
   c+=fill*(.006+.007*skin.z+napRim*rim)*(.51+.49*facing);
   if(fibre){
      vec2 weave=q*397.;
      float size=max(.0,1.-max(fwidth(weave.x),fwidth(weave.y)));
      float slash=sin(6.283*weave.x)*sin(3.141*(weave.y+weave.x));
      c*=1.+slash*.36*size;
   }
   c+=specular*(suede?.43:1.);
   c+=.006*fill*(facing+.774*rim);
   return c;
 }

 // GGX distribution and height-correlated visibility approximation.
 vec3 spec(vec3 v,vec3 n,vec3 l,float rough,vec3 f0){
    vec3 halfV=normalize(v+l);
    float nv=clamp(dot(v,n),.006,1.);
    float nl=max(.0,dot(n,l));
    float nh=max(.0,dot(n,halfV));
    float lh=max(.0,dot(l,halfV));
    float a=rough*rough,a2=a*a;
    float z=1.+nh*nh*(a2-1.);
    float D=.3183*a2/max(.000001,z*z);
    float V=.5/max(.0001,mix(2.*nl*nv,nl+nv,a));
    vec3 F=f0+(1.-f0)*pow(1.-lh,5.);
    return F*min(24.,D*V*nl);
 }
 vec3 skyCoat(vec3 ray,float blur){
    vec3 dome=skyRadiance(vec3(ray.x,abs(ray.y),ray.z),blur);
    float cover=smoothstep(-.11,.3,ray.y);
    vec3 walls=mix(skylight()*vec3(.076,.068,.056),skylight()*.284,cover);
    vec3 c=mix(walls,dome,cover);
    c=mix(c,coatLamp*(.032+.273*max(0.,ray.y)),coatTunnel);
    if(probeWeight>.0){
      vec3 probe=normalize(ray+(vWorld-coatOrigin)*mix(.053,.13,coatTunnel));
      vec3 here=textureLod(coatEnv,probe,clamp((blur-1.)*.82,.13,4.732)).rgb;
      c=mix(c,here,probeWeight*.957);
    }
    return c;
 }
 void main(){
    float style=floor(vPart.x+.5);
    vec3 ro=vWorld-cameraPosition;
    vec3 v=normalize(-ro);
    vec3 n=normalize(vNorm);
    if(dot(v,n)<.0)n=-n;
    float rough=clamp(vPart.y,.07,.951);
    vec3 base=vInk;
    float opacity=1.;
    float alloy=(style==2.||style==9.)?1.:.0;
    float coat=0.;
    float ambientOcclusion=.76+.24*max(0.,n.y);
    vec3 self=vec3(.0);
    if(style==12.){
       vec3 outRGB=upholstered(n,v,base,vPart.w);
       gl_FragColor=vec4(max(vec3(.0),airTo(outRGB,ro)),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       return;
    }
    if(style==1.||style==8.){
       vec2 tread=fract(vUv*vec2(68.,11.));
       float knit=fract(vUv.x*65.61-.48*abs(vUv.y-.5));
       float groove=smoothstep(.287,.338,vUv.y)*(1.-smoothstep(.679,.726,vUv.y));
       float ribs=step(fract(vUv.y*13.),.165);
       float mark=step(fract(vUv.x*121.+vUv.y*9.),.196);
       base*=mix(.84,1.29,hash21(floor(vUv*158.)));
       if(style==8.)base*=1.-.47*groove*max(ribs,mark);
    }else if(style==3.) {
       base=vPart.w>.5?vInk:coatTint;
       float flake=hash21(floor(vUv*vec2(1600.,633.)));
       base*=.973+.061*flake;
       alloy=.334;
       coat=1.;
    }else if(style==4.){
       float weave=sin(vUv.x*172.)*sin((vUv.y+vUv.x)*318.);
       base*=.85+.147*weave;
       alloy=.23;coat=.66;
    }else if(style==5.){
       float nv=abs(dot(n,v));
       coat=.86;
       alloy=.13;
       opacity=mix(.413,.968,pow(1.-nv,1.59))*(1.-driverView*.731);
    }else if(style==6.){
       float c=vPart.w;
       float power=vPart.z;
       if(c<.5)power*=.51+.54*lampPower;
       else if(c<1.5)power*=(.31+.664*lampPower)+coatBrake*2.814;
       else if(c<2.5)power*=.054+lampPower*.912;
       else if(c<3.5)power*=.414+.611*lampPower;
       else power*=.018+coatBlink;
       self=base*power;
       base*=.28;
       coat=.66;
    }else if(style==7.){
       vec2 uv=vec2(vUv.x,(vUv.y+1.-vPart.z)*.5);
       base=texture2D(trim,uv).rgb;
       self=base*(.24+.52*lampPower);
       alloy=.2;
    }else if(style==9.) {
       base*=.86+.14*sin(vUv.y*1192.);
    }
    vec3 f0=mix(vec3(.034),base,alloy);
    float nv=max(.0,dot(n,v));
    vec3 refl=reflect(-v,n);
    float edge=pow(1.-nv,4.71);
    float occ=keyVisibility(vWorld,n);
    vec3 key=weatherSun;
    float tunnel=coatTunnel;
    vec3 sky=skylight();
    vec3 sun=sunLight()*occ*(1.-tunnel);
    float floorTint=max(.0,-n.y);
    vec3 fill=sky*(.947+.44*n.y)+vec3(.183,.154,.116)*lampPower;
    fill=mix(fill,coatLamp*.43,tunnel);
    vec3 radiance=fill*ambientOcclusion+sun*max(dot(n,key),0.);
    vec3 specular=spec(v,n,key,max(.151,rough),f0)*sun;
    float polished=coat*(.943+.057*carWet);
    vec3 env=skyCoat(refl,rough*6.11+1.);
    // Analytic capsule reflections stretch along the real lamp housings.
    for(int i=0;i<8;i++){
       vec4 fixture=coatFixtures[i];
       vec3 dl=fixture.xyz-vWorld;
       float d2=max(.34,dot(dl,dl));
       vec3 L=dl*inversesqrt(d2);
       float distanceFalloff=fixture.w*54./(d2+3.2);
       float nl=max(0.,dot(n,L));
       radiance+=coatLamp*nl*distanceFalloff*.554;
       specular+=spec(v,n,L,max(.19,rough),f0)*distanceFalloff*coatLamp*.844;
       float shape=clamp(dot(refl,L),.0,1.);
       float plate=pow(shape,341.)*3.73+pow(shape,51.)*.461;
       env+=coatLamp*distanceFalloff*plate;
    }
    vec3 colour=base*radiance*(1.-alloy*.886);
    colour+=specular;
    if(style==3.)env*=1.43;
    vec3 F=mix(f0,vec3(1.),edge);
    colour+=env*F*(1.-.721*rough);
    float varnish=polished*(.068+.899*edge);
    colour=colour*(1.-varnish)+env*varnish;
    colour+=polished*sun*spec(v,n,key,.163,vec3(.043));
    if(style==5.)colour=mix(colour,env,.17+.41*edge);
    colour+=self;
    gl_FragColor=vec4(max(vec3(0.),airTo(colour,ro)),opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
 }
`

export function finishcoat(U, waves, tone = 0xff6206) {
  const uniforms = {
    ...U,
    coatEnv: { value: null },
    probeWeight: { value: 0 },
    coatOrigin: { value: new T.Vector3() },
    waves: { value: waves },
    trim: { value: lettering() },
    coatTint: { value: new T.Color(tone) },
    coatLamp: { value: new T.Color(0xffb66b) },
    coatFixtures: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
    coatBrake: { value: 0 },
    coatTunnel: { value: 0 },
    driverView: { value: 0 },
    carWet: { value: 0.75 },
    coatBlink: { value: 0 },
  }
  const build = (transparent = false) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec3 rest;\n' + litVertex.replace('vUv=uv;', 'vUv=uv; rest=position;'),
      fragmentShader: finish,
      transparent,
      depthWrite: !transparent,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
  const body = build(),
    windows = build(true)
  const spot = (i, p, k) => uniforms.coatFixtures.value[i].set(p.x, p.y, p.z, k)
  function update(s, route, street, brake = 0, blink = 0, driver = false) {
    uniforms.coatBrake.value = brake
    uniforms.coatBlink.value = blink
    uniforms.driverView.value = driver ? 1 : 0
    const tunnel = route.tunnel(s, 11)
    uniforms.coatTunnel.value = tunnel
    const m = route.marks
    const station = route.wrap(s)
    const warm = station > m.tunnelIn + 0.47 * (m.tunnelOut - m.tunnelIn)
    const blue =
      (station > m.eastStart && station < m.eastEnd) ||
      (station > m.westStart && station < m.westEnd) ||
      (station > m.ferry && station < m.tunnelIn)
    uniforms.coatLamp.value.set(tunnel > 0 ? (warm ? 0xffa469 : 0x95ceff) : blue ? 0xc8f5ff : 0xffad6f)
    const every = tunnel > 0.5 ? 9 : street.postStep
    const near = Math.floor(station / every)
    const lamp = U.lampPower.value
    const gain = lamp + (1 - lamp) * tunnel
    for (let j = 0; j < 4; j++) {
      const p = route.sample((near + j - 1) * every)
      for (let k = 0; k <= 1; k++)
        spot(
          j * 2 + k,
          offset(p, (k ? 1 : -1) * (tunnel > 0.5 ? 5.35 : 7.827), tunnel > 0.5 ? 6.571 : 8.239),
          gain,
        )
    }
  }
  return { body, windows, update, uniforms }
}
