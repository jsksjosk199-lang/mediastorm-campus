import { T } from './kit.js'

// The playing surface is 2.74 m across. Intersect the reflected sight line
// with the actual north window wall and the lower strip of ceiling lights.
// The two lobes broaden over distance, like a satin finish. No second
// scene render or screen-space buffer is needed, even in portrait mode.
const surface = `
varying vec3 courtPoint;
uniform vec3 courtSky;
uniform vec3 courtBall;
uniform vec3 nearBat;
uniform vec3 farBat;
uniform float netZ;

float softLights(vec2 p, vec2 halfExtent, vec2 blur) {
  vec2 lobe = 1. - smoothstep(halfExtent-blur, halfExtent+blur,abs(p));
  return lobe.x*lobe.y;
}
float batShade(vec3 bat) {
  vec3 d=bat-courtPoint;
  float h=max(d.y-.007,0.);
  float r=.079+h*.26;
  return exp(-dot(d.xz,d.xz)/(r*r))/(1.+h*19.);
}
vec3 courtFinish(vec3 color) {
  vec3 v=normalize(cameraPosition-courtPoint);
  vec3 ray=vec3(-v.x,max(.002,v.y),-v.z);
  float d=(courtPoint.z-29.162)/max(.01,-ray.z);
  vec2 wall=courtPoint.xy+ray.xy*d;
  float spread=.142*d+.11;
  float sky=0.;
  if(ray.z<-.01) {
    vec2 blur=vec2(spread);
    sky+=softLights(wall-vec2(-18.976,6.974),vec2(.321,1.087),blur)*.74;
    sky+=softLights(wall-vec2(-16.8485,6.974),vec2(.9125,1.087),blur);
    sky+=softLights(wall-vec2(-13.554,6.974),vec2(.893,1.087),blur);
  }
  float ceilDist=(8.445-courtPoint.y)/ray.y;
  vec2 pt=courtPoint.xz+ray.xz*ceilDist;
  float lamps=softLights(pt-vec2(-16.11,32.504),vec2(5.018,.26),vec2(.81,.77));
  lamps*=.67+.33*cos((pt.x+12.132)*2.369);
  float grazed=1.-clamp(v.y,0.,1.);
  float sheen=.049+.166*grazed*grazed*grazed;
  vec3 glow=sky*courtSky+lamps*vec3(.268,.301,.312);
  float centre=abs(courtPoint.z-netZ);
  float net=exp(-centre*24.)*.1+exp(-centre*205.)*.24;
  vec3 finish=(color+glow*sheen)*(1.-net);
  finish*=1.-.52*(batShade(nearBat)+batShade(farBat));

  // Keep the orange bounce soft enough that it never reads as a second ball.
  vec3 gap=courtBall-courtPoint;
  float along=max(dot(gap,ray),0.);
  vec3 spreadBall=gap-ray*along;
  float r=.024+along*.22;
  float touch=exp(-dot(spreadBall,spreadBall)/(r*r))/(1.+16.*along);
  return finish+vec3(.19,.052,.007)*touch;
}
`

export function satinTable(b, W, ball, pads, z) {
  const m = new T.MeshStandardMaterial({
    color: 0x43494b,
    roughness: 0.484,
    metalness: 0.042,
    envMapIntensity: 0.161,
  })
  const sky = new T.Color(0xe9f7ff)
  W.glass.push((k) => sky.setHex([0xe9f7ff, 0xffd6aa, 0x7187a3][k]).multiplyScalar([0.84, 0.614, 0.175][k]))
  m.onBeforeCompile = (program) => {
    Object.assign(program.uniforms, {
      courtSky: { value: sky },
      courtBall: { value: ball.position },
      nearBat: { value: pads[0].position },
      farBat: { value: pads[1].position },
      netZ: { value: z },
    })
    program.vertexShader =
      'varying vec3 courtPoint;\n' +
      program.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\ncourtPoint=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    program.fragmentShader =
      surface +
      program.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight=courtFinish(outgoingLight);\n#include <opaque_fragment>',
      )
  }
  const plane = new T.PlaneGeometry(2.736, 1.521)
  plane.rotateX(-Math.PI / 2).translate(0, 0.76136, 0)
  b.mesh(plane, m, false)
}
