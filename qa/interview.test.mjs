import { test } from 'node:test'
import { strict as a } from 'node:assert'
import { assembleShots, loadImages, interviewAddress } from '../site/interview/build.mjs'
const items = loadImages()
test('One set, opposing singles, two distinct frame sizes', () => {
  for (const room of ['sofa', 'bar']) {
    for (const ratio of ['wide', 'vertical']) {
      const [wide, left, right] = [0, 1, 2].map((k) => items[room + '-' + ratio + '-' + k])
      a.equal(wide.actors.length, 2)
      a.deepEqual(left.actors, wide.actors)
      a.deepEqual(right.actors, wide.actors)
      a.ok(wide.mm < left.mm && wide.mm < right.mm)
      const [x, , z] = wide.normal
      const position = (p) => p[0] * z - p[2] * x
      const [host, guest] = wide.actors.map((m) => position(m.eye))
      const middle = (host + guest) / 2
      a.ok(host < middle && guest > middle)
      a.ok(position(left.place) > middle && position(right.place) < middle)
      a.ok(Math.abs(position(wide.place) - middle) < 0.02)
      for (const shot of [wide, left, right]) {
        a.deepEqual(shot.normal, wide.normal)
        for (const { eye } of shot.actors) {
          const axis = (shot.place[0] - eye[0]) * x + (shot.place[2] - eye[2]) * z
          a.ok(axis > 1)
        }
      }
    }
  }
})
test('Every visitor can preview a pair of sets without loading the game', async () => {
  for (const local of [true, false]) {
    const html = await assembleShots(items, local)
    a.ok(html.includes(interviewAddress))
    a.equal(html.includes('./影视飓风·开机日.html#space-lounge-f00_'), local)
    a.equal(html.includes('/play/#space-lounge-f00_'), !local)
    a.ok(html.includes('双人访谈') && html.includes('吧台') && html.includes('虚构角色'))
    a.ok(html.includes('aria-label="选择背景"') && html.includes('aria-label="选择画幅"'))
    a.equal(html.split('data:image/webp;base64,').length, 13)
    a.ok(!html.includes('yangshuvvw2') && !html.includes('src="https:') && !html.includes('http://'))
  }
})
