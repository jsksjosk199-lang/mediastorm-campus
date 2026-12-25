import { diameter, shotIn, lengths } from './ep-splice.js'
import { irisMarks } from './ep-move.js'
// These are fictional editorial notes triggered by the player's own work.
// The viewer can revisit the precise cut or go back to the original take.
export function notes(ep, d) {
  const b = shotIn(ep, d, 1),
    c = shotIn(ep, d, 2),
    [, macro, , end] = lengths(d)
  const fit = diameter(ep, d)
  const offset = Math.round(720 * fit.delta),
    size = Math.round(1440 * fit.scale)
  const cut =
    fit.oblique > 0.064
      ? '镜片和轮轴还有点斜。把镜片的出点往后移，航拍的入点往前拉。'
      : offset > 9
        ? '两个圆心在 720p 里差了约 ' + offset + ' 像素。回剪辑台，先叠起来看。'
        : size > 15
          ? '外圈直径差了约 ' + size + ' 像素。只放大小的那个圆，别动另一个。'
          : [
              '你把圆对上了。硬切的瞬间，视线留在中间，四周一下就换成了江景。',
              '这一闪像按了快门。拿掉闪白再放一遍，你能看清两个圆是怎么接上的。',
              '这六帧让我同时看到了镜片和轮轴。要更干脆的话，可以再试一次硬切。',
            ][d.join]
  let lens = irisMarks[b.stop]
  const cam =
    lens === 2.8
      ? '光圈拨在 f/2.8，正中间那一孔和轮轴的蓝色圆盘差不多大。'
      : '这次镜头停在 f/' + lens + '。外圈对好以后，试试用 f/2.8 再拍一条，看看里面那一圈。'
  const movement =
    d.cuts[2][1] < 72
      ? '轮缘还没全露出来，镜头就断了。出点放晚一点，给观众留点时间认出摩天轮。'
      : c.rig === 2
        ? '从高处打开这个景，先看到轮缘，再看到水面。下次试试正面拉远。'
        : c.day === 2
          ? '一开始只有轮轴的灯。等楼和水面都进来了，才知道这颗镜头有多大。'
          : '从轮轴拉到全景，眼睛会追着外圈走。夜里再来一次，看看灯串带不带得住视线。'
  const sound = !d.sound
    ? '这版留了静音。要听门打开那一下，重剪时把声音切回「现场」。'
    : end < 50
      ? '江上的风刚起来就结束了。给最后一镜多留一秒，收尾会更从容。'
      : d.sound === 2
        ? '近景版的机械声贴得很近。切到江面时，听听左右两边的风。'
        : '听一下从器材区切出去的地方。刚才能听清镜头的机械声，下一秒已经在江边了。'
  return [
    [4, cut],
    [2, macro < 42 ? '这一镜有点短。让大家先看见光圈动起来，再接到轮轴上。' : cam],
    [5, movement],
    [8, sound],
  ]
}
