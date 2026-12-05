import { TORQUE_FLOOR } from '../core/lock'

export const LEARNING_GUIDES = {
  deadlock: {
    title: '五组弹子同时卡住了',
    description: '在 0 μm 的模型里，五组弹子同时顶住锁芯，没有哪一组能先到达蓝色剪切线。看看加入一点加工误差后，受力顺序会怎样变化。',
  },
  set: {
    title: '就位后，为什么松手也不会掉？',
    description: '咔哒！微小的错位让锁芯转出了一道台阶，上弹子被稳稳托住了，所以松手也不会掉。',
  },
  overset: {
    title: '顶过头了，锁芯被卡住',
    description: `金色下弹子跨过了剪切线把锁芯卡死了——把扭矩拉到 ${TORQUE_FLOOR}% 以下让它掉下来重来。`,
  },
  falseSet: {
    title: '锁芯转了一点，锁还没开',
    description: '工字弹子的细腰卡在剪切线上，锁芯暂时转到 4°。再向上顶时，留意右侧的锁孔端面：锁芯会倒转，把扳手往回推。',
  },
} as const

export type LearningGuide = keyof typeof LEARNING_GUIDES
