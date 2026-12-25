import { T, V, canvas, texture, txt, cn } from './kit.js'
import { litVertex, surface, finish, sundown } from './stagecraft.js'
import { skyShader, airShader } from './atmosphere.js'
import { Flashes } from './fixtures.js'
import { sailing, fleets, craft, waterY } from './riverway.js'
import { shipyard } from './shipyard.js'

function paint(U) {
  const names = canvas(768, 176, (g) => {
    g.fillStyle = '#e7e7d8'
    g.fillRect(0, 0, 768, 88)
    txt(g, '逐 光 号    •    R I V E R    0 7', 384, 46, 57, '#0e2337', 'center', cn, 820, 718)
    g.fillStyle = '#11202f'
    g.fillRect(0, 88, 768, 88)
    txt(g, 'L U M E N    ／    江 岸', 384, 133, 54, '#fee4ac', 'center', cn, 670)
  })
  const uniforms = { ...U, vesselName: { value: texture(names) } }
  return new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader:
      'varying vec3 localPoint; varying vec3 localN;\n' +
      litVertex.replace('vUv=uv;', 'vUv=uv;localPoint=position;localN=normal;'),
    fragmentShader:
      surface +
      skyShader +
      sundown +
      `
    varying vec3 localPoint,localN;
    uniform sampler2D vesselName;
    void main(){
      vec3 n=normalize(vNorm),ray=vWorld-cameraPosition;
      vec3 v=normalize(ray);
      if(dot(v,n)>.0)n=-n;
      vec3 reflected=reflect(v,n);
      float facing=pow(max(.0,1.+dot(n,v)),4.);
      float nl=clamp(dot(n,weatherSun),0.,1.);
      float key=keyVisibility(vWorld,n);
      vec3 sun=sunLight()*nl*key;
      vec3 fill=skylight()*(.768+.232*n.y)+vec3(.082,.086,.113)*lampPower;
      float height=max(0.,vWorld.y+4.2);
      float wet=smoothstep(-.08,.46,height);
      float grime=hash21(floor(vUv*12.71));
      vec3 c=vInk*(fill+sun)*(.33+.67*wet)*(.944+.082*grime);
      float type=vPart.x;
      if(type<.5&&height<1.26&&abs(n.y)<.55){
        float salt=stripe(fract(localPoint.x*.338)-.5,.17,fwidth(localPoint.x)*.338);
        c*=.919+.058*salt+.044*grime;
        c+=vec3(.088,.105,.124)*smoothstep(.7,1.,facing)*wet;
      }
      float skyward=smoothstep(-.27,.53,reflected.y);
      if(type>.5&&type<1.5){
        // Vertical mullions use local position instead of the slanted
        // edge of the deck. Recessed seating and lamps have parallax.
        bool face=abs(localN.x)>.64;
        vec2 pane=vec2(face?localPoint.z:localPoint.x,localPoint.y);
        float x=pane.x*.843+.51;
        float pitch=max(.002,fwidth(x));
        float frame=stripe(fract(x+.5)-.5,.029,pitch);
        float row=floor(pane.y*.275);
        float value=hash21(vec2(floor(x),row));
        float y=vUv.y;
        vec3 u=normalize(cross(n,vec3(.00018,1.,.00019)));
        float tang=clamp(dot(v,u)/max(.12,-dot(v,n)),-1.61,1.61);
        vec2 room=vec2(fract(x)+.475*tang,y+.35*v.y);
        float chair=1.-smoothstep(.19,.262,abs(fract(room.x*1.71)-.5));
        chair*=1.-smoothstep(.37,.51,room.y);
        float head=1.-smoothstep(.059,.106,length(vec2(fract(room.x)-.47,room.y-.551)));
        float shoulder=1.-smoothstep(.164,.219,length(vec2(fract(room.x)-.47,room.y-.28)));
        float person=max(head,shoulder)*step(.36,value);
        float overhead=exp(-7.7*abs(room.y-1.19))*(.486+.514*step(.18,fract(room.x)));
        float dusk=lampPower*lampPower;
        float blind=step(value,.21)*(1.-smoothstep(.72,.81,fract(x)));
        float floorboard=smoothstep(.035,.195,y);
        float roomLight=(.127+.233*value+.79*overhead+.132*blind)*floorboard;
        float edge=1.-smoothstep(.39,.514,abs(fract(x)-.5));
        float obscured=max(chair*.86,person);
        roomLight*=1.-.881*obscured;
        float light=(.056+.96*dusk)*vPart.y*roomLight;
        vec3 env=skyRadiance(reflected,3.45)*(.134+.48*skyward);
        c=mix(c,env,.363+.49*facing);
        c+=vec3(1.,.503,.163)*light*(.71+.52*edge);
        c=mix(c,vec3(.018,.029,.04),frame);
      }else if(type>1.5&&type<2.5){
        c+=vInk*vPart.y*(.066+lampPower);
      }else if(type>4.5){
        c=texture2D(vesselName,vec2(vUv.x,(vUv.y+1.-vPart.y)*.5)).rgb*(fill+sun+.134*lampPower);
      }else if(type>2.5&&type<3.5){
        float ridge=fract(vUv.x*3.46);
        float rib=stripe(ridge-.5,.24,fwidth(vUv.x)*3.46);
        c*=.69+.38*rib;
        vec2 tag=vUv-vec2(.336,1.79);
        float letters=stripe(fract(tag.x*14.)-.5,.27,fwidth(tag.x)*14.)*step(tag.y,.244)*step(0.,tag.y);
        float tagLabel=letters*step(.0,tag.x)*step(tag.x,1.48);
        c=mix(c,vec3(.49,.479,.46)*(fill+sun),tagLabel);
        c*=1.-.33*step(fract(vUv.y*.4),.112);
      }else{
        float spec=pow(max(.0,dot(weatherSun,reflected)),86.);
        c+=sun*spec*.459;
        c+=skylight()*(.12+.51*skyward)*(.146+.227*facing)*(type>3.5?1.:.31);
      }
    ` +
      finish,
  })
}

// A wake has two lobes, a propeller wash and a much shorter bow break.
// Place ribbons in the actual channel and mask them with opaque geometry.
// Their energy envelope narrows above displacement speed.
function foam(config, uniforms, waves) {
  const span = config.length,
    beam = config.width,
    velocity = Math.abs(config.speed)
  const froude = velocity / Math.sqrt(9.81 * span)
  const angle = Math.min(0.354, 0.227 / Math.max(0.01, froude))
  const tail = span * 1.416 + velocity * 5.17
  const params = new T.Vector4(span, beam, velocity, angle)
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...uniforms,
      dimensions: { value: params },
      duration: { value: tail },
      waves: { value: waves },
    },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 wake;
      varying vec3 point;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        wake=position.xz;
        point=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:
      airShader +
      `
      varying vec2 wake;
      varying vec3 point;
      uniform vec4 dimensions;
      uniform float duration;
      uniform sampler2D waves;
      void main(){
        float lengthShip=dimensions.x;
        float x=lengthShip*.477-wake.x;
        float side=abs(wake.y);
        float u=x/duration;
        float bow=clamp(x/lengthShip,0.,1.);
        float hull=dimensions.y*.5;
        float time=weatherTime;
        vec2 jitter=texture2D(waves,point.xz*.026+time*vec2(.003,.004)).xy-.5;
        float ripple=texture2D(waves,point.xz*.143+jitter*.126+time*vec2(-.048,.01)).z;
        float narrow=smoothstep(.0,.218,bow)*hull;
        float size=clamp(u*.212+.082,.08,.36)*hull+.063*sqrt(x+.823);
        float edge=side-narrow-(x*.923*dimensions.w);
        edge+=jitter.x*(.6+3.61*u);
        float wave=cos(edge*3.45+sin(wake.y*.63+time*1.231)+.51*jitter.y);
        float crest=exp(-abs(edge)/size)*(.61+.39*wave);
        float plume=smoothstep(.55,1.,bow)*exp(-side/(hull*.712+.037*x));
        float breakwater=exp(-abs(side-narrow)*1.83)*smoothstep(.0,.041,bow);
        float froth=crest*.891+plume*.82+breakwater*.64;
        float turb=clamp(.64+(ripple-.5)*1.31+jitter.x*.31,.2,1.3);
        float waterline=max(.0,1.-smoothstep(hull*.36,hull*1.293,side))*smoothstep(.0,.14,bow)*(1.-smoothstep(.81,1.28,x/lengthShip));
        float fade=(1.-smoothstep(.16,1.,u))*smoothstep(.0,.021,u);
        float coverage=min(.93,(froth*turb+.12*plume)*fade);
        vec3 cold=mix(vec3(.317,.431,.469),vec3(.132,.198,.284),lampPower);
        vec3 warm=vec3(.953,.655,.342)*smoothstep(.39,1.,lampPower)*exp(-abs(side-hull)*.846);
        float lantern=max(.0,.29+.77*sin(1.98*x+time*.361+jitter.x));
        vec3 c=cold*(.73+.51*ripple)+warm*waterline*lantern;
        c*=1.-waterline*.946;
        float alpha=max(coverage,waterline*.72)*(1.-smoothstep(395.,824.,length(point-cameraPosition)));
        gl_FragColor=vec4(airTo(c,point-cameraPosition),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const geo = new T.PlaneGeometry(tail, 2 * (tail * angle + beam * 1.38), 1, 1)
  geo.rotateX(-Math.PI * 0.5)
  geo.translate(0.477 * span - tail * 0.5, 0.023, 0)
  return { mat, geo }
}
export function shipping(parent, root, U, waves) {
  const paintwork = paint(U)
  const model = craft.map((config) => ({ ...shipyard(config), wash: foam(config, U, waves) }))
  const ships = fleets.map((boat, i) => {
    const { body, deck, lights, wash } = model[boat.model]
    const group = new T.Group()
    group.name = '江运 · ' + boat.config.type + ' ' + i
    const frame = new T.Mesh(body, paintwork),
      fittings = new T.Mesh(deck, paintwork)
    frame.name = '行船 · 船身'
    fittings.name = '行船 · 甲板'
    frame.renderOrder = fittings.renderOrder = 33
    const flare = new Flashes()
    for (let [x, y, z, c, r, w] of lights) flare.add(V(x, y, z), c, r, w, 1)
    const lamps = flare.mount(group, U, '航行灯')
    const foam = new T.Mesh(wash.geo, wash.mat)
    foam.name = '螺旋桨 · 尾流'
    foam.renderOrder = 82
    group.add(frame, fittings)
    root.add(group)
    parent.add(foam)
    return { boat, group, frame, fittings, lamps, foam, pose: {} }
  })
  function update(g, show) {
    const eye = g.camera.position
    for (const { boat, group, fittings, lamps, foam, pose: p } of ships) {
      sailing(boat, g.t, p)
      const dx = p.x - eye.x,
        dz = p.z - eye.z,
        distSq = dx * dx + dz * dz
      const visible = show && p.scale > 0.001 && distSq < 1210 ** 2
      group.visible = visible
      foam.visible = visible && distSq < 814 ** 2
      if (!visible) continue
      group.position.set(p.x, p.y, p.z)
      group.rotation.set(p.roll, p.heading, p.pitch, 'YZX')
      group.scale.setScalar(p.scale)
      group.updateMatrixWorld(true)
      fittings.visible = distSq < ([92, 177, 291][g.quality] || 167) ** 2
      lamps.visible = distSq < 441 ** 2
      if (foam.visible) {
        foam.position.set(p.x, waterY, p.z)
        foam.rotation.y = p.heading
        foam.scale.setScalar(p.scale)
      }
    }
  }
  return { ships, update }
}
