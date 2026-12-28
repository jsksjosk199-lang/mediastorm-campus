// Optional bake. All twelve views are rendered from the 3D model.
// The two characters are original, and the bar chairs are a staging proposal.
import { build } from 'esbuild'
import { Session, dims, fileUrl } from './session.mjs'
import { readFileSync as read, writeFileSync as save, mkdirSync, existsSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

const hash = (b) => createHash('sha256').update(b).digest('hex')
const plan = 'qa/interview-plan.json'
const recipe = JSON.parse(read(plan, 'utf8'))
assert.equal(recipe.cast, 'he/lin')
const draft = 'bake/interview'
mkdirSync(draft, { recursive: true })
const parts = [
  'qa/interview-rig.mjs',
  'qa/interview-plan.json',
  'game/kit.js',
  'game/interior.js',
  'game/botany.js',
  'game/window-meter.js',
  'game/art/light.json',
  'game/art/env.json',
  'game/upholstery.js',
  'game/lounge.js',
  'game/club.js',
  'game/hands.js',
  'game/main.js',
  'qa/play.html',
]
const inputs = () => Object.fromEntries(parts.map((f) => [f, hash(read(f))]))
const proof = { source: inputs(), angles: [], passed: false }
const code = (
  await build({
    stdin: {
      contents: "import './game/main.js'\nimport './qa/interview-rig.mjs'\n",
      resolveDir: resolve('.'),
      sourcefile: 'interview.js',
    },
    define: { __DEV__: 'true' },
    bundle: true,
    write: false,
    format: 'iife',
    legalComments: 'none',
    target: ['chrome99', 'edge99', 'safari15.4', 'firefox102'],
    charset: 'utf8',
  })
).outputFiles[0].text
const shell = read('qa/play.html', 'utf8')
assert.equal(shell.split('<script>').length, 2)
const view =
  shell.slice(0, shell.indexOf('<script>') + 8) +
  code.replace(/<\/script/gi, '<\\/script') +
  shell.slice(shell.lastIndexOf('</script>'))
assert.equal(view.split('</script>').length, 2)
const target = draft + '/view.html'
save(target, view)
proof.stage = hash(read(target))
const frameSet = {}
const render = async (aspect) => {
  const size = aspect === 'vertical' ? [1080, 1920] : [1920, 1080]
  const base = fileUrl(target) + '?manual#space-lounge-f00_-18578_-390_39065_15708_1580'
  const trial = new Session({ url: base, device: dims(...size), prefix: 'interview-' + aspect })
  await trial.execute(async (t) => {
    await t.page.context().setOffline(true)
    const roster = await t.eval(() => window.createShotTest())
    assert.deepEqual(roster.names, [
      ['he', '阿禾'],
      ['lin', '林渡'],
    ])
    const first = {}
    for (const chosen of recipe[aspect]) {
      const { img, ...entry } = await t.eval((q) => window.takeInterviewFrame(q), { ...chosen, aspect })
      const { room, index, frame, cast, check, marks, mm, place, normal } = entry
      assert.ok(['sofa', 'bar'].includes(room) && Number.isInteger(index) && index >= 0 && index <= 2)
      const name = room + '-' + aspect + '-' + index
      assert.deepEqual(frame, size)
      assert.ok(entry.distance > 1.2 && marks.every((m) => m.side > 1) && mm === chosen.lens)
      assert.equal(frameSet[name], undefined)
      if (!first[room]) first[room] = entry
      assert.deepEqual(cast, first[room].cast)
      assert.equal(entry.t, first[room].t)
      for (const c of check) {
        if (room === 'sofa') assert.ok(c.depths.every((x) => x > 0.633))
        assert.ok(Math.abs(c.rise - 0.085) < 0.001)
      }
      for (const [i, m] of marks.entries()) {
        if (index && index - 1 !== i) continue
        assert.ok(m.eye[0] > 0.12 && m.eye[0] < 0.88 && m.eye[1] > 0.16 && m.eye[1] < 0.53 && m.eye[2] < 1)
        assert.ok(m.top[1] > 0.018 && m.chin[1] < 0.8)
        assert.ok(
          i === 0 ? m.eye[0] < 0.49 && m.nose[0] > m.eye[0] : m.eye[0] > 0.51 && m.nose[0] < m.eye[0],
        )
        assert.ok(m.angle < 79 && m.angle > 3)
      }
      assert.ok(img.startsWith('data:image/webp;base64,'))
      const binary = Buffer.from(img.split(',')[1], 'base64')
      assert.ok(binary.length > 18000 && binary.length < 910000)
      assert.equal(binary.toString('ascii', 8, 12), 'WEBP')
      save(draft + '/' + name + '.webp', binary)
      frameSet[name] = {
        mm,
        normal,
        place,
        actors: cast.map((o) => ({ eye: o.eye })),
        sha256: hash(binary),
      }
      proof.angles.push({ ...entry, name, hash: hash(binary), bytes: binary.length })
      console.log(name, mm, frame, hash(binary), binary.length)
    }
    assert.deepEqual(t.errors, [])
    assert.deepEqual(
      t.warnings.filter((v) => /WebGL error|INVALID_FRAMEBUFFER|context lost|shader error/i.test(v)),
      [],
    )
  })
}
// Generate each aspect separately on machines with little memory, then combine.
const selected = process.argv[2] || 'all'
assert.ok(['wide', 'vertical', 'all'].includes(selected))
if (selected !== 'vertical') await render('wide')
if (selected !== 'wide') await render('vertical')
assert.deepEqual(proof.source, inputs())
const out = 'site/interview'
const files = Object.keys(frameSet)
assert.equal(files.length, selected === 'all' ? 12 : 6)
if (selected !== 'all') {
  save(draft + '/views-' + selected + '.json', JSON.stringify(frameSet, null, 2))
  const alt = selected === 'wide' ? 'vertical' : 'wide'
  const prior = existsSync(draft + '/proof-' + alt + '.json')
  if (prior) {
    const old = JSON.parse(read(draft + '/proof-' + alt + '.json'))
    assert.ok(old.passed && old.stage === proof.stage)
    assert.deepEqual(old.source, proof.source)
    const other = JSON.parse(read(draft + '/views-' + alt + '.json'))
    for (const [k, data] of Object.entries(other)) {
      assert.ok(
        k.includes('-' + alt + '-') &&
          frameSet[k] === undefined &&
          old.angles.some((v) => v.name === k && v.hash === data.sha256),
      )
      frameSet[k] = data
    }
    assert.equal(Object.keys(frameSet).length, 12)
  }
}
if (Object.keys(frameSet).length === 12) {
  for (const [key, val] of Object.entries(frameSet)) {
    assert.match(key, /^(sofa|bar)-(wide|vertical)-[012]$/)
    assert.equal(hash(read(draft + '/' + key + '.webp')), val.sha256)
  }
  mkdirSync(out, { recursive: true })
  for (const key of Object.keys(frameSet))
    save(out + '/' + key + '.webp', read(draft + '/' + key + '.webp'))
  save(
    out + '/cameras.json',
    JSON.stringify(Object.fromEntries(Object.entries(frameSet).sort()), null, 2) + '\n',
  )
  console.log('Two rooms, three cameras each, both frame sizes.')
}
proof.passed = true
save(draft + '/proof-' + selected + '.json', JSON.stringify(proof, null, 2))
