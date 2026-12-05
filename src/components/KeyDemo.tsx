import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import {
  DRIVER_HEIGHT, PIN_REST_BOTTOM, PIN_X, SHEAR_Y, SPRING_START, TRAVEL, XrayDriverPin,
  XrayFrame, XrayLowerPin, XrayPinChannel, XrayShearLine, XraySpring,
} from './XrayArtwork'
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
  ready: ['等待插入钥匙', '银色上弹子跨过蓝色剪切线，卡住了锁芯。'],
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
            <p>从侧面看五组弹子怎样对齐，再从正面看锁芯怎样转动。</p>
          </div>
          <div className="key-demo__actions">
            <button type="button" className={phase === 'complete' ? 'secondary-button' : 'primary-button'} onClick={startPlayback} aria-disabled={playing}>
              {phase === 'complete' ? '重播演示' : '插入钥匙'}
            </button>
            <button type="button" className={phase === 'complete' ? 'primary-button' : 'secondary-button'} onClick={startExperiment}>
              进入第 1 关 <span aria-hidden="true">→</span>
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
              <circle cx="120" cy="122" r="85" fill="#0b1c28" stroke="#315769" strokeWidth="2" />
              <circle cx="120" cy="122" r="65" fill="#040a12" stroke="#416274" />
              <path d="M120 43v11m79 68h-11m-68 79v-11m-79-68h11" stroke="#7296a8" strokeWidth="2" />
              <g className="key-demo__plug">
                <circle cx="120" cy="122" r="58" fill="#15354a" stroke="#6bacc4" strokeWidth="2" />
                <path d="M120 70v10" stroke="#d3f5ff" strokeWidth="3" strokeLinecap="round" />
                <path d="M113 94h14v22l-5 5v27h-12v-28l3-6Z" fill="#050c13" stroke="#7eaabd" strokeWidth="1.5" />
                <path className="key-demo__inserted" d="M117 98h6v16l-5 5v25h-4v-23l3-6Z" fill="#ffd47a" />
              </g>
              <path className="key-demo__turn-arrow" d="M120 23a99 99 0 0 1 99 99m-7-10 7 10 7-10" />
            </svg>
            <p className="key-demo__plug-state" data-unlocked={unlocked}>
              {unlocked ? '已解锁' : turning ? '正在转动' : aligned ? '可以转动' : '锁芯被弹子卡住'}
            </p>
          </figure>
        </div>

        <ol className="key-demo__narration" role="list" aria-label="演示讲解" aria-live="polite" aria-relevant="additions">
          {narrationSteps.slice(0, narrationIndex + 1).map(([step, [title, description]]) => (
            <li key={step} aria-current={step === narrationPhase ? 'step' : undefined}>
              <strong>{title}</strong>
              <span>{description}</span>
            </li>
          ))}
        </ol>

        <footer className="key-demo__footer">
          <p>有钥匙时，5 组弹子同时对齐；没钥匙时，我们只能用一根探针每次顶 1 根——怎么让顶好的弹子不掉下来？</p>
        </footer>
      </div>
    </main>
  )
}
