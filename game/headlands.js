// Four continuous elevation profiles. Intersect rays with the real survey
// radius for each ridge, so the notches in the hills still move relative
// to one another from the two banks, high camera and reflected viewpoints.
// Two channels store sub-metre heights, one carries slope and one carries
// a local canopy / hillside settlement seed.
import { T, TAU, random, clamp, lerp } from './kit.js'
export function slopes() {
  const n = 4096
  const data = new Uint8Array(n * 4 * 4)
  const rand = random(85507495)
  for (let r = 0; r < 4; r++) {
    const octaves = []
    for (let f = 0; f <= 10; f++) {
      const length = Math.round(6.822 * 1.851 ** f + r * 1.412)
      octaves.push(Float32Array.from({ length }, () => rand() * 2 - 1))
    }
    const heights = []
    const trees = []
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n
      let h = 0
      for (let f = 0; f <= 10; f++) {
        const band = octaves[f],
          u = (i * band.length) / n,
          p = Math.floor(u),
          t = u - p
        const m = lerp(band[p], band[(p + 1) % band.length], t * t * (3 - 2 * t))
        h += m * 0.64 ** f
      }
      const west = Math.max(0, -Math.cos(a + 0.01)) ** 8
      const east = Math.max(0, Math.cos(a - 0.091)) ** 6
      const valley = 1 - 0.647 * west - 0.469 * east
      const ridge = 64 + 42 * r + 43 * h + 14 * Math.sin(8 * a - 1.52 * r) + 17 * Math.cos(5 * a + 4.2 * r)
      const forest = rand()
      trees.push(forest)
      heights.push(clamp(ridge * valley + forest * 1.64, 2, 303))
    }
    for (let i = 0; i < n; i++) {
      const q = 4 * (n * r + i)
      const level = (heights[i] / 306) * 255
      data[q] = Math.floor(level)
      data[q + 1] = Math.round((level % 1) * 255)
      const relief = heights[(i + n - 5) % n] - heights[(i + 5) % n]
      data[q + 2] = clamp(127 + 9.03 * relief, 1, 254)
      data[q + 3] = Math.round(trees[i] * 255)
    }
  }
  const map = new T.DataTexture(data, n, 4, T.RGBAFormat)
  map.name = '四层远山 · 等高线'
  map.minFilter = map.magFilter = T.LinearFilter
  map.wrapS = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

export const hills = `
 uniform sampler2D ranges;
 float grainHill(vec2 p){
    vec3 x=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    x+=dot(x,x.yzx+33.33);
    return fract((x.x+x.y)*x.z);
 }
 float crestNoise(vec2 uv){
    vec2 p=floor(uv),s=fract(uv);
    s=s*s*(3.-2.*s);
    return mix(mix(grainHill(p),grainHill(p+vec2(1.,0.)),s.x),
        mix(grainHill(p+vec2(0.,1.)),grainHill(p+vec2(1.)),s.x),s.y);
 }
 vec3 headland(vec3 v,vec3 sky){
    if(v.y>.48||abs(v.y)>.9996)return sky;
    float l=max(.0001,length(v.xz));
    vec2 dir=v.xz/l;
    vec2 origin=cameraPosition.xz-vec2(.0,332.);
    float b=dot(dir,origin);
    float c=dot(origin,origin);
    float sun=clamp(dot(weatherSun,v),.0,1.);
    float dusk=1.-step(.5,abs(weatherDay-1.));
    float night=step(1.5,weatherDay);
    float rim=pow(sun,17.);
    float warm=pow(sun,6.);
    float grad=1.0/l;
    vec3 colour=sky;
    for(int i=3;i>=0;i--){
       float k=float(i);
       float radius=948.+(153.+26.*k)*k;
       float rad=b*b-c+radius*radius;
       if(rad<0.) continue;
       float d=-b+sqrt(rad);
       float alt=cameraPosition.y+d*grad*v.y;
       if(d<1.||alt>306.)continue;
       vec2 p=origin+dir*d;
       float u=atan(p.y,p.x)*.159154943;
       vec4 cliff=texture2D(ranges,vec2(u,(k+.5)*.25));
       float h=306.*(cliff.r+cliff.g/255.);
       float width=max(1.44,.0019*d);
       if(alt>h+width)continue;
       float foot=clamp(alt/max(2.,h),.0,1.);
       float valley=1.-smoothstep(.0,87.,max(.0,alt));
       float thick=1.-exp(-.00126*d);
       float air=clamp(.13+.124*k+.433*thick+valley*.133,.0,.972);
       vec2 coord=vec2(atan(p.y,p.x)*radius,alt);
       coord.x+=cliff.b*5.33*(1.-foot);
       float cut=crestNoise(coord*vec2(.029,.012))*.64+crestNoise(coord*.071)*.29+cliff.a*.07;
       float direct=clamp(.24+(cliff.b-.5)*foot*foot*dot(vec2(-dir.y,dir.x),weatherSun.xz)*1.52+.41*cut-.37*warm,.0,1.);
       vec3 pine=vec3(.038,.079,.081)*(.36+.88*cut+.43*foot);
       pine+=vec3(.084,.109,.061)*direct*direct;
       vec3 vapour=airColor*vec3(.867,.932,1.)+airLight*(.137*warm+.37*rim);
       vec3 slope=mix(pine,vapour,air);
       if(dusk>.5){
         vec3 front=vec3(.081,.053,.081)+vec3(.129,.054,.021)*direct;
         front*=.78+.53*cut;
         slope=mix(front,airColor*vec3(1.,.919,1.08)+airLight*(.362*warm+.268*rim),air);
         slope+=vec3(.149,.048,.029)*warm*valley*thick;
       }
       if(night>.5){
         // Moonlit faces, low amber bounce from the settlements, dark
         // treetops separating pale bands of river fog near the valley.
         vec3 ridge=vec3(.006,.014,.028)*(.34+.67*cut+.34*direct);
         vec3 mist=vec3(.034,.052,.101)+vec3(.112,.029,.027)*warm;
         mist+=vec3(.052,.027,.019)*valley*(.17+.75*cut);
         slope=mix(ridge,mist,air*air*.742);
         slope+=.036*vec3(.29,.69,1.)*flash;
       }
       if(weatherDay>.5&&alt>1.&&k<1.5){
          float rise=alt-11.-3.6*sin(u*151.+3.14*cut)-4.6*cut;
          float homes=exp(-abs(rise)*.196)*(1.-smoothstep(.42,.91,foot));
          vec2 lot=vec2(coord.x*.283,alt*.354);
          float bulb=grainHill(floor(lot));
          float light=exp(-13.*dot(fract(lot)-.5,fract(lot)-.5))*smoothstep(.71,.98,bulb);
          slope+=mix(vec3(1.,.46,.23),vec3(.39,.661,1.),smoothstep(.82,.95,bulb))*homes*light*(.338+.593*night);
       }
       float haze=valley*min(.223,.04+.158*storm);
       slope=mix(slope,airColor+airLight*.19*warm,haze);
       colour=mix(colour,slope,1.-smoothstep(h-width,h+width,alt));
    }
    return colour;
 }
`
