import { T } from './kit.js'

// Build the inverse of the exact transform used for each LCD quad. Local X/Y
// cover one panel. Positive Z faces the room. UVs start at the top left.
export function displaySpace(room, x, y, z, w, h) {
  return room
    .clone()
    .multiply(new T.Matrix4().makeTranslation(x, y, z))
    .scale(new T.Vector3(w, -h, 1))
    .invert()
}

// Only the editor sees these two displays. His ordinary AR coating still
// handles the room and daylight. Trace a reflected ray for each fragment on
// his glasses instead of rendering a second scene or duplicating the film.
const faces = `
 varying vec3 roomPoint;
 varying vec3 smoothGlass;
 void main(){
   roomPoint = (modelMatrix*vec4(position,1.)).xyz;
   smoothGlass = normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`
const rays = `
 varying vec3 roomPoint;
 varying vec3 smoothGlass;
 uniform float bayBlackout;
 uniform mat4 leftDisplay;
 uniform mat4 rightDisplay;
 // Keep a half pixel of softness along the rim of each reflected panel.
 vec4 panelHit(mat4 toDisplay,vec3 ray){
   vec3 origin=(toDisplay*vec4(roomPoint,1.)).xyz;
   vec3 slope=(toDisplay*vec4(ray,0.)).xyz;
   float t=-origin.z/min(-.001,slope.z);
   vec2 at=origin.xy+slope.xy*t;
   vec2 aa=clamp(fwidth(at)*.73,vec2(.001),vec2(.116));
   vec2 edge=1.-smoothstep(.5-aa,.5+aa,abs(at));
   float hit=edge.x*edge.y*step(.001,origin.z)*step(slope.z,-.001);
   return vec4(clamp(at+.5,.001,.999),hit,t);
 }
 void main(){
   vec3 outgoing=normalize(cameraPosition-roomPoint);
   vec3 normal=normalize((vec4(smoothGlass,0.)*viewMatrix).xyz);
   vec3 ray=reflect(-outgoing,normal);
   vec4 left=panelHit(leftDisplay,ray), right=panelHit(rightDisplay,ray);
   if(max(left.z,right.z)<.002)discard;
   bool useRight=left.z<.002||(right.z>.002&&right.w<left.w);
   vec4 panel=useRight?right:left;
   vec3 light=displayPixel(panel.xy,useRight?1.:0.);
   float facing=clamp(dot(normal,outgoing),0.,1.);
   float grazing=pow(1.-facing,5.);
   vec3 film=mix(vec3(.69,1.,.99),vec3(.94,.91,1.06),smoothstep(.039,.45,1.-facing));
   // An emissive, very near LCD is much brighter than the baked office.
   // Autoexposure when the ceiling lights are out. Compress very bright
   // pixels before converting to the framebuffer colour space. No film
   // specific mask or second texture: the left monitor gets the same gain.
   vec3 exposed=light*mix(1.25,8.45,bayBlackout);
   exposed*=1./(1.+.71*max(exposed.r,max(exposed.g,exposed.b)));
   float gain=.228+.147*grazing+.641*bayBlackout;
   gl_FragColor=vec4(film*exposed,gain*panel.z);
   #include <colorspace_fragment>
 }
`
// The frame uses a superellipse. Its radius is not the curvature of the
// ophthalmic lens. Grind the front from two circular arcs and retain the
// original pantoscopic tilt and wrap. The frame hides the lens bevel.
// Measurements in metres. Leave other wearers' shared mesh untouched.
export function grindLens(blank, radiusX = 0.088, radiusY = 0.0755) {
  const cut = blank.clone()
  const { position: p, normal: n } = cut.attributes
  const pole = p.getZ(0)
  const unit = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const side = Math.sign(p.getX(i))
    const x = p.getX(i) - side * 0.03469
    const y = p.getY(i) - p.getY(0)
    const sx = Math.sqrt(radiusX * radiusX - x * x)
    const sy = Math.sqrt(radiusY * radiusY - y * y)
    const tip = (side * 0.00361) / 0.02934
    const tilt = 0.0015 / 0.0207
    const z = pole - tip * x + tilt * y + (sx - radiusX) + (sy - radiusY)
    p.setZ(i, z)
    unit.set(tip + x / sx, -tilt + y / sy, 1).normalize()
    n.setXYZ(i, unit.x, unit.y, unit.z)
  }
  cut.computeBoundingSphere()
  return cut
}

export function reflectDisplays(editor, display, uniforms, planes) {
  const lenses = editor?.getObjectByName('Spectacles')
  if (!lenses || lenses.getObjectByName('Monitor glints')) return
  lenses.geometry = grindLens(lenses.geometry)
  const highlight = new T.ShaderMaterial({
    uniforms: {
      ...uniforms,
      bayBlackout: { value: 0 },
      leftDisplay: { value: planes[0] },
      rightDisplay: { value: planes[1] },
    },
    vertexShader: faces,
    fragmentShader: display + rays,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
  })
  const glint = new T.Mesh(lenses.geometry, highlight)
  glint.layers.mask = lenses.layers.mask
  glint.renderOrder = lenses.renderOrder + 0.01
  glint.name = 'Monitor glints'
  glint.raycast = () => {}
  lenses.add(glint)
}
