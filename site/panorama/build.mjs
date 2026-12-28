// Build the hosted and portable selection sheets using the same panorama.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { assemble } from './assemble.mjs'
const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../..')
export const sofa = '#space-lounge-f00_-18578_-390_39065_15708_1580'
export async function writeRoom() {
  const image = fs.readFileSync(path.join(here, 'salon.webp'))
  const page = {}
  for (const hosted of [true, false]) {
    const { output } = await assemble({ slug: sofa, image, hosted })
    const suffix = hosted ? 'docs/turn/index.html' : 'dist/开机日-选景单.html'
    const target = path.join(repo, suffix)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, output)
    page[suffix] = Buffer.byteLength(output)
  }
  console.log('Same position, two backgrounds', page)
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await writeRoom()
