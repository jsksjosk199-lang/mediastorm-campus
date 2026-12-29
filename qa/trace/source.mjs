// Export the same bind-pose vertices the renderer uses, in the same order.
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
export async function castSource(folder, includeScene = false, garden = false) {
  const dir = path.resolve(folder)
  await mkdir(dir, { recursive: true })
  const void2d = () => {}
  const grad = () => ({ addColorStop: void2d })
  function element() {
    const ctx = new Proxy(
      {
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        getImageData: () => ({ data: [] }),
        createRadialGradient: grad,
        createLinearGradient: grad,
        createConicGradient: grad,
        measureText: () => ({ width: 0 }),
        createPattern: grad,
      },
      { get: (x, k) => x[k] ?? void2d },
    )
    return { width: 0, height: 0, getContext: () => ctx, addEventListener: void2d }
  }
  globalThis.document = { createElement: element, createElementNS: element }
  globalThis.window = { innerWidth: 1024, innerHeight: 576, devicePixelRatio: 1 }
  globalThis.Path2D = class {}
  const out = path.join(dir, 'actor-source.mjs')
  await build({
    stdin: {
      contents: [
        "export {speak,mouthCue} from './game/articulation.js'",
        "export {createActor} from './game/actors.js'",
        "export {labelPoint,pointPath,shelfCamera} from './game/phone-view.js'",
        "export {showCase} from './game/shelf-guide.js'",
        "export {gaoTake} from './game/guide-lines.js'",
        "export {MediaBench} from './game/media-props.js'",
        "export {gripHand} from './game/pinch.js'",
        garden ? "export {benchPose,onBench,seatedEye} from './game/garden-visit.js'" : '',
        garden ? "export {timberSeat} from './game/timber-seat.js'" : '',
        "export {onStool,stoolBend,placePalm} from './game/stool-pose.js'",
        "export {pullAt,pullLens,stoolX,seatTop,fullZ,slotZ,gripZ,gripLevel,gripX,bodyCut,seatedAt} from './game/stool-path.js'",
        "export {deskWardrobes} from './game/office.js'",
        "export {keyboardHands,lapHands} from './game/hands.js'",
        "export {entrancePose} from './game/entrance-pose.js'",
        "export {plantSoles} from './game/seating.js'",
        "export {pausePose,sink} from './game/rest-pose.js'",
        "export {stretchPose,beatAt,crown,bar,delay} from './game/stretch-pose.js'",
        "export {quietCorner,quietSeat} from './game/quiet-corner.js'",
        "export {Batch,T,V} from './game/kit.js'",
        "export {FLOOR} from './game/data.js'",
        "export {roles,people,editorLook} from './game/data.js'",
        "export {Rig} from './game/rig.js'",
        "export {cameraBody,transmitter} from './game/gearbox.js'",
        includeScene ? "export {campus} from './game/campus.js'" : '',
        includeScene ? "export {populate} from './game/population.js'" : '',
        includeScene ? "export {Lunch} from './game/lunch.js'" : '',
        includeScene ? "export {lunchTable} from './game/dining.js'" : '',
        "export {detailLevels,stowKit} from './game/detail-level.js'",
        "export {gymKit} from './game/gym-kit.js'",
        "export {marks,soles} from './game/stretch-set.js'",
        "export {gymFrame,shots} from './game/stretch-frame.js'",
        "export {passAt} from './game/passers.js'",
        "export {explain} from './game/explain.js'",
        "export {followAt} from './game/follow-take.js'",
        "export {rallyPose,restPaddles,onCourt} from './game/paddle-pose.js'",
        "export {playAtTable} from './game/table-match.js'",
        "export {visitTable} from './game/opening-shot.js'",
        "export {contactTime,cuePose,carryCue,cueAt,baize,breakFoot} from './game/cue-pose.js'",
      ].join(';'),
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    define: { __DEV__: 'false' },
    outfile: out,
  })
  const model = await import(pathToFileURL(out))
  const actors = [...model.roles, ...model.people.map((p, i) => ({ ...p, seed: i, f: !!p.f }))]

  return { ...model, actors, costumes: [...actors, model.editorLook] }
}
