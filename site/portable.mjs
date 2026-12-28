// Reuse the published guide. Offline builds contain no remote subresources.
// A video is optional and can be placed beside both guides (see README).
import fs from 'node:fs'
import assert from 'node:assert/strict'
const root = new URL('../docs/guide/', import.meta.url)
const out = new URL('../dist/', import.meta.url)
fs.mkdirSync(out, { recursive: true })
const read = (name) => fs.readFileSync(new URL(name, root), 'utf8')
const pic = (name, type = 'jpeg') =>
  'data:image/' + type + ';base64,' + fs.readFileSync(new URL(name, root)).toString('base64')
const game = './影视飓风·开机日.html'
const movie = './开机日-实机演示.mp4'
const zh = '开机日-试玩指南.html'
const en = 'Open-Film-Campus-Guide.html'
const download = 'https://github.com/jsksjosk199-lang/mediastorm-campus/releases/latest/download/'
const cover = pic('cover.webp', 'webp')
const sheet = pic('sheet.jpg')
const css = read('guide.css').replace('url(tour.webp)', 'url(' + pic('tour.webp', 'webp') + ')')
const js = read('player.js').replaceAll('../#spot-', game + '#spot-')
assert(!js.includes('</script') && !css.includes('</style'))
for (const [src, name] of [
  ['index.html', zh],
  ['en.html', en],
]) {
  const source = read(src)
  const html = source
    .replace(/<link rel="(?:canonical|alternate)"[^>]+>/g, '')
    .replace(/<meta (?:property="og:|name="twitter:)[^>]+>/g, '')
    .replace(/<script type="application\/ld\+json">[^<]+<\/script>/g, '')
    .replace('href="mark.svg"', 'href="' + pic('mark.svg', 'svg+xml') + '"')
    .replace('<link rel="stylesheet" href="guide.css">', () => '<style>' + css + '</style>')
    .replace('<script src="player.js" defer></script>', '')
    .replace('</body>', () => '<script>' + js + '</script>\n</body>')
    .replaceAll('"cover.webp"', '"' + cover + '"')
    .replaceAll('src="sheet.jpg"', 'src="' + sheet + '"')
    .replace(
      'href="sheet.jpg" target="_blank" rel="noopener"',
      'href="' + sheet + '" download="开机日-勘景本示例.jpg"',
    )
    .replace('src="portrait.jpg"', 'src="' + pic('portrait.jpg') + '"')
    .replace('src="wall.jpg"', 'src="' + pic('wall.jpg') + '"')
    .replace('href="index.html"', 'href="./' + zh + '"')
    .replace('href="en.html"', 'href="./' + en + '"')
    .replaceAll('href="../iris/"', 'href="./开机日-对照室.html"')
    .replaceAll('href="../turn/', 'href="./开机日-选景单.html')
    .replaceAll('href="../interview/', 'href="./开机日-访谈试镜.html')
    .replaceAll('href="../', 'href="' + game)
    .replaceAll(download + 'open-film-campus.html', game)
    .replaceAll(download + 'open-film-campus-demo.mp4', movie)
    .replace('未能直接播放。请尝试', '请把「开机日-实机演示.mp4」放在指南旁，或直接打开')
    .replace(
      'Playback unavailable. Try the ',
      'Keep 开机日-实机演示.mp4 next to the guide. You can also open the ',
    )
    .replace('下载 MP4', '本地 MP4')
    .replace('MP4 download', 'local MP4')
    .replace('游戏运行在浏览器里。', '游戏运行在浏览器里。请完整解压后打开，外部链接需联网。')
    .replace(
      'A WebGL 2 browser is required.',
      'Extract all files before playing in a WebGL 2 browser. Only external links require internet.',
    )
  assert.ok(html.includes('href="./开机日-对照室.html"'))
  assert.ok(html.includes('href="./开机日-选景单.html"'))
  assert.ok(html.includes('href="./开机日-选景单.html#look-0_1580"'))
  assert.ok(html.includes('href="./开机日-访谈试镜.html#sofa-wide-1"'))
  assert.ok(html.includes('href="./开机日-访谈试镜.html#bar-wide-1"'))
  assert.ok(html.includes(game + '#spot-39') && html.includes(game + '#scout-7'))
  for (const key of [
    'match',
    'seat',
    'frame',
    'iris',
    'episode',
    'drive',
    'river',
    'show',
    'phone-3',
    'point-3',
    'compare-1',
    'compare-2',
    'compare-3',
    'tim',
    'siwei',
  ])
    assert.ok(html.includes(game + '#' + key))
  assert.ok(html.includes('data-url="' + movie + '"'))
  assert.ok(!/\b(?:src|poster)="(?!data:)/.test(html))
  assert.ok(!html.includes('../#spot-') && !html.includes('href="../'))
  assert.ok(html.includes('id="captions"') && html.includes('data-pick='))
  fs.writeFileSync(new URL(name, out), html)
  console.log(name, Buffer.byteLength(html))
}
