import type { LockState } from '../core/lock'
import { STAGES } from '../data/stages'

interface CompletionOverlayProps {
  stage: number
  state: LockState
  onNext: () => void
  onClose: () => void
  onDiscover: () => void
}

export function CompletionOverlay({ stage, state, onNext, onClose, onDiscover }: CompletionOverlayProps) {
  const meta = STAGES[stage]
  const next = STAGES[stage + 1]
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
        <h2 id="complete-title">五处接缝已对齐</h2>
        <p className="completion-sub">剪切线对齐 · 内锁芯旋转 90° · 五根弹子全部就位</p>

        <div className="completion-stats">
          <div>
            <span>PINS SET</span>
            <b>05 / 05</b>
          </div>
          <div>
            <span>偏差示意档</span>
            <b>{state.tolerance} μm</b>
          </div>
          <div>
            <span>UNLOCK TIME</span>
            <b>{seconds}s</b>
          </div>
        </div>

        <div className="completion-insight">
          <span>刚刚发生了什么</span>
          <p>
            {stage === 4 ? '回到开场的问题：孔位整齐时，五列同时接触孔壁；孔位稍有偏差时，接触就有了先后。图像、阻力和声音从不同角度呈现了这些状态变化。' : state.spoolEnabled
              ? '工字弹子先用细腰制造假开启，再把扭矩反推回来。你没有和摩擦力硬碰硬，而是读出了几何形状留下的反馈。'
              : '在本教学模型里，微小加工偏差改变了接触的先后。你能用自己的话描述一条证据吗？'}
          </p>
        </div>

        <div className="completion-actions">
          <button type="button" className="ghost-button" onClick={onDiscover}>做对照，写发现</button>
          <button type="button" className="ghost-button" onClick={onClose}>
            留在本关复盘
          </button>
          <button type="button" className="primary-button" onClick={next ? onNext : onDiscover} >
            {next ? `进入关卡 0${next.id} · ${next.title}` : '回看两种孔位'}
            {next && <span>→</span>}
          </button>
        </div>
        <div className="completion-serial">NJUST / MICRON TOLERANCE LOCK LAB / RUN {meta.code}</div>
      </div>
    </div>
  )
}
