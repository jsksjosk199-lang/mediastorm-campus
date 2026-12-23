import fs from 'node:fs'
import { Session, opts } from './session.mjs'
const t = new Session({ prefix: process.env.PREFIX || 'take', device: opts() })
const shots = [
  ['gate', 0],
  ['atrium', 2],
  ['cameras', 3],
  ['reflections', 4],
  ['crew', 5],
  ['truck', 6],
  ['island', 7],
  ['steps', 8],
  ['living', 9],
  ['roofs', 10],
  ['display', 11],
  ['red', 12],
  ['edit', 14],
  ['all', 15],
  ['trees', { x: -52, y: 64.041, z: 79.333, yaw: -0.573, pitch: 0.703, fov: 50.139 }],
  ['water', { x: 0.43, y: 1.281, z: 8.121, yaw: 0.08, pitch: -0.213, fov: 69.323 }],
  ['flag', { x: -24.692, y: 42.64, z: 81.96, yaw: -0.23, pitch: 0.576, fov: 50.747 }],
  ['low', { x: -20.169, y: 0.735, z: 0.232, yaw: -0.063, pitch: -0.21, fov: 70 }],
  ['green', { x: -10.85, y: 1.094, z: 41.216, yaw: 1.283, pitch: -0.076, fov: 59.639 }],
  ['car', { x: -11.482, y: 0.788, z: 10.289, yaw: 0.591, pitch: 0.016, fov: 50.17 }],
  ['reception', { x: -1.217, y: 1.285, z: 17.38, yaw: 0.762, pitch: -0.096, fov: 48.136 }],
]
const names = process.argv.slice(2)
await t.execute(async () => {
  const meta = {}
  for (const phase of (process.env.PHASE || '0').split(',').map(Number)) {
    for (const [title, cut] of shots) {
      if (names.length && !names.includes(title)) continue
      const r = await t.eval(
        ([cut, phase, quality, fmt]) => {
          const G = game
          if (G.quality !== quality) G.setQuality(quality)
          if (G.state.day !== phase) G.changeDay(phase)
          G.p.settings.show = false
          G.p.lightOn = phase !== 0
          if (typeof cut === 'number') {
            G.scriptView = null
            G.stop(cut)
          } else {
            G.close()
            G.scriptView = cut
          }
          G.frame(0.025)
          G.draw(0)
          G.draw(0)
          const cam = G.camera
          return {
            pose: [...cam.position.toArray(), cam.rotation.y, -cam.rotation.x, cam.fov],
            size: [G.el.width, G.el.height],
            shot: G.el.toDataURL('image/' + fmt, fmt === 'webp' ? 0.878 : 0.974).split(',')[1],
          }
        },
        [cut, phase, Number(process.env.Q || 2), process.env.WEBP ? 'webp' : 'jpeg'],
      )
      const key = title + '-' + phase
      const { shot, ...rest } = r
      meta[key] = rest
      fs.writeFileSync(
        'visuals/' + t.prefix + '-' + key + (process.env.WEBP ? '.webp' : '.jpg'),
        Buffer.from(shot, 'base64'),
      )
    }
    console.log('Daylight', phase, Object.keys(meta).length, 'stills')
  }
  fs.writeFileSync('visuals/' + t.prefix + '-stills.json', JSON.stringify(meta))
})
