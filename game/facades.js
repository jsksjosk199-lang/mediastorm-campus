// Facade shading for the distant city and the street-facing high-rises.
// One draw per cluster. Room layout is anchored to the building, never to
// the screen. The inner ceiling and blinds shift behind the mullions.
import { T } from './kit.js'
import { surface, litVertex, finish, sundown } from './stagecraft.js'
import { skyShader } from './atmosphere.js'

export function facadeMaterial(uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: litVertex,
    fragmentShader:
      surface +
      skyShader +
      sundown +
      `
  vec3 skyInPane(vec3 ray,float tower,float z){
    vec3 ref=skyRadiance(ray,3.4);
    float side=atan(ray.x,ray.z)*19.+tower;
    float level=hash21(vec2(floor(side),12.));
    float lower=.02+level*level*.17-clamp(z*.00113,.0,.21);
    float row=smoothstep(lower-.026,lower+.014,ray.y);
    vec3 street=skylight()*.058+airColor*(.09+level*.12);
    return mix(street,ref*vec3(.815,.922,1.),row);
  }

  void main(){
    vec3 ro=vWorld-cameraPosition;
    float d=length(ro);
    vec3 v=ro/max(.01,d);
    vec3 n=normalize(vNorm);
    vec3 sky=skylight();
    float sun=max(.0,dot(n,weatherSun))*keyVisibility(vWorld,n);
    float type=vPart.x;
    float rnd=vPart.y;
    float tower=hash21(vec2(rnd,51.1));
    float height=max(.1,vWorld.y);
    float ambient=mix(.31,1.,smoothstep(.0,83.,height));
    float shade=mix(.31,1.,smoothstep(tower*48.,tower*48.+21.,height));
    vec3 irradiant=sky*(ambient*.5+.24+.24*n.y)+sunLight()*sun*shade;
    vec3 c=vInk*irradiant;

    vec2 uv=vec2(vUv.x/vPart.z,(vWorld.y+.473)/max(.1,vPart.w));
    vec2 footprint=max(fwidth(uv),vec2(.0001));

    if(type>.5 && type<3.5){
       float apartment=step(2.5,type);
       float ribbed=step(1.5,type)-apartment;
       float pattern=hash21(vec2(10.,rnd));
       float axis=hash21(vec2(56.,rnd));
       vec2 paneID=floor(uv);
       vec2 roomID=floor(uv*vec2(.5,1.));
       vec2 at=fract(uv)-.5;
       float hseed=hash21(paneID+vec2(rnd+33.,19.));
       float room=hash21(roomID+vec2(193.,rnd-51.));
       float floorID=hash21(vec2(rnd,paneID.y));
       float vertical=hash21(vec2(rnd+78.,paneID.x));
       float pitch=step(.6,pattern);
       float checker=step(.77,axis)*step(.59,vertical);
       float wall=clamp(.016+ribbed*.098+apartment*.087+checker*.061+.153*step(.97,vertical)*pitch,.02,.338);
       float frameH=mix(.436-.145*pitch,.313,apartment);
       float paneW=stripe(at.x,.5-wall,footprint.x);
       float paneH=stripe(at.y,frameH,footprint.y);
       float seam=1.-stripe(at.y,.484,footprint.y);
       float floorbar=1.-stripe(at.y,.5-mix(.07,.179,pattern),footprint.y);
       float across=1.-stripe(at.x,.48,footprint.x);
       vec3 rimColor=mix(vec3(.291,.329,.386),vInk, .53)*irradiant;
       vec3 wallColor=mix(vInk,vec3(.47,.44,.411),.431*ribbed+.64*apartment);
       vec3 shell=irradiant*wallColor;
       shell=mix(shell,shell*.47,seam+.2*across);
       shell*=.78+.21*room+.31*vertical;
       vec3 perturbed=normalize(n+vec3(.0,(hseed-.5)*.026+(floorID-.5)*.017,.0));
       vec3 ref=reflect(v,perturbed);
       vec3 reflected=skyInPane(ref,rnd,height);
       float incidence=abs(dot(v,n));
       float fresnel=.08+.77*pow(1.-incidence,4.03);
       float reflectivity=.116+.214*tower+.069*hseed;
       vec3 glazing=mix(vec3(.092,.16,.215),vInk,.54);
       vec3 glass=reflected*mix(reflectivity,.69,fresnel)*mix(vec3(1.),glazing*2.12,.437);
       glass+=glazing*(.23+.25*hseed+.27*floorID)*irradiant;
       glass*=ambient*mix(1.,.41,apartment);
       glass+=sunLight()*pow(max(0.,dot(ref,weatherSun)),710.)*.79;
       glass=mix(glass,rimColor, .43*floorbar*(1.-apartment));
       // A two-pane office has an internal reveal, a blind and a second plane.
       vec2 tangent=vec2(-n.z,n.x);
       vec2 along=vec2(dot(v.xz,tangent),v.y)/max(.119,incidence);
       vec2 uvRoom=fract(uv*vec2(.5,1.));
       vec2 back=uvRoom+along*(.26+.42*room);
       float ceiling=smoothstep(.697,.789,back.y)*(1.-smoothstep(.926,1.085,back.y));
       float blind=step(.679,room)*smoothstep(.635-.59*hseed,.66-.59*hseed,uvRoom.y);
       float curtain=1.-smoothstep(.32,.36,abs(back.x-.52));
       float fixture=ceiling*curtain;
       float strip=step(.34,room)*step(.735,uvRoom.y)*(.17+.36*curtain);
       float visibility=mix(.37+.46*curtain+.6*fixture+strip,.24,blind);
       float roomDivider=step(.947,fract(4.*back.x+rnd))*step(.503,floorID);
       visibility*=1.-.49*roomDivider;
       // Light adjoining rooms and entire floors, with occasional closed blinds.
       float darkFloor=step(.733,floorID);
       float lights=step(.811-.46*floorID+.171*apartment+.105*tower,room)*mix(1.,.13,darkFloor);
       lights+=step(.814,pattern)*step(.783,room)*.27;
       lights+=.315*step(.894,vertical)*step(.697,hseed);
       float temp=clamp(.84*floorID+.48*room-.23*tower+.46*apartment,.0,1.);
       vec3 warm=mix(vec3(.584,.815,1.),vec3(1.,.414,.16),temp);
       vec3 lamp=warm*(.56+.7*hseed+fixture*2.72)*lights*visibility;
       lamp*=mix(.39,1.28,lampPower)*(.28+.93*tower);
       float tiny=smoothstep(.45,1.8,max(footprint.x,footprint.y));
       lamp=mix(lamp,warm*(.024+.095*tower)*lampPower,tiny);
       glass+=lamp*(1.-.878*fresnel);
       glass+=vec3(.075,.112,.164)*floorbar*lampPower*step(.769,tower)*.7;
       c=mix(shell,glass,paneW*paneH);
       // Restrained facade wash and shopfront spill near pavement.
       float base=exp(-height*.113);
       c+=mix(vec3(.034,.12,.262),vec3(.26,.117,.042),axis)*base*lampPower;
       float column=stripe(fract(vUv.x*.147)-.5,.146,footprint.x*.25);
       c+=vec3(.477,.259,.123)*column*lampPower*base*(.15+.91*ribbed);
    } else if(type>3.5) {
       float pulse=type>4.5?pow(max(.0,sin(weatherTime*3.1+rnd)),12.):1.;
       c+=vInk*vPart.z*((.013+lampPower)*pulse);
    } else {
       float edge=step(.43,abs(fract(vUv.y*.46)-.5));
       c*=.921+.075*edge+.084*hash21(floor(vUv*.262));
       c+=vec3(.03,.022,.01)*lampPower*exp(-height*.053);
    }
  ` +
      finish,
  })
}
