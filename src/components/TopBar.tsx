import type { LockState } from '../core/lock'
import { STAGES } from '../data/stages'

interface TopBarProps {
  stage: number
  state?: LockState
  completed: Set<number>
  muted: boolean
  onStage: (stage: number) => void
  onOpenPrinciple: () => void
  onToggleMute: () => void
}

export function TopBar({ stage, state, completed, muted, onStage, onOpenPrinciple, onToggleMute }: TopBarProps) {
  const live = state ? liveObservation(stage, state) : '观察钥匙如何同时对齐五组弹子。'

  return (
    <header className="top-shell">
      <div className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="15" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="24" cy="24" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="currentColor" strokeWidth="1.4" />
              <path d="M13.8 13.8l6.4 6.4M34.2 34.2l-6.4-6.4M34.2 13.8l-6.4 6.4M13.8 34.2l6.4-6.4" stroke="currentColor" strokeWidth=".9" strokeOpacity=".55" />
            </svg>
          </div>
          <div className="brand-copy">
            <div className="brand-kicker">NJUST 48H HACKATHON · EXPERIMENT 04</div>
            <h1>微米公差下的锁芯 <span>X 光室</span></h1>
            <div className="brand-sub">MICRON TOLERANCE LOCK LAB <i /> INTERACTIVE SCIENCE BENCH</div>
          </div>
        </div>

        <nav className="stage-nav" aria-label="实验关卡">
          {STAGES.map((item) => {
            const isActive = item.id === stage
            const isComplete = completed.has(item.id)
            return (
              <button
                key={item.id}
                type="button"
                className={`stage-tab ${isActive ? 'is-active' : ''} ${isComplete ? 'is-complete' : ''}`}
                onClick={() => onStage(item.id)}
                style={{ '--stage-color': item.color } as React.CSSProperties}
                aria-current={isActive ? 'step' : undefined}
                aria-label={isComplete ? `${item.title}，已完成` : undefined}
              >
                <span className="stage-code">{item.code}</span>
                <span className="stage-text">
                  <b>{item.title}</b>
                  <em>{item.badge}</em>
                </span>
                {isComplete && (
                  <span className="stage-check">
                    <svg viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2 6.2l2.5 2.5L10 3.3" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="top-actions">
          <button type="button" className="handbook-toggle" onClick={onOpenPrinciple} aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5.5C9.4 3.8 6.5 3.5 3 4.5v14c3.5-1 6.4-.7 9 1 2.6-1.7 5.5-2 9-1v-14c-3.5-1-6.4-.7-9 1Zm0 0v14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            原理手册
          </button>
          <button type="button" className={`sound-toggle ${muted ? 'is-muted' : ''}`} onClick={onToggleMute} aria-label={muted ? '打开声音' : '关闭声音'}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h4L13 5v14l-5-4.5H4z" fill="none" stroke="currentColor" strokeWidth="1.5" />
              {muted ? (
                <path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" strokeWidth="1.5" />
              ) : (
                <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" strokeWidth="1.5" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <div className="live-ticker">
        <span className="ticker-label">
          <i />
          LIVE OBSERVATION
        </span>
        <p key={live} className="ticker-copy">
          {live}
        </p>
        {state && (
          <div className="ticker-data">
            <span>ERROR <b>{state.tolerance === 0 ? '0' : '±'}{state.tolerance} μm</b></span>
            <span>QUEUE <b>{state.tolerance === 0 ? 'DEADLOCK' : 'SERIAL'}</b></span>
            <span>TORQUE <b>{Math.round(state.torque)}%</b></span>
          </div>
        )}
      </div>
    </header>
  )
}

function liveObservation(stage: number, state: LockState): string {
  const selected = state.pins[state.selectedPin - 1]
  if (state.unlocked) {
    return '五根弹子接缝全部落在剪切线：内锁芯解除约束，转动 90°——锁开了。'
  }
  if (stage === 4) {
    if (state.pins.some((pin) => pin.state === 'overset')) return '触觉突然变硬并锁住：有一根弹子被顶过剪切线，先回松扭矩让它掉落。'
    if (state.pins.some((pin) => pin.state === 'falseSet')) return '锁芯多转了一小格，扭矩却被反推回来——工字弹子细腰正在制造假开启。'
    return 'X 光已关闭。阻力升高时缓慢上顶，听到清脆“咔哒”就松手，让下一根弹子接力。'
  }
  if (state.pins.some((pin) => pin.state === 'overset')) {
    return `P-${state.pins.find((pin) => pin.state === 'overset')?.id} 被顶过剪切线卡死：锁芯停止转动，把扭矩松到 10% 以下重来。`
  }
  if (state.pins.some((pin) => pin.state === 'falseSet')) {
    return '工字弹子细腰落入剪切线：假开启让锁芯多转 4°，继续上顶会反推扭矩，顺势放松越过它。'
  }
  if (state.torque > 75) {
    return '扭矩越过 75%：最大静摩擦力超过探针推力，受力弹子进入深紫过载锁死。'
  }
  if (state.torque < 10) {
    return '扭矩低于 10%：所有弹子回到松动状态。先推起扭矩，才能制造可被卡住的台阶。'
  }
  if (state.tolerance === 0) {
    if (stage === 1) return '保持当前扭矩，向上拖动任意弹子，观察银色与金色之间的接缝。'
    return '0 μm 完美对称：五根弹子同时咬死、同时分担载荷，没有任何一根先暴露出来。'
  }
  if (selected.state === 'binding') {
    return `P-0${selected.id} 偏差 ${selected.offset > 0 ? '+' : ''}${selected.offset} μm，是当前唯一受力弹子；把它顶到剪切线，锁芯才会让出下一格。`
  }
  if (selected.state === 'set') {
    return `P-0${selected.id} 已锁定：上弹子稳稳卡在 ${Math.abs(selected.offset)} μm 的加工台阶上，下一根最大偏差弹子自动接力。`
  }
  if (selected.state === 'jammed') {
    return `P-0${selected.id} 过载锁死：法向压力过大，探针完全顶不动。先降低扭矩回到有效窗口。`
  }
  return `P-0${selected.id} 仍然松动：它周围的微米缝隙尚未闭合。先去找此刻唯一变热的那根弹子。`
}
