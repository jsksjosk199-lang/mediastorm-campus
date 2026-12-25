// Lobby display. Overall profile after a first-generation electric
// roadster. Trim, wheel design and hidden cabin details are interpretive.
import { T, Batch, PI } from './kit.js'
import { Sheet, showroomMaterial } from './showcar.js'
import { shellParts } from './targa-body.js'
import { targaWheels } from './targa-wheels.js'
import { targaCab } from './targa-cab.js'
import { badges } from './targa-lamps.js'

function lamps(W, on, x, z, yaw) {
  const b = new Batch(W.scene, '展车灯', true)
  b.at(x, 0.001, z, yaw, () => {
    const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    material.color.setScalar(14.85)
    const lit = on.build(b, material, false)
    lit.name = '日行灯与尾灯'
    // The asymmetric cut-off of each low beam, projected onto the
    // lobby tiles. This stays on the floor when the camera moves.
    const pool = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 lane;
        void main(){
           lane=position.xz;
           gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec2 lane;
        void main(){
          float d=lane.y-1.975;
          float x=abs(lane.x)-.539-d*.119;
          float w=.088+d*.294;
          float k=exp2(-2.71*x*x/(w*w+.0001));
          float thin=1.-smoothstep(0.,.016,abs(d-1.281+lane.x*.142));
          float ramp=smoothstep(.042,.641,d)*(1.-smoothstep(1.645,4.02,d));
          float l=ramp*(k*1.457+thin*.124+.23)*exp(-.138*d*d);
          gl_FragColor=vec4(vec3(.938,.831,.617)*l,.89);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
    const path = new T.PlaneGeometry(5.4, 4.1)
    path.rotateX(-PI / 2).translate(0, 0.013, 3.97)
    const spots = b.mesh(path, pool, false)
    spots.renderOrder = 1
    spots.userData.noBake = true
    // Only the core of the luminaire blooms at glancing angles.
    const points = new T.BufferGeometry()
    points.setAttribute(
      'position',
      new T.Float32BufferAttribute([-0.527, 0.65, 1.657, 0.527, 0.65, 1.657], 3),
    )
    const glints = new T.Points(
      points,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
         varying float gain;
         void main(){
           vec4 v=modelViewMatrix*vec4(position,1.);
           vec3 dir=normalize(-v.xyz);
           float axis=dot(dir,mat3(modelViewMatrix)*vec3(0.,.014,1.));
           gain=smoothstep(.322,1.,axis);
           gl_Position=projectionMatrix*v;
           gl_PointSize=clamp((121.+96.*gain)*projectionMatrix[1][1]/max(.6,-v.z),6.,158.);
         }
      `,
        fragmentShader: `
         varying float gain;
         void main(){
           vec2 p=gl_PointCoord-.5;
           float r=length(p);
           float spot=exp(-18.*r)*1.29+exp(-9.1*r)*.24;
           spot+=exp(-188.*abs(p.y)-8.*abs(p.x))*.91;
           spot*=1.-smoothstep(.336,.5,r);
           gl_FragColor=vec4(vec3(1.,.942,.814)*spot*gain,.92);
           #include <tonemapping_fragment>
           #include <colorspace_fragment>
         }
      `,
      }),
    )
    glints.frustumCulled = false
    glints.renderOrder = 2
    glints.userData.noBake = true
    b.add(glints)
  })
  W.headlights = b.finish()
  W.headlights.visible = false
}
export function roadster(W, b, x, z, yaw) {
  const g = new Sheet(),
    glass = new Sheet(),
    on = new Sheet()
  b.at(x, 0, z, yaw, () => {
    b.shade(0, -0.055, 3.417, 6.057, 0.016)
    b.shade(0, -0.033, 2.984, 5.118, 0.0175)
    b.shade(0, -0.117, 2.43, 4.583, 0.018)
    shellParts(g)
    badges(g, glass, on)
    targaWheels(g, b)
    targaCab(g, glass)
    const center = [x, 1.198, z]
    g.build(b, showroomMaterial(center, false))
    glass.build(b, showroomMaterial(center, false, true), false)
    b.text(0, 0.498, -1.985, 0.405, 0.126, PI, 'STORM BASE', '#e0ded5', '#191d1f', { res: 340, size: 0.54 })
  })
  lamps(W, on, x, z, yaw)
}
