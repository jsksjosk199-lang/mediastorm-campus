// Stage positions are authored in game units. They are not physical measurements.
export const lobbyX = -12.166
export const guests = [
  { id: 'tim', name: 'Tim', x: lobbyX - 0.882, yaw: 0.206, top: 21, sole: 1517, centre: 501, tall: 1.784 },
  {
    id: 'siwei',
    name: '李四维',
    x: lobbyX + 0.882,
    yaw: -0.218,
    top: 45,
    sole: 1741,
    centre: 406,
    tall: 1.746,
  },
]
export const pedestalZ = 4.026
export const floorTop = 0.094
export const partnerPins = guests.map((p, i) => ({
  action: 'portraitCall',
  name: '给' + (i ? '李四维' : ' Tim ') + '拍照',
  x: p.x,
  z: pedestalZ + 0.433,
  y: 0,
  icon: 'camera',
  id: 'lobby-' + p.id,
  camera: 2 - i,
}))
