import { T, canvas, texture, random, txt, cn } from './kit.js'
import { reflectDisplays } from './screen-reflection.js'

import { capTravel, mousePass } from './attention.js'
const clipCount = 3,
  frames = clipCount * 48
const light = '#cfdbdf',
  faint = '#92a4ae',
  red = '#ff553a',
  black = '#121317'
const pad = (n) => String(n).padStart(2, '0')
function workspace(ctx, sheet) {
  const g = ctx,
    rng = random(1206)
  const box = (x, y, w, h, col) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  const label = (text, x, y, size = 13, color = light, w) =>
    txt(g, text, x, y, size, color, 'left', cn, 500, w)
  const still = (i, x, y, w, h) => {
    if (sheet?.naturalWidth)
      g.drawImage(sheet, (i % 5) * 288, Math.floor(i / 5) * 162, 288, 162, x, y, w, h)
    else box(x, y, w, h, '#535456')
  }
  box(0, 0, 1280, 720, black)
  box(0, 0, 1280, 30, '#292c32')
  label('开机日    /    粗剪    /    05 楼  ·  EDIT 04', 15, 15, 14, '#e8eeee')
  label('媒体           整理           剪辑           调色           声音           交付', 411, 15)
  box(552, 27, 49, 2, red)
  label('24 fps      3840 × 2160', 1103, 15)
  // Card rolls and bins.
  box(0, 33, 170, 637, '#292c33')
  box(173, 33, 307, 324, '#20232a')
  box(0, 33, 480, 29, '#30343a')
  label('素材库', 14, 48)
  label('精选   /   B 卷', 187, 48)
  for (let i = 0; i < 8; i++) {
    const y = 80 + 28 * i
    if (i === 3) box(0, y - 12, 170, 25, '#434d5a')
    const color = ['#deb768', '#729396', '#86baf1', '#93b7c4'][i % 4]
    box(16, y - 5, 13, 9, color)
    box(16, y - 7, 8, 2, color)
    label(
      [
        '开机日',
        '  好条',
        '  01   主楼',
        '  02   器材区',
        '  03   5 号楼',
        '  04   3 号楼',
        '同期声',
        '代理文件',
      ][i],
      39,
      y,
      13,
    )
  }
  label('收藏夹', 14, 487)
  for (let i = 0; i < 4; i++) {
    box(16, 507 + 24 * i, 6, 6, ['#f45964', '#fea94c', '#94bced', '#96d59f'][i])
    label(['主机位', '航拍', 'B 机', '声音'][i], 36, 510 + 24 * i, 12, faint)
  }
  const shots = [0, 4, 3, 35, 2, 17, 11, 16, 7, 33, 13, 9]
  for (const [i, k] of shots.entries()) {
    const x = 184 + (i % 3) * 98,
      y = 78 + Math.floor(i / 3) * 69
    if (i === 2) box(x - 2, y - 2, 89, 52, '#f3b674')
    still(k, x, y, 85, 48)
    label('B00' + (i + 11) + '.mov', x + 4, y + 56, 11)
  }
  box(483, 33, 797, 324, '#0e1013')
  box(483, 33, 797, 29, '#30343a')
  label('源   •   A002_012', 503, 48)
  label('序列   /   影视飓风 · 开机日', 897, 48)
  still(17, 493, 96, 376, 211)
  for (const x of [493, 892]) {
    box(x, 326, 375, 1, '#8e969e')
    box(x + 194, 323, 3, 7, red)
    label('◀           Ⅱ           ▶', x + 124, 342, 13)
  }
  box(173, 360, 1107, 34, '#353841')
  label('园区漫游  04  ×', 187, 377, 15)
  label('01:00:06:00', 1165, 377, 14)
  box(173, 397, 1023, 273, '#24272f')
  // Each of the three 48-frame video clips uses the same mapping as the preview.
  for (let n = 0; n <= 24; n++) {
    const x = 267 + 38 * n
    box(x, 413, n % 4 ? 1 : 2, n % 4 ? 5 : 10, '#a9b0b4')
    if (n % 4 === 0) label('00:' + pad(n / 4), x - 13, 405, 11)
    box(x, 421, 1, 244, n % 4 ? '#2c3139' : '#42474f')
  }
  const tracks = [
    [
      'V3',
      '#ad70aa',
      [
        [3, 4],
        [18, 4],
      ],
    ],
    [
      'V2',
      '#76accc',
      [
        [2, 3],
        [7, 3],
        [15, 3],
        [21, 2],
      ],
    ],
    [
      'V1',
      '#8198d8',
      [
        [0, 8],
        [8, 8],
        [16, 8],
      ],
    ],
    [
      'A1',
      '#4ea999',
      [
        [0, 5],
        [5, 9],
        [14, 7],
        [21, 3],
      ],
    ],
    [
      'A2',
      '#70b384',
      [
        [1, 7],
        [8, 5],
        [13, 4],
        [17, 7],
      ],
    ],
    [
      'A3',
      '#3f998c',
      [
        [0, 12],
        [12, 12],
      ],
    ],
  ]
  for (const [j, [code, c, items]] of tracks.entries()) {
    const y = 432 + j * 38 + (j > 2 ? 6 : 0)
    box(173, y, 94, 36, '#343a41')
    box(180, y + 5, 26, 23, c)
    label(code, 184, y + 16, 13, black)
    label(j > 2 ? 'M    S' : '◉    ◇', 217, y + 17, 12)
    box(267, y + 35, 914, 1, '#444954')
    for (const [i, [s, d]] of items.entries()) {
      const x = 267 + s * 38,
        w = d * 38 - 2
      box(x, y, w, 34, c)
      box(x, y, w, 2, '#c1d5dc77')
      if (j <= 2) {
        if (j === 2) still([0, 3, 35][i], x + 1, y + 2, 53, 30)
        label(
          j === 0 ? '开机日' : j === 1 ? '调整层 0' + i : 'A00' + (i + 1) + '_01' + (i + 3) + '.MOV',
          x + (j === 2 ? 59 : 5),
          y + 14,
          12,
          black,
        )
      } else {
        for (let u = 3; u < w - 2; u += 2) {
          const v = (0.2 + 0.8 * rng()) * (0.5 + 0.5 * Math.sin(u * 0.083 + 32 * i) ** 2)
          const t = (j === 3 ? 12 : 8) * v
          box(x + u, y + 18 - t, 1.45, 2 * t, '#234f51')
        }
        box(x + 1, y + 17, w - 2, 0.9, '#a5ecd8')
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = 1212 + i * 19
    for (let j = 0; j < 42; j++)
      box(x, 647 - j * 5, 15, 4, j < 28 ? '#60a980' : j < 36 ? '#e3bd66' : '#ce594c')
    label('0' + (i + 1), x - 1, 664, 11)
  }
  box(0, 673, 1280, 47, '#191c22')
  for (let i = 0; i < 7; i++) {
    const x = 312 + i * 112
    box(x, 688, 14, 14, i === 2 ? '#d88657' : '#7a838e')
    label(['导入', '挑选', '剪辑', '合成', '调色', '混音', '导出'][i], x + 22, 696, 13)
  }
  label('SSD    2.4 TB', 16, 697)
  label('EDIT · 04', 1182, 697)
}
const vertex = `
 varying vec2 pos;
 varying vec3 facing;
 varying vec3 ray;
 void main(){
   vec4 view = modelViewMatrix * vec4(position,1.);
   gl_Position = projectionMatrix * view;
   facing=normalMatrix*normal;
   ray=-view.xyz;
   pos=vec2(uv.x,1.-uv.y);
 }
`
// The two LCDs and their reflections must use the same playback clock,
// pointer, footage, chosen photo and preview functions.
const monitor = `
 uniform sampler2D slate;
 uniform sampler2D panels;
 uniform sampler2D rush;
 uniform sampler2D clip;
 uniform float frame;
 uniform float sheetReady;
 uniform float stopped;
 uniform float insert;
 uniform vec4 pointer;
 vec3 image(vec2 p) {
   vec2 q=clamp(p,.005,.995);
   vec2 tile=vec2(mod(frame,12.),floor(frame/12.));
   if(sheetReady<.5){
     float stage=frame<48.?0.:(frame<96.?3.:35.);
     tile=vec2(mod(stage,5.),floor(stage/5.));
     q=(tile+q)/vec2(5.,8.);
   }else q=(tile+q)/12.;
   vec3 recorded=texture2D(rush,vec2(q.x,1.-q.y)).rgb;
   return insert>.5?texture2D(clip,vec2(clamp(p.x,.001,.999),clamp(1.-p.y,.001,.999))).rgb:recorded;
 }
 float stripe(float p,float d,float w){
    float width=max(fwidth(p),.4);
    return clamp((w*.5+width*.5-abs(p-d))/width,0.,1.);
 }
 vec3 displayPixel(vec2 pos,float rightPanel){
   vec2 p=pos*vec2(1280.,720.);
   vec3 col;
   vec3 amber=vec3(1.,.253,.078);
   if(rightPanel>.5){
     col=image(pos);
   }else{
     col=texture2D(panels,vec2(pos.x,1.-pos.y)).rgb;
     if(p.x>=892.&&p.x<1268.&&p.y>=96.&&p.y<307.5)
       col=image((p-vec2(892.,96.))/vec2(376.,211.5));
     if(p.x>=928.&&p.x<1133.&&p.y>=360.&&p.y<394.)
       col=texture2D(slate,vec2((p.x-928.)/205.,1.-(p.y-360.)/34.)).rgb;
     if(p.x>=267.&&p.y>420.&&p.y<670.){
       float play=267.+frame*(912./144.);
       float cursor=stripe(p.x,play,3.);
       if(p.y<435.&&abs(p.x-play)<(435.-p.y)*.75)cursor=1.;
       col=mix(col,stopped>.5?vec3(1.,.54,.127):vec3(1.,.057,.013),cursor);
     }
     if(p.x>=1211.&&p.x<1253.&&p.y<652.&&p.y>426.){
       float level=stopped>.5?0.:128.+42.*sin(frame*.463+step(1230.,p.x)) + 21.*cos(frame*1.812);
       if(p.y<648.-level)col*=.106;
     }
     if(pointer.z>.5){
       vec2 rect=abs(p-vec2(722.,525.))-vec2(149.,15.);
       float edge=max(rect.x,rect.y);
       col=mix(col,vec3(.98,.83,.32),1.-smoothstep(1.25,2.9,abs(edge)));
     }
     // A dark keyline keeps the cursor legible over stills and pale bins.
     vec2 tip=(p-pointer.xy)/(1.32-.114*pointer.w);
     float arrow=max(max(-tip.x,tip.x-.813*tip.y),tip.y-14.+.206*tip.x);
     float stem=max(abs(tip.x-.376*tip.y)-1.67,abs(tip.y-14.)-6.);
     float shape=min(arrow,stem);
     col=mix(col,mix(vec3(.967),vec3(.019),smoothstep(-.83,.67,shape)),1.-smoothstep(.61,2.14,shape));
     if(p.x>1144.&&p.x<1154.&&p.y>371.&&p.y<383.)col=stopped>.5?amber:vec3(.07,.86,.47);
   }
   return col;
 }
`
const fragment = `
 varying vec2 pos;
 varying vec3 facing;
 varying vec3 ray;
 uniform float rightPanel;
 ${monitor}
 void main(){
   vec3 col=displayPixel(pos,rightPanel);
   vec3 n=normalize(facing),v=normalize(ray);
   vec3 r=reflect(-v,n);
   float fres=pow(clamp(1.-dot(n,v),0.,1.),3.);
   float wash=.014+.055*fres;
   float strip=smoothstep(.57,.987,dot(r,normalize(vec3(.44,.72,.75))));
   float rim=1.-smoothstep(.0,.018,min(min(pos.x,1.-pos.x),min(pos.y,1.-pos.y)));
   col=mix(col,vec3(.63,.75,.83),wash+strip*.072);
   col*=1.-.046*rim;
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }
`
function liveMap(image) {
  const tex = new T.Texture(image)
  tex.colorSpace = T.SRGBColorSpace
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = !!image?.width
  return tex
}
export function cuttingScreens(W) {
  const sheet = document.getElementById?.('tourSheet')
  const proxy = document.getElementById?.('editTakes')
  let luminance = null
  const edit = canvas(1280, 720)
  const layout = texture(edit)
  const slate = canvas(272, 45)
  const tc = liveMap(slate)
  let item = liveMap(null)
  const shared = {
    panels: { value: layout },
    slate: { value: tc },
    rush: { value: liveMap(null) },
    clip: { value: item },
    frame: { value: 0 },
    sheetReady: { value: 0 },
    stopped: { value: 0 },
    insert: { value: 0 },
    pointer: { value: new T.Vector4(897, 445, 0, 0) },
  }
  const screens = [0, 1].map(
    (i) =>
      new T.ShaderMaterial({
        uniforms: { ...shared, rightPanel: { value: i } },
        vertexShader: vertex,
        fragmentShader: fragment,
        toneMapped: false,
      }),
  )
  let lastFrame = -1,
    wasStill = false,
    ready = false
  const draw = (frame, hold) => {
    shared.frame.value = frame
    shared.stopped.value = hold ? 1 : 0
    if (frame === lastFrame && hold === wasStill) return
    lastFrame = frame
    wasStill = hold
    const g = slate.getContext('2d')
    g.fillStyle = '#353841'
    g.fillRect(0, 0, 272, 45)
    const msg = '01:00:' + pad(Math.floor(frame / 24)) + ':' + pad(frame % 24)
    txt(
      g,
      (hold ? 'Ⅱ ' : '▶ ') + msg,
      135,
      23,
      28,
      hold ? '#ffcc8a' : '#d7edf4',
      'center',
      'Consolas,monospace',
      700,
    )
    tc.needsUpdate = true
  }
  const boot = () => {
    workspace(edit.getContext('2d'), sheet)
    layout.needsUpdate = true
    if (!sheet?.naturalWidth) return
    const rush = shared.rush.value
    rush.image = sheet
    rush.needsUpdate = true
    ready = true
  }
  boot()
  draw(0, false)
  // Decode the six seconds of footage only on the first visit.
  const load = () => {
    if (!proxy?.dataset.src) return
    proxy.onload = () => {
      if (proxy.naturalWidth < 240) return
      const c = canvas(12, 12, (g, w, h) => {
        g.imageSmoothingQuality = 'high'
        g.drawImage(proxy, 0, 0, w, h)
      })
      luminance = c.getContext('2d').getImageData(0, 0, 12, 12).data
      shared.rush.value.dispose()
      shared.rush.value = liveMap(proxy)
      shared.sheetReady.value = 1
      W.bayReady = true
    }
    proxy.src = proxy.dataset.src
    delete proxy.dataset.src
  }
  let last = null
  const route = {}
  W.updateBay = (G) => {
    const point = G.camera.position
    if (point.x < 21 || point.z > -8.77 || point.z < -16.51 || point.y > 4.57) return
    if (!ready && sheet?.naturalWidth) boot()
    load()
    const person = G.population.seated[12]
    const info = person?.take
    const motion = info?.mouse || mousePass((G.t * 24) % 144, route)
    W.nudgeMouse?.(motion)
    shared.pointer.value.set(motion.cursorX, motion.cursorY, motion.selected ? 1 : 0, motion.click)
    if (W.spaceKey) W.spaceKey.position.y = W.spaceKey.userData.high - capTravel(info?.press || 0)
    const frame = info ? info.frame : Math.floor(G.t * 24) % frames
    const clip = G.relay?.clip ?? info?.clip
    if (clip !== last) {
      last = clip
      // WebGL2 texture storage is immutable. The roll, saved still and live
      // screen can have three different resolutions, including after a turn.
      if (!last || (item.image && (last.width !== item.image.width || last.height !== item.image.height))) {
        item.dispose()
        shared.clip.value = item = liveMap(last)
      } else {
        item.image = last
        item.needsUpdate = true
      }
      shared.insert.value = last ? 1 : 0
    }
    const light = W.lighting?.uniforms?.editLamp?.value
    if (light) {
      if (luminance && !last) {
        const offset = 4 * frame
        light.set(
          0.075 + 0.43 * (luminance[offset] / 255) ** 2,
          0.084 + 0.475 * (luminance[offset + 1] / 255) ** 2,
          0.106 + 0.57 * (luminance[offset + 2] / 255) ** 2,
        )
      } else light.set(0.194, 0.219, 0.264)
    }
    draw(frame, !!info?.hold)
  }
  W.lightGlasses = (editor) =>
    reflectDisplays(
      editor,
      monitor,
      shared,
      screens.map((s) => s.userData.panelSpace),
    )
  return screens
}
