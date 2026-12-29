import { T, PI } from './kit.js'
import { registerSurface } from './footing.js'
import { surface } from './materials.js'
import { crownPlan } from './branch-plan.js'
import { sunDirections } from './lighting.js'
import { apron, pavementLight, texels } from './path-shade.js'

export function southPavement(world, batch) {
  const { x, z, w, d } = apron
  // Clone the one affected material so the rest of the plaza keeps
  // its existing shader and never has to sample this local texture.
  const m = surface('limestone', d / 4.184, w / 4.184, 0xfffefe).clone()
  m.roughness = 0.836
  m.name = '三号楼前 · 石板步道'
  world.walkSurface = m
  registerSurface(batch, x, 0, z, d, w, PI / 2)
  batch.plane(x, 0, z, d, w, PI / 2, -PI / 2, m)
}

export function lightWalk(world) {
  const sites = world.canopyPoints.map(([x, z, h, k, w]) => ({
    x,
    z,
    h,
    type: [1, 2, 0, 1, 3][k % 5],
    w: Math.min(0.923, w * 0.852),
    y: 0.006,
    near: 37,
  }))
  for (const [x, z, h, k, w = 1] of world.distantTrees)
    sites.push({ x, z, h, type: [2, 1, 0, 1, 3][k % 5], w: w * 0.844, near: 19, y: -0.614 })
  const { pieces } = crownPlan(sites.filter(({ x, z }) => x < 11 && x > -108 && z > 23 && z < 88))
  const shade = pavementLight(pieces, sunDirections)
  const map = new T.DataTexture(shade, texels[0], texels[1], T.RGBAFormat)
  map.name = '三号楼前 · 日光与树荫'
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const m = world.walkSurface
  const key = new T.Vector3(1, 0, 0)
  world.walkLight = {
    map,
    key,
    set(day) {
      key.set(0, 0, 0).setComponent(day, 1)
    },
  }
  m.customProgramCacheKey = () => 'south-forecourt-01'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.apronLight = { value: map }
    shader.uniforms.apronSelect = { value: key }
    shader.uniforms.apronSite = {
      value: new T.Vector4(apron.x, apron.z, 1 / apron.w, 1 / apron.d),
    }
    shader.vertexShader =
      'varying vec2 walkSite;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
       walkSite = (modelMatrix * vec4(transformed,1.)).xz;`,
      )
    shader.fragmentShader =
      `varying vec2 walkSite;
       uniform sampler2D apronLight;
       uniform vec3 apronSelect;
       uniform vec4 apronSite;
      ` +
      shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        `vec2 yardUV=(walkSite-apronSite.xy)*apronSite.zw+.5;
         vec4 yardTransmittance=texture2D(apronLight,yardUV);
         float crownSun=dot(yardTransmittance.gba,apronSelect);
         float pavingOpen=mix(.16,1.,yardTransmittance.r);
         reflectedLight.directDiffuse*=mix(.37,1.,crownSun);
         reflectedLight.directSpecular*=mix(.19,1.,crownSun);
         reflectedLight.indirectDiffuse*=pavingOpen;
         reflectedLight.indirectSpecular*=pavingOpen;
         #include <aomap_fragment>`,
      )
  }
}
