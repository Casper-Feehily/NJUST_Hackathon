import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import {
  DRIVER_HEIGHT, PIN_REST_BOTTOM, PIN_X, SHEAR_Y, SPRING_START, TRAVEL, XrayDriverPin,
  XrayFrame, XrayLowerPin, XrayPinChannel, XrayShearLine, XraySpring,
} from './XrayArtwork'
import { LockFace } from './LockFace'
import './KeyDemo.css'

const INSERT_MS = 2800
const LIFT_MS = 4000
const TURN_MS = 2000
const TURN_AT_MS = 10000
const END_MS = 15000

const timeline = [
  [INSERT_MS, 'lifting'],
  [INSERT_MS + LIFT_MS, 'aligned'],
  [TURN_AT_MS, 'turning'],
  [TURN_AT_MS + TURN_MS, 'unlocked'],
  [END_MS, 'complete'],
] as const

const narration = {
  ready: ['找到蓝线', '蓝色虚线叫剪切线，是内锁芯和外壳的分界。现在，银色弹子横跨在这条线上。'],
  inserting: ['插入钥匙', '看钥匙齿进入锁芯，每个齿对应一组弹子。'],
  lifting: ['抬升弹子', '高低不同的钥匙齿托起金色下弹子，也带动银色上弹子。'],
  aligned: ['五组同时对齐', '交界都落在剪切线上。上弹子留在外壳，下弹子随锁芯转动。'],
  turning: ['施加扭矩', '扭矩是让物体转动的作用。剪切线上没有弹子挡住，扭动钥匙就能带动锁芯。'],
  unlocked: ['锁芯已解锁', '五组弹子对齐后，扭矩带动内锁芯转过了一个角度。'],
} as const

type Phase = keyof typeof narration | 'complete'
const narrationSteps = Object.entries(narration)

// Each tooth meets its pin at the same endpoint used by the experiment view.
const keyDrop = Math.max(...TRAVEL) + 4
const keyTeeth = PIN_X.map((x, index) => {
  const y = PIN_REST_BOTTOM - TRAVEL[index]
  return `L${x - 36} 405 L${x - 12} ${y} H${x + 12} L${x + 36} 405`
}).join(' ')

export function KeyDemo({ onStartExperiment, onComplete }: {
  onStartExperiment: () => void
  onComplete: () => void
}) {
  const id = useId()
  const [phase, setPhase] = useState<Phase>('ready')
  const [play, setPlay] = useState(0)
  const timers = useRef<number[]>([])
  const completion = useRef(onComplete)

  useEffect(() => {
    completion.current = onComplete
  }, [onComplete])

  const clearPlayback = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
  }, [])

  useEffect(() => clearPlayback, [clearPlayback])

  const playing = phase !== 'ready' && phase !== 'complete'
  const raised = phase !== 'ready' && phase !== 'inserting'
  const aligned = raised && phase !== 'lifting'
  const turning = phase === 'turning'
  const unlocked = phase === 'unlocked' || phase === 'complete'
  const narrationPhase = unlocked ? 'unlocked' : phase
  const narrationIndex = narrationSteps.findIndex(([step]) => step === narrationPhase)

  function startPlayback() {
    if (playing) return
    setPlay((current) => current + 1)
    setPhase('inserting')
    timers.current = timeline.map(([delay, nextPhase]) => window.setTimeout(() => {
      setPhase(nextPhase)
      if (nextPhase === 'complete') {
        timers.current = []
        completion.current()
      }
    }, delay))
  }

  function startExperiment() {
    clearPlayback()
    if (playing) setPhase('ready')
    onStartExperiment()
  }

  return (
    <main
      className="key-demo"
      aria-labelledby={`${id}-heading`}
      data-phase={phase}
      data-raised={raised}
      data-aligned={aligned}
      data-rotated={turning || unlocked}
      style={{
        '--key-demo-insert-time': `${INSERT_MS}ms`,
        '--key-demo-lift-time': `${LIFT_MS}ms`,
        '--key-demo-turn-time': `${TURN_MS}ms`,
        '--key-demo-key-drop': `${keyDrop}px`,
        '--key-demo-spring-origin': `${SPRING_START}px`,
      } as CSSProperties}
    >
      <div className="key-demo__layout">
        <header className="key-demo__intro">
          <div className="key-demo__intro-copy">
            <p>第 0 关 · 原理演示</p>
            <h1 id={`${id}-heading`}>钥匙为什么能转动锁芯？</h1>
            <p>{phase === 'complete' ? '五处接缝对齐，钥匙就能带动锁芯。你已经认识了这五列弹子。可它们各自待的孔，加工时可能稍微偏一点。这点差别，会让某一列比其他列更早碰到孔壁吗？' : '这段演示帮你认出锁芯能转的那一刻。点「插入钥匙」，盯住银色与金色的接缝：圆筒转动之前，五处接缝在哪里？'}</p>
          </div>
          <div className="key-demo__actions">
            <button type="button" className={phase === 'complete' ? 'secondary-button' : 'primary-button'} onClick={startPlayback} aria-disabled={playing}>
              {phase === 'complete' ? '重播演示' : playing ? '演示中…' : '插入钥匙'}
            </button>
            <button type="button" className={phase === 'complete' ? 'primary-button' : 'secondary-button'} onClick={startExperiment}>
              第 1 关 · 观察孔位整齐的锁 <span aria-hidden="true">→</span>
            </button>
          </div>
        </header>

        <div className="key-demo__views">
          <figure className="instrument-panel key-demo__view">
            <figcaption className="key-demo__caption">侧剖面 · 弹子与剪切线</figcaption>
            <svg className="key-demo__drawing" viewBox="-56 0 1056 522" aria-hidden="true">
              <XrayFrame>
                {PIN_X.map((x, index) => {
                  const rise = TRAVEL[index]
                  const jointY = SHEAR_Y + rise
                  const springEnd = jointY - DRIVER_HEIGHT - 8
                  return (
                    <g
                      key={x}
                      style={{
                        '--key-demo-rise': `${-rise}px`,
                        '--key-demo-pin-delay': `${LIFT_MS * (keyDrop - rise) / keyDrop}ms`,
                        '--key-demo-pin-time': `${LIFT_MS * rise / keyDrop}ms`,
                        '--key-demo-spring-scale': (springEnd - rise - SPRING_START) / (springEnd - SPRING_START),
                      } as CSSProperties}
                    >
                      <XrayPinChannel x={x} color="#55c8ff" />
                      <XraySpring x={x} endY={springEnd} className="key-demo__spring" />
                      <g className="key-demo__pin">
                        <XrayDriverPin x={x} bottom={jointY} color="#8fb5c5" />
                        <XrayLowerPin x={x} top={jointY} bottom={PIN_REST_BOTTOM} color="#dcb677" />
                      </g>
                    </g>
                  )
                })}
                <XrayShearLine dashed />
                <text x="54" y="105" className="key-demo__svg-label">外锁体</text>
                <text x="54" y="279" className="key-demo__svg-label">内锁芯</text>
              </XrayFrame>

              <g className="key-demo__key-slide" key={play}>
                <g className="key-demo__key-lift" fill="url(#keyMetal)" stroke="#ffda86" strokeWidth="1.6">
                  <path d={`M89 405H110${keyTeeth}H905L888 425H89Z`} />
                  <path d="M94 405H89a25 25 0 1 0 0 20h5Z M54 415a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z" fillRule="evenodd" />
                </g>
              </g>
            </svg>
            <div className="key-demo__legend">
              <span><i className="key-demo__silver" /> 上弹子</span>
              <span><i className="key-demo__gold" /> 下弹子</span>
              <span><i className="key-demo__blue" /> 剪切线</span>
            </div>
          </figure>

          <figure className="instrument-panel key-demo__view">
            <figcaption className="key-demo__caption">正视图 · 锁芯转动</figcaption>
            <svg className="key-demo__drawing" viewBox="0 0 240 246" aria-hidden="true">
              <LockFace plugClassName="key-demo__plug">
                <path className="key-demo__inserted" d="M117 98h6v16l-5 5v25h-4v-23l3-6Z" fill="#ffd47a" />
              </LockFace>
              <path className="key-demo__turn-arrow" d="M120 23a99 99 0 0 1 99 99m-7-10 7 10 7-10" />
            </svg>
            <p className="key-demo__plug-state" data-unlocked={unlocked}>
              {unlocked ? '已解锁' : turning ? '正在转动' : aligned ? '可以转动' : '锁芯被弹子卡住'}
            </p>
          </figure>
        </div>

        <ol className="key-demo__narration" role="list" aria-label="演示讲解" aria-live="polite" aria-relevant="additions">
          {narrationSteps.slice(narrationIndex, narrationIndex + 1).map(([step, [title, description]]) => (
            <li key={step} aria-current={step === narrationPhase ? 'step' : undefined}>
              <strong>{title}</strong>
              <span>{description}</span>
            </li>
          ))}
        </ol>

        <footer className="key-demo__footer">
          <p>接下来做一次对照：A 的孔位整齐，B 的孔位稍有偏差。用同样的方式轻转两把模型锁，在刚碰到孔壁时停下，数一数各有几列碰到了。两次的记录就是你判断的依据。</p>
        </footer>
      </div>
    </main>
  )
}
