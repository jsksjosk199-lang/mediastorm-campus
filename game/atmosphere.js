import { slopes, hills } from './headlands.js'
import { T, V } from './kit.js'
import enc from './art/weather.json'
import trim from './art/trims.json'

// CC0 sky probes. RGB is log radiance, not display colour. A uniform
// rotation keeps sun, window reflections and direct light in the same azimuth.
export async function atmosphere() {
  const loader = new T.TextureLoader()
  const [clear, evening, rain, asphalt, calf, nap] = await Promise.all(
    ['clear', 'evening', 'rain', 'asphalt', 'calf', 'nap'].map(async (key) => {
      const tex = await loader.loadAsync(enc[key] || trim[key])
      tex.name = '外景 · ' + key
      tex.wrapS = T.RepeatWrapping
      const detail = key === 'asphalt' || key === 'calf' || key === 'nap'
      tex.wrapT = detail ? T.RepeatWrapping : T.ClampToEdgeWrapping
      tex.anisotropy = detail ? 6 : 2
      tex.flipY = false
      return tex
    }),
  )
  const skies = [clear, evening, rain]
  const uniforms = {
    ranges: { value: slopes() },
    weatherTime: { value: 0 },
    weatherDay: { value: 0 },
    weatherSun: { value: V() },
    sourceMap: { value: clear },
    solarHeading: { value: new T.Vector2() },
    airColor: { value: new T.Color() },
    airLight: { value: new T.Color() },
    lampPower: { value: 0 },
    storm: { value: 0 },
    flash: { value: 0 },
    tarMap: { value: asphalt },
    calf: { value: calf },
    nap: { value: nap },
  }
  const skyMaterial = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `varying vec3 dir;
  void main(){
   dir=position;
   vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_Position=p.xyww;
  }`,
    fragmentShader:
      skyShader +
      hills +
      `
   varying vec3 dir;
   void main(){
    vec3 n=normalize(dir);
    gl_FragColor=vec4(headland(n,skyRadiance(n,0.)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(196, 52, 24), skyMaterial)
  dome.name = '全景天光'
  dome.frustumCulled = false
  // Draw after opaque geometry, before the scene's windows.
  dome.renderOrder = 650
  const set = (day, pos, fog) => {
    uniforms.weatherSun.value.set(...pos).normalize()
    uniforms.weatherDay.value = day
    uniforms.airColor.value.copy(fog)
    uniforms.solarHeading.value.set(
      [0.5951, 0.5997, 0.6046][day] - Math.atan2(pos[2], pos[0]) / (2 * Math.PI),
      [0.8354, 0.1342, 0.0361][day] - Math.asin(uniforms.weatherSun.value.y),
    )
    uniforms.sourceMap.value = skies[day]
    uniforms.airLight.value.set([0xffeed9, 0xff8e46, 0x5173bd][day])
    uniforms.lampPower.value = [0.07, 0.69, 1][day]
    uniforms.storm.value = [0, 0.22, 1][day]
  }
  return { uniforms, dome, set }
}
export const airShader = `
uniform float weatherDay;
uniform float weatherTime;
uniform vec3 weatherSun;
uniform vec3 airColor;
uniform vec3 airLight;
uniform float lampPower;
uniform float storm;
uniform float flash;

float hazeWeight(float d,float y){
 float thickness=.000758+.00061*smoothstep(208.,912.,d)+.00031*step(.5,weatherDay)+.00048*storm;
 float altitude=clamp(exp(-.0063*y),.226,1.);
 return 1.-exp(-min(14.,max(0.,d-9.)*thickness*altitude));
}
vec3 airTo(vec3 c,vec3 ray){
 float d=length(ray);
 vec3 v=ray/max(.001,d);
 float k=hazeWeight(d,cameraPosition.y+.55*ray.y);
 float ct=max(0.,dot(v,weatherSun));
 float forward=pow(ct,6.)*.26+pow(ct,30.)*.87+pow(ct,210.)*.53;
 float night=step(1.5,weatherDay);
 vec3 vapour=airColor+airLight*forward*mix(vec3(.36,.446,.52),vec3(.16),night);
 return mix(c,vapour+vec3(.41,.57,.96)*flash,k);
}
`
export const skyShader =
  airShader +
  `
uniform sampler2D sourceMap;
uniform vec2 solarHeading;
vec3 skyRadiance(vec3 rd,float bias){
 float h=max(0.,rd.y),el=asin(min(1.,h));
 vec2 plan=rd.xz+vec2(.37,-.88)*h*h*(.014*sin(weatherTime*.041));
 vec2 uv=vec2(atan(plan.y,plan.x)*.159154943+solarHeading.x,1.-clamp((el+solarHeading.y*min(1.,el*2.8))*.63661977,0.,1.));
 // atan jumps by a full turn at -X. Unwrap the derivatives as well as the coordinate.
 vec2 du=dFdx(uv),dv=dFdy(uv);
 du.x-=floor(du.x+.5);
 dv.x-=floor(dv.x+.5);
 float lod=exp2(bias);
 vec3 logRGB=textureGrad(sourceMap,vec2(uv.x,clamp(uv.y,.002,.996)),du*lod,dv*lod).rgb;
 vec3 env=exp2((logRGB-.52)*9.6153846);
 float Y=dot(env,vec3(.22,.69,.09));
 float ct=clamp(dot(rd,weatherSun),0.,1.);
 float distSun=length(rd-weatherSun);
 float stretch=max(.0,dot(normalize(rd.xz+vec2(.0001)),normalize(weatherSun.xz)));
 float line=exp(-h*4.3);
 float low=exp(-h*1.92);
 vec3 c;
 if(weatherDay<.5){
   c=env*vec3(.476,.649,.843)/(1.+.097*Y);
   c+=vec3(1.,.91,.74)*(pow(ct,22.)*.28+pow(ct,410.)*1.316);
   c+=vec3(8.7,7.8,6.5)*(1.-smoothstep(.006,.009,distSun));
 } else if(weatherDay<1.5){
   float radial=pow(ct,6.);
   float nearSun=pow(ct,18.);
   float solar=pow(ct,182.);
   float rays=clamp(Y/(1.+2.8*nearSun+.46*radial),.09,4.65);
   vec3 chroma=clamp(env/(Y+.001),.29,1.37);
   vec3 haze=mix(vec3(.536,.255,.159),vec3(1.09,.305,.063),radial);
   vec3 high=mix(vec3(.041,.112,.241),vec3(.13,.185,.28),radial);
   vec3 shade=mix(high,haze,pow(line,1.22));
   shade=mix(shade,vec3(.817,.288,.115),min(.73,.13*radial+.36*nearSun));
   shade*=mix(vec3(1.),chroma,.68);
   float coverage=smoothstep(1.08,2.83,rays);
   c=mix(shade,mix(vec3(.68,.26,.181),vec3(.95,.264,.056),radial),coverage*.62);
   c*=.38*pow(rays,1.21);
   c+=vec3(.534,.187,.117)*pow(line,3.)*sqrt(rays)*(.18+pow(1.-stretch,2.5));
   c+=vec3(1.,.357,.157)*(solar*.45+pow(ct,1270.)*.74)*min(1.68,Y*.235);
   c+=vec3(19.,11.1,5.3)*(1.-smoothstep(.0091,.0116,distSun));
 } else {
   float radial=pow(ct,7.);
   float sheen=max(.0,Y-.79);
   vec3 cloud=mix(vec3(.016,.032,.073),vec3(.089,.117,.198),line);
   float rays=clamp(Y/(1.+1.36*radial),.04,2.48);
   c=cloud*pow(rays,1.70)*mix(env/(Y+.001),vec3(1.),.57);
   c+=vec3(.61,.132,.068)*radial*line*sqrt(rays)*.7;
   c+=vec3(.135,.026,.046)*min(1.,sheen*sheen+.04)*low;
   c+=vec3(1.,.246,.079)*pow(ct,96.)*.17;
   c+=vec3(.63,.75,1.1)*flash*(.27+rays*.84);
 }
 vec3 vanish=airColor+airLight*(pow(ct,6.)*.14+pow(ct,38.)*.48)*mix(1.,.29,step(1.5,weatherDay));
 float lowCloud=exp(-6.15*abs(rd.y));
 if(weatherDay>1.5){
   float shine=.52+.48*sin(atan(rd.z,rd.x)*5.+.7);
   vec3 town=mix(vec3(.042,.075,.126),vec3(.127,.064,.052),shine);
   c+=town*lowCloud*(.532+.74*line);
   vanish=mix(vanish,town,.47);
 }
 c=mix(vanish,c,smoothstep(-.075,.176,rd.y));
 return max(vec3(.0001),min(c,vec3(48.)));
}
`
