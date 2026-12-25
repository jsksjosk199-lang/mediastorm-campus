// The backdrop is part of the virtual portrait set. Its pool and window
// shadows follow the key. Shading happens in linear space before the print.
import { T } from './kit.js'
const vertexShader = `
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.0,1.0);}
`
const fragmentShader = `
varying vec2 st;
uniform sampler2D film;
uniform vec2 pixelSize;
uniform float sweep;
uniform vec3 paper;
uniform float recipe;
uniform float zoomScale;
float rand(vec2 p) {
 vec3 q=fract(p.xyx*vec3(.1091,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float powder(vec2 x) {
 vec2 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
}
vec3 wall(vec2 p){
 vec2 uv=(p-.5)*vec2(.8,1.);
 float gloss=exp(-dot(uv,uv)*6.);
 float uneven=.043*(powder(uv*13.)-.5)+.012*(powder(uv*65.)-.5);
 vec2 pivot=uv+vec2(.23*sweep,-.058);
 float lamp=exp(-dot(pivot,pivot)*5.9);
 vec3 backdrop=paper*(.41+.64*lamp+uneven);
 if(recipe>.5 && recipe<1.5){
   // The taller warm bay has a diagonal shadow from a flag, and a broad
   // dark band where the far side of the paper rolls into the cove.
   float q=uv.y-.625*uv.x+.053*sweep;
   float flag=smoothstep(-.08,.12,q+.078)*(1.-smoothstep(.24,.45,q));
   backdrop*=.46+flag*.89+.47*gloss;
 }else if(recipe>1.5){
   float q=uv.y+.41*uv.x;
   float edge=smoothstep(.2,.4,uv.x+.09*sweep);
   backdrop+=vec3(.026,.095,.113)*edge*(.47+.53*smoothstep(-.48,.48,q));
   backdrop+=vec3(.24,.041,.018)*smoothstep(.51,.92,.5-uv.x)*smoothstep(-.42,.24,uv.y);
 }else{
   backdrop+=vec3(.045,.045,.039)*smoothstep(-.4,.39,uv.y);
 }
 return backdrop;
}
vec3 develop(vec3 c) {
 // Smooth shoulder and mild desaturation keep hair texture in highlights.
 c=max(c-vec3(.003),vec3(0.));
 c=vec3(.94,.96,1.01)*c;
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.012);
 float peak=max(max(c.r,c.g),c.b);
 float start=.685;
 if(peak>start) {
   float s=1.-start;
   float y=1.-s*s/(peak-start+s);
   c*=y/peak;
   c=mix(c,vec3(y),1.-1./(1.+.32*(peak-y)));
 }
 return c;
}
void main() {
 vec4 mainPixel=texture2D(film,st);
 vec3 color=mainPixel.rgb;
 // Multisample resolves to associated linear RGB at the silhouette.
 if(mainPixel.a>.994){
   // Lateral scattering is warmest in the red channel. Gate it by colour,
   // edge contrast and coverage to keep the pupil, eyebrows and lashes.
   float skin=smoothstep(.013,.12,color.r-color.b)*smoothstep(.012,.06,color.r-color.g);
   float local=0.;
   vec3 c=vec3(0.);
   for(int k=0;k<10;k++){
     float j=float(k);
     vec2 d=vec2(cos(j*2.4),sin(j*2.4))*sqrt(j+.5);
     vec4 v=texture2D(film,st+d*vec2(1.25,1.)*(.00068+.00044*j)*zoomScale);
     vec3 delta=v.rgb-color;
     float b=step(.995,v.a)*exp(-dot(delta,delta)*8.)/(j+.72);
     local+=b;
     c+=delta*b;
   }
   color+=skin*c/max(.001,local)*vec3(.44,.235,.156);
   vec3 halo=(texture2D(film,st+vec2(pixelSize.x,0.)).rgb+texture2D(film,st-vec2(pixelSize.x,0.)).rgb+
              texture2D(film,st+vec2(0.,pixelSize.y)).rgb+texture2D(film,st-vec2(0.,pixelSize.y)).rgb)*.25;
   color+=clamp((mainPixel.rgb-halo)*.22,vec3(-.016),vec3(.016));
 }
 if(mainPixel.a<1.)color+=wall(st)*(1.-mainPixel.a);
 vec2 uv=st-.5;
 color=develop(color*(1.065-.475*dot(uv,uv)));
 color+=vec3(.0024,.0033,.0046);
 float grain=rand(floor(st/pixelSize))-.5;
 color+=grain*min(vec3(.008),.042*color);
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
 #include <colorspace_fragment>
}
`
export function darkroom() {
  const scene = new T.Scene()
  const u = {
    film: { value: null },
    pixelSize: { value: new T.Vector2(1, 1) },
    paper: { value: new T.Color() },
    sweep: { value: 0 },
    recipe: { value: 0 },
    zoomScale: { value: 1 },
  }
  const m = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: u,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(2, 2), m)
  panel.frustumCulled = false
  scene.add(panel)
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2)
  eye.position.z = 1
  return {
    scene,
    eye,
    u,
    dispose() {
      panel.geometry.dispose()
      m.dispose()
    },
  }
}
