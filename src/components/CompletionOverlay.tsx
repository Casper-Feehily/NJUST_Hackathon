import type { LockState } from '../core/lock'
import { STAGES } from '../data/stages'

interface CompletionOverlayProps {
  stage: number
  state: LockState
  onNext: () => void
  onClose: () => void
}

export function CompletionOverlay({ stage, state, onNext, onClose }: CompletionOverlayProps) {
  const meta = STAGES[stage - 1]
  const next = STAGES[stage]
  const seconds = state.time.toFixed(1)

  return (
    <div className="modal-backdrop completion-backdrop" role="dialog" aria-modal="true" aria-labelledby="complete-title">
      <div className="modal-card completion-card">
        <div className="completion-orbit">
          <div className="orbit-ring ring-a" />
          <div className="orbit-ring ring-b" />
          <div className="completion-core">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <rect x="18" y="29" width="28" height="23" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M24 29v-6a8 8 0 0116 0v6" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="32" cy="40" r="2.5" fill="currentColor" />
              <path d="M32 42v5" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
        </div>

        <div className="completion-kicker">EXPERIMENT {meta.code} COMPLETE</div>
        <h2 id="complete-title">LOCK RELEASED</h2>
        <p className="completion-sub">剪切线对齐 · 内锁芯旋转 90° · 五根弹子全部就位</p>

        <div className="completion-stats">
          <div>
            <span>PINS SET</span>
            <b>05 / 05</b>
          </div>
          <div>
            <span>MANUFACTURING</span>
            <b>{state.tolerance === 0 ? '0' : `±${state.tolerance}`} μm</b>
          </div>
          <div>
            <span>UNLOCK TIME</span>
            <b>{seconds}s</b>
          </div>
        </div>

        <div className="completion-insight">
          <span>刚刚发生了什么</span>
          <p>
            {state.spoolEnabled
              ? '工字弹子先用细腰制造假开启，再把扭矩反推回来。你没有和摩擦力硬碰硬，而是读出了几何形状留下的反馈。'
              : '微米级加工误差打破了绝对对称。每锁住一根，锁芯就多转 0.4°，下一根最大偏差弹子才成为唯一受力者。你完成的是排序，而不是同时对抗五根弹簧。'}
          </p>
        </div>

        <div className="completion-actions">
          <button type="button" className="ghost-button" onClick={onClose}>
            留在本关复盘
          </button>
          <button type="button" className="primary-button" onClick={onNext} disabled={!next}>
            {next ? `进入关卡 0${next.id} · ${next.title}` : '完成全部实验'}
            {next && <span>→</span>}
          </button>
        </div>
        <div className="completion-serial">NJUST / MICRON TOLERANCE LOCK LAB / RUN {meta.code}</div>
      </div>
    </div>
  )
}
