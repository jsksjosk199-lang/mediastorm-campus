import { lightWalk } from './walk-light.js'
import { Footing } from './footing.js'
import { Space } from './space.js'
import { buildBase } from './base.js'
import { buildCourt } from './court.js'
import { buildCrew } from './crew.js'
import { buildClub } from './club.js'
import { buildGrounds } from './grounds.js'
import { buildGroves } from './groves.js'

export function campus(scene, space = new Space()) {
  const W = {
    scene,
    space,
    doors: [],
    roofs: [],
    slides: [],
    tokens: [],
    reflectOmit: [],
    glass: [],
    changes: [],
  }
  buildBase(W)
  buildCourt(W)
  buildCrew(W)
  buildClub(W)
  buildGrounds(W)
  buildGroves(W)
  lightWalk(W)
  W.footing = new Footing(scene, space)
  W.reflectOmit.push(
    ...scene.children.filter((g) =>
      /器材|发布厅|展厅|工区|共享中庭|展车灯|摇臂|会议与后期|设计与样衣/.test(g.name),
    ),
  )
  return W
}
