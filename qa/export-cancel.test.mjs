import { test } from 'node:test'
import assert from 'node:assert/strict'
import { printMovie } from '../game/ep-emit.js'

// Force a yield after the first frame, then cancel before the asynchronous
// encoder unwinds. The next display pass can run inside that very event.
test('cancel restores preview dimensions before handing the cinema back', async (t) => {
  const saved = ['VideoFrame', 'VideoEncoder'].map((k) => [
    k,
    Object.getOwnPropertyDescriptor(globalThis, k),
  ])
  t.after(() => {
    for (const [k, d] of saved)
      if (d) Object.defineProperty(globalThis, k, d)
      else delete globalThis[k]
  })
  let started
  globalThis.VideoFrame = class {
    close() {}
  }
  globalThis.VideoEncoder = class {
    static async isConfigSupported() {
      return { supported: true }
    }
    configure() {}
    encode() {
      started()
    }
    get encodeQueueSize() {
      return 6
    }
    close() {
      this.state = 'closed'
    }
  }
  for (const preview of [720, 992, 1248]) {
    const stops = []
    const begun = new Promise((resolve) => (started = resolve))
    const screen = {
      width: preview,
      stage: { released: false },
      resize(w) {
        this.width = w
        stops.push(w)
      },
      picture() {
        return {}
      },
    }
    const ctrl = new AbortController()
    const job = printMovie(screen, { cuts: [[0, 2]] }, null, { signal: ctrl.signal, width: 1280 })
    const done = assert.rejects(job, { name: 'AbortError' })
    await Promise.race([begun, job])
    const seen = screen.width
    ctrl.abort()
    const cancelled = screen.width
    // Model another export starting synchronously in the restored review UI.
    screen.resize(1920)
    await done
    assert.equal(seen, 1280)
    assert.equal(cancelled, preview)
    assert.equal(screen.width, 1920)
    assert.deepEqual(stops, [1280, preview, 1920])
  }
})
