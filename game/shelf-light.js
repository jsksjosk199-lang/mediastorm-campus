// A small, shared proxy for the finger, palm and cuff. The lacquer and
// the brushed panel evaluate the same moving silhouette as the plaster.
// Light travels in the wall's local coordinates. One translucent draw,
// only while the guide is demonstrating a handset.
import { T, V } from './kit.js'
import { wallX, wallZ } from './archive-wall.js'

export const gestureGLSL = `
uniform bool hasGuide;
uniform vec3 guideTip;
uniform vec3 guidePad;
uniform vec3 guideWrist;
uniform vec3 guideCuff;

// Closest point on a segment to the reflected ray. 'soft' is the sum
// of the reflected and emitting surfaces' apparent penumbra widths.
float guideSegment(vec3 p,vec3 r,vec3 a,vec3 b,float diameter,float soft){
 vec3 ab=b-a;
 vec3 v=ab-r*dot(ab,r);
 float t=clamp(dot(p-a,v)/max(dot(v,v),.00000001),0.,1.);
 vec3 d=a+t*ab-p;
 float forward=dot(d,r);
 float width=.5*diameter;
 float weight=width/max(width,.69*soft);
 return weight*smoothstep(.001,.016,forward)*(1.-smoothstep(max(0.,width-soft),width+soft,length(d-r*forward)));
}
float palmAt(vec3 p,vec3 r,float softness){
 float pad=guideSegment(p,r,guideTip,guidePad,.018,softness);
 float folded=guideSegment(p,r,mix(guidePad,guideWrist,.169)-vec3(0.,.023,.009),guideWrist,.068,softness*1.49);
 return max(pad,folded);
}
float cuffAt(vec3 p,vec3 r,float softness){
 return guideSegment(p,r,guideWrist,guideCuff,.107,softness*2.17);
}
float guideShadow(vec3 p){
 if(!hasGuide)return 0.;
 vec3 key=normalize(vec3(-.31,.5,1.));
 return max(palmAt(p,key,.032),cuffAt(p,key,.044));
}
`

export function handLight(b) {
  const uniforms = {
    hasGuide: { value: false },
    guideTip: { value: V() },
    guidePad: { value: V() },
    guideWrist: { value: V() },
    guideCuff: { value: V() },
  }
  const shadow = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 panel;
   void main(){panel=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      gestureGLSL +
      `
   varying vec3 panel;
   void main(){
     gl_FragColor=vec4(.009,.012,.016,guideShadow(panel)*.316);
     #include <colorspace_fragment>
   }`,
  })
  const g = new T.PlaneGeometry(1.85, 1.44).translate(-0.879, 1.382, 0.01227)
  const patch = b.mesh(g, shadow, false)
  patch.name = '手势 · 半影'
  patch.renderOrder = 1
  patch.visible = false
  function local(v) {
    const { x, y, z } = v
    v.set(z - wallZ, y, wallX - x)
  }
  function update(actor) {
    if (!actor?.b) {
      if (patch.visible) patch.visible = uniforms.hasGuide.value = false
      return
    }
    const d = actor.b
    patch.visible = uniforms.hasGuide.value = true
    d.digit1_1_2.updateWorldMatrix(true, false)
    const tip = uniforms.guideTip.value.set(-0.010776, -0.024246, 0.002694)
    local(tip.applyMatrix4(d.digit1_1_2.matrixWorld))
    local(uniforms.guidePad.value.setFromMatrixPosition(d.digit1_1_0.matrixWorld))
    local(uniforms.guideWrist.value.setFromMatrixPosition(d.hand1.matrixWorld))
    local(uniforms.guideCuff.value.setFromMatrixPosition(d.elbow1.matrixWorld))
  }
  return { update, uniforms, patch }
}
