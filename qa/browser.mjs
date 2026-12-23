import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
export async function start(device = {}, extra = []) {
  const executablePath = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    chromium.executablePath(),
  ].find((p) => p && existsSync(p))
  if (!executablePath) throw Error('Set CHROME_PATH to a local desktop Chromium-based browser')
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--disable-background-timer-throttling',
      '--enable-unsafe-swiftshader',
      '--mute-audio',
      '--disable-backgrounding-occluded-windows',
      ...extra,
    ],
  })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    ...device,
  })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log('page', m.type(), m.text().slice(0, 420))
  })
  page.on('pageerror', (e) => console.error(e.stack))
  return { browser, page }
}
if (process.argv.includes('--check')) {
  const { page, browser } = await start()
  console.log(
    await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      return {
        webgl2: !!gl,
        gpu: gl && gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        maxTex: gl && gl.getParameter(gl.MAX_TEXTURE_SIZE),
      }
    }),
  )
  await browser.close()
}
