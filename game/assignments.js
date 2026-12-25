// Every number is the one printed on the existing 40-shot location index.
// These exercises are written for the game. No dialogue or real-world roles are inferred.
import { assignments as roadShots } from './roadbook.js'
export const assignments = [
  {
    title: '从进门到开拍',
    lead: '把地点、工具和结果连成一段。先交代在哪里，再切到手边的细节。',
    shots: [
      [1, null, '开场', '站在水院看主楼，让连廊指向入口。'],
      [36, null, '特写', '让刻度合焦，留一点镜身的反光。'],
      [15, null, '收尾', '拉开景别，停在剪辑室的屏幕前。'],
    ],
  },
  {
    title: '光走过的三个房间',
    lead: '从上午拍到夜里。换三个地方，把同一天的光接起来。',
    shots: [
      [8, 0, '晴日', '让天窗和树冠一起入镜。'],
      [24, 1, '黄昏', '从窗边往里拍，找一找桌面上的暖光。'],
      [10, 2, '夜景', '留在客厅里，用放映墙收尾。'],
    ],
  },
]
export const fitsAssignment = (photo, [number, day]) =>
  photo?.scout === number - 1 && (day === null || photo.day === day)

export function assignedShots(assignment, album) {
  return assignment.shots.map((shot) => album.find((p) => fitsAssignment(p, shot)))
}
export function assignmentTitle(ids, album) {
  if (ids?.length !== 3) return ''
  const pics = ids.map((id) => album.find((p) => p.id === id))
  if (pics.every((p, i) => p?.rig === 5 && p.gala === i)) return '天鲸夜航'
  if (pics.every((p, i) => p?.take && p.unit === roadShots[i].zone && p.rig === roadShots[i].mode))
    return '江岸追光'
  return assignments.find((row) => row.shots.every((shot, i) => fitsAssignment(pics[i], shot)))?.title || ''
}
