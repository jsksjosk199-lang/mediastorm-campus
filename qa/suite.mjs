// Serial by design: every test owns a clean browser and a WebGL context.
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { performance } from 'node:perf_hooks'

mkdirSync('visuals', { recursive: true })
const mobile = { MOBILE: '1', W: '390', H: '844', RATIO: '1.3' }
const tests = {
  loading: {},
  startup: {},
  'eye-line': {},
  'crew-levels': {},
  'crew-levels:touch': mobile,
  comparison: {},
  'comparison:touch': mobile,
  unit: {},
  rain: {},
  aerial: {},
  partners: {},
  'partners:touch': mobile,
  'whole-slate': {},
  exchange: {},
  'exchange:touch': mobile,
  'south-walk': {},
  'south-walk:touch': mobile,
  'shore-hop': {},
  'shore-hop:touch': mobile,
  show: {},
  sound: {},
  salon: {},
  floorlight: {},
  sunlight: {},
  'cast-shadow': {},
  passports: {},
  'field-monitor': {},
  premiere: {},
  remix: {},
  markers: {},
  iris: {},
  'unit-touch': mobile,
  studies: {},
  'studies:touch': mobile,
  'id-room': {},
  'head-start': {},
  'head-start:touch': mobile,
  'edit-shot': {},
  'edit-shot:touch': mobile,
  glass: {},
  'glass:touch': mobile,
  'id-room:touch': mobile,
  'seated-cast': {},
  'seated-cast:touch': { ...mobile, ACTION: '1' },
  live: {},
  links: {},
  scout: {},
  'scout:touch': mobile,
  bench: {},
  objective: {},
  tour: {},
  presets: {},
  aperture: {},
  'live:touch': mobile,
  'presets:touch': mobile,
  'aperture:touch': mobile,
  saves: {},
  fitting: {},
  'initial-angles': {},
  'initial-angles:touch': mobile,
  gao: {},
  'gao:touch': mobile,
  narration: {},
  'narration:touch': mobile,
  handsets: {},
  'handsets:touch': mobile,
  entrance: {},
  'entrance:touch': mobile,
  journey: { EXPORT: '1' },
  companion: {},
  'two-shot': {},
  'two-shot:touch': mobile,
  meeting: {},
  lunch: {},
  'window-break': {},
  'window-break:touch': mobile,
  stretch: {},
  'stretch:touch': mobile,
  prints: {},
  table: {},
  stool: {},
  'stool:touch': mobile,
  slides: {},
  office: {},
  pool: {},
  walk: {},
  'walk:touch': mobile,
  finder: {},
  'finder:touch': mobile,
  visit: {},
  'visit:touch': mobile,
  sundial: {},
  'sundial:touch': mobile,
  'shutter-touch': {},
  'shutter-touch:touch': mobile,
  handover: {},
  'handover:touch': mobile,
  'card-run': {},
  'card-run:touch': mobile,
  rally: {},
  'rally:touch': mobile,
  'hold-table': {},
  'hold-table:touch': mobile,
  break: {},
  'break:touch': mobile,
  match: {},
  mirror: {},
  visibility: {},
  sight: {},
}
const selected = process.argv.slice(2)
for (const name of selected) {
  if (!Object.hasOwn(tests, name)) throw Error('Unknown test ' + name)
}
const list = selected.length ? selected : Object.keys(tests)
const failures = []
for (const name of list) {
  const script = 'qa/' + name.split(':')[0] + '.mjs'
  const label = name.replace(':', '-')
  const env = { ...process.env, PREFIX: 'test-' + label, ...tests[name] }
  console.log('> ' + name)
  const t = performance.now()
  const r = spawnSync(process.execPath, [script], {
    env,
    stdio: 'inherit',
    timeout: 900000,
    windowsHide: true,
  })
  const seconds = ((performance.now() - t) / 1000).toFixed(1)
  const ok = r.status === 0 && !r.error
  if (!ok) failures.push(name)
  console.log(name, ok ? 'passed' : 'failed', seconds + 's')
  if (r.error) console.error('Browser job ended with', r.error.code || r.error.name)
}
if (failures.length) {
  console.error('Failed tests', failures)
  process.exitCode = 1
} else console.log('All ' + list.length + ' browser checks passed')
