export interface StageMeta {
  id: number
  code: string
  title: string
  english: string
  badge: string
  short: string
  color: string
}

export const STAGES: StageMeta[] = [
  {
    id: 0,
    code: '00',
    title: '认识锁芯',
    english: 'KEY DEMO',
    badge: '15 秒演示',
    short: '观察钥匙如何同时对齐五组弹子',
    color: '#55ddff',
  },
  {
    id: 1,
    code: '01',
    title: '理想国悖论',
    english: 'PERFECT SYMMETRY',
    badge: '0 μm',
    short: '完美锁为什么反而无法逐个击破',
    color: '#55ddff',
  },
  {
    id: 2,
    code: '02',
    title: '制造偏差',
    english: 'REAL TOLERANCE',
    badge: '30 μm 示意档',
    short: '观察微米级错位如何改变接触先后',
    color: '#ffc857',
  },
  {
    id: 3,
    code: '03',
    title: '工程师沙盒',
    english: 'ENGINEER SANDBOX',
    badge: '5–80 μm',
    short: '调节机床精度，加入工字弹子反制',
    color: '#a98cff',
  },
  {
    id: 4,
    code: '04',
    title: '关闭 X 光',
    english: 'BLIND PROBE',
    badge: 'AUDIO',
    short: '只靠阻力与声音复现你学到的规律',
    color: '#4cf0ae',
  },
]

export const PIN_ORDER = [3, 1, 5, 2, 4]

export function signedMicrons(value: number): string {
  if (value === 0) return '0 μm'
  return `${value > 0 ? '+' : ''}${value} μm`
}

export const PIN_STATE_LABEL: Record<string, string> = {
  loose: '松动',
  binding: '受力咬死',
  set: '就位锁定',
  overset: '顶过头',
  falseSet: '假开启',
  jammed: '过载锁死',
}

export function stateColor(state: string): string {
  switch (state) {
    case 'binding':
      return '#ff8a45'
    case 'set':
      return '#4cf0ae'
    case 'overset':
      return '#ffc857'
    case 'falseSet':
      return '#a98cff'
    case 'jammed':
      return '#8d5cff'
    default:
      return '#55c8ff'
  }
}
