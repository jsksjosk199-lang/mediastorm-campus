// A four-issue, fictional production slate. Numbers are tokens, never RMB.
// Public work inspired the division of responsibilities, not the decisions.
export const partners = [
  null,
  {
    name: 'Tim',
    role: '创始人 · 内容',
    key: 7,
    glass: 35,
    home: 'lin',
    pitch: '定选题，调剧组，拍板成片。',
  },
  {
    name: '李四维',
    role: '合伙人 · 商务',
    key: 8,
    glass: 70,
    home: 'he',
    pitch: '谈合作，控变更，盯住回款。',
  },
]
export const slate = [
  {
    name: '两条滑梯，谁先到？',
    place: '主楼 · 中庭',
    brief: '把同一栋楼里的两条滑梯拍清楚。观众得先看懂，起点到底差多远。',
    question: '先给观众看什么？',
    ideas: ['站在落点往上看', '从连桥交代两条路线', '从两个起点分别开拍'],
    shots: [19, 3, 39, 40, 17],
    customer: '运动相机团队',
    ask: '片尾留一个竖屏版，手机上要看得清落差。',
    change: '对方又想要一张从楼上俯拍的封面。',
    hook: '从二楼向下看，可以把落点和扶手一起交代。',
    detail: '连桥下的滑道',
  },
  {
    name: '一件外套，从哪儿开始？',
    place: '5 号楼 · 产品部',
    brief: '同一件外套要过样衣间和产品部。起头选哪里，决定今天得跑几个楼层。',
    question: '从产品部，还是从试穿开始？',
    ideas: ['树下讲清设计思路', '先看挂在墙上的样衣', '把打样桌和试衣间接起来'],
    shots: [8, 38, 34, 38, 7],
    customer: '面料工作室',
    ask: '除了横版，还得有一张能放进竖屏橱窗的画面。',
    change: '对方想把一楼的展车也放进封面。',
    hook: '试穿和产品展示需要两处机位。',
    detail: '试衣间',
  },
  {
    name: '剪完这条，去哪吃饭？',
    place: '3 号楼 · 客厅与餐区',
    brief: '用一个午休拍出三号楼。剪辑刚结束，厨房准备收餐，能留给拍摄的时间很短。',
    question: '中午这一小时跟着谁走？',
    ideas: ['从下沉客厅开始', '先把热菜拍下来', '从餐桌拍到楼上的球台'],
    shots: [10, 25, 22, 27, 24],
    customer: '便携补光灯团队',
    ask: '要一张竖图，展示坐下以后看见的场景。',
    change: '客户想补一张窗边餐桌，让光线更明显。',
    hook: '餐桌是午后的自然光，和二楼的顶灯不同。',
    detail: '餐区',
  },
  {
    name: '拍摄结束后，镜头去哪了？',
    place: '主楼器材区 · 5 号楼剪辑室',
    brief: '本季收官。交代一支镜头从归还、入库到素材进剪辑室的最后一段路。',
    question: '从刻度，还是从一整面器材墙讲起？',
    ideas: ['只拍镜身刻度', '从镜头柜找到那一支', '器材区和剪辑室两地接力'],
    shots: [36, 4, 12, 15, 29],
    customer: '器材租赁团队',
    ask: '要竖版封面，器材得看得出轮廓。',
    change: '追加一张旧手机架，做成设备演进的封面。',
    hook: '定焦镜头靠得很近，先让刻度落在框里。',
    detail: '器材架',
  },
]
export const actions = {
  pitch: [1, 'lin', '定选题', 'clap', '林渡', '中庭'],
  deal: [2, 'he', '谈合作', 'notebook', '阿禾', '主楼门口'],
  crew: [1, 'gao', '排剧组', 'role', '老高', '器材区'],
  shoot: [1, '', '现场拍摄', 'camera', '片场', ''],
  change: [2, 'ke', '谈追加', 'talk', '可乐', '5 号楼前厅'],
  cut: [1, 'qiu', '看样片', 'film', '秋秋', '剪辑室'],
  settle: [2, 'he', '验收回款', 'check', '阿禾', '主楼门口'],
  report: [0, '', '看账本', 'notebook', '收工', ''],
}
export const dayJobs = ['pitch', 'deal', 'crew', 'shoot', 'change', 'cut', 'settle', 'report']
export const packages = ['现有设备', '双机小组', '灯光和录音']
export const contracts = ['自主出品', '片尾合作', '横竖双版']
export const upgrades = [
  ['自有机组', 9, '以后叫双机小组少花 4 点，少用 1 小时。'],
  ['剪辑工作站', 8, '每次定剪少用 1 小时，做精剪再省 2 点。'],
  ['轮休排班', 7, '每期开工时，额外恢复 12 点精力。'],
]
export const eventNames = [...dayJobs, 'invest', 'next', 'time', 'editorial', 'operations']
export const bill = (c) => slate[c.day]
export const pending = (c) => c.frames.find((f) => !f.photo)
export function duties(c) {
  if (c.result) return ['report']
  if (c.pitch == null || c.deal == null)
    return [c.pitch == null ? 'pitch' : null, c.deal == null ? 'deal' : null].filter(Boolean)
  if (c.team == null) return ['crew']
  if (pending(c)) return ['shoot']
  if (c.change == null) return ['change']
  if (c.cut == null) return ['cut']
  return ['settle']
}
export function duty(c, role) {
  const steps = duties(c)
  return steps.find((k) => actions[k][0] === role) || steps[0]
}
export const nextLead = (c, role) => actions[duty(c, role)][0] || role
export const slotName = (f) => (f ? (f.tall ? '竖版' : '横版') + ' · ' + f.why : '')
export const timeLabel = (n) =>
  (8 + n < 24 ? String(8 + n).padStart(2, '0') : '次日 ' + String(n - 16).padStart(2, '0')) + ':00'
export const signed = (n) => (n > 0 ? '+' : '') + n
export const late = (c) => Math.max(0, c.hours - c.due)
export const endOfSeason = (c) => c.day === slate.length - 1 || c.funds < 0 || c.energy <= 0
export function describeJob(c, job) {
  const b = bill(c)
  switch (job) {
    case 'pitch':
      return b.question
    case 'deal':
      return b.customer + '想要一份制作方案。' + b.ask
    case 'crew':
      return c.frames.length + ' 个镜头，' + timeLabel(c.due) + ' 前交片。谁跟组？'
    case 'shoot':
      return slotName(pending(c))
    case 'change':
      return c.deal === 0 ? '没有外部客户，手里还有一张没拍的备选镜头。' : b.change
    case 'cut':
      return '镜头都到齐了。要给剪辑室留多少时间？'
    case 'settle':
      return c.deal === 0
        ? '自制片做完了，接下来怎么安排发行？'
        : '片子通过验收。要快速到账，还是把尾款留到下次开工？'
    default:
      return c.result?.name || ''
  }
}
