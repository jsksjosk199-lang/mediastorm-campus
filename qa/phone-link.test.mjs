import { test } from 'node:test'
import { strict as a } from 'node:assert'
import { phoneAddress, readPhoneAddress } from '../game/phone-link.js'
import { copyStation, syncStationAddress } from '../game/station-address.js'
import { stops } from '../game/stops.js'

test('One shelf and two different views for each of seven devices', () => {
  a.ok(stops[28].phones && stops.filter((s) => s.phones).length === 1)
  const all = new Set()
  for (let n = 0; n <= 7; n++)
    for (const guide of [false, true]) {
      const mark = phoneAddress(n, guide)
      a.deepEqual(readPhoneAddress(mark), { handset: n, guide: !!n && guide })
      all.add(mark)
    }
  a.equal(all.size, 15)
  a.equal(phoneAddress(0, true), '#spot-29')
  a.equal(phoneAddress(3), '#phone-3')
  a.equal(phoneAddress(3, true), '#point-3')
})
test('Deny suffixes, whitespace, imported sound properties and wrong inventory IDs', () => {
  for (const value of [
    null,
    '',
    false,
    [],
    0,
    {},
    '#point-8',
    '#phone-0',
    '#phone-01',
    '#phone-+3',
    '#phone-7 ',
    '#phone-3\n',
    '#point--4',
    '#point-٣',
    '#point-%33',
    '#point-3?play=1',
    '#point-1#audio',
    '#point-3-voice',
    '#spot-7',
    '#spot-029',
    '#spot-29#pho',
    '#scout',
    '#compare-3',
  ]) {
    a.equal(readPhoneAddress(value), null)
  }
  for (const id of [null, Infinity, NaN, 8, -2, '2', 1.24, undefined])
    a.equal(phoneAddress(id, true), '#spot-29')
})
test('A late permission decision cannot leave a stale address or a false success message', async () => {
  const old = {}
  for (const k of ['document', 'navigator', 'history', 'location'])
    old[k] = Object.getOwnPropertyDescriptor(globalThis, k)
  const override = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true })
  const waiting = []
  let field,
    selected = 0,
    view = 3
  const replies = []
  const base = 'https://studio.invalid/play/'
  const doc = {
    createElement: () => ({
      focus() {
        doc.activeElement = this
      },
      select() {
        selected++
      },
      addEventListener() {},
      setAttribute() {},
      remove() {
        field = null
      },
    }),
    activeElement: null,
  }
  const arrival = {
    isConnected: true,
    querySelector() {
      return field
    },
    appendChild(input) {
      field = input
    },
  }
  try {
    override('document', doc)
    override('location', { hash: '#spot-29' })
    override('history', {
      state: null,
      replaceState() {
        throw Error('no history in this embed')
      },
    })
    override('navigator', {
      clipboard: { writeText: () => new Promise((resolve, reject) => waiting.push({ resolve, reject })) },
    })
    const open = () =>
      copyStation(
        arrival,
        () => base + phoneAddress(view),
        (same) => replies.push(same),
      )
    const early = open(),
      late = open()
    view = 5
    waiting[0].reject()
    await early
    a.equal(field, undefined)
    waiting[1].reject()
    await late
    a.equal(field.value, base + '#phone-5')
    syncStationAddress('#point-2', arrival)
    a.equal(field.value, base + '#point-2')
    a.equal(selected, 2)
    await open()
    a.equal(field, null)
    const saved = open()
    view = 3
    waiting[2].resolve()
    await saved
    a.deepEqual(replies, [false])
    const gone = open()
    arrival.isConnected = false
    waiting[3].reject()
    await gone
    a.equal(field, null)
  } finally {
    for (const [k, v] of Object.entries(old)) {
      if (v) Object.defineProperty(globalThis, k, v)
      else delete globalThis[k]
    }
  }
})
