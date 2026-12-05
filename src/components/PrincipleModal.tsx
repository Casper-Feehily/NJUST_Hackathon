import { useEffect, useRef, useState } from 'react'
import { DiscoveryLab } from './DiscoveryLab'

interface PrincipleModalProps {
  onClose: () => void
  onNext?: () => void
}

export function PrincipleModal({ onClose, onNext }: PrincipleModalProps) {
  const [mode, setMode] = useState<'ideal' | 'real'>('ideal')
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-backdrop principle-backdrop"
      aria-labelledby="principle-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <div className="modal-card principle-modal">
        <div className="modal-topline">
          <span>{onNext ? '对称性破缺对比' : '原理手册'}</span>
          <button type="button" className="modal-close" onClick={close} aria-label="关闭">
            ×
          </button>
        </div>
        <div className="principle-head">
          <div>
            <div className="eyebrow">WHY PERFECT SYMMETRY FAILS</div>
            <h2 id="principle-title">微小偏差，能改变接触顺序</h2>
          </div>
          <div className="modal-chapter">01 / 03</div>
        </div>



        <div className="comparison-toggle">
          <button type="button" aria-pressed={mode === 'ideal'} className={mode === 'ideal' ? 'is-active' : ''} onClick={() => setMode('ideal')}>
            <span>0 μm</span>
            孔位整齐
          </button>
          <button type="button" aria-pressed={mode === 'real'} className={mode === 'real' ? 'is-active' : ''} onClick={() => setMode('real')}>
            <span>30 μm 示意档</span>
            有偏差模型
          </button>
        </div>

        <div className="principle-visual">
          <SymmetryDiagram mode={mode} />
          <div className="principle-callout">
            <span>{mode === 'ideal' ? 'LOAD SHARED EQUALLY' : 'ONE PIN BEARS THE LOAD'}</span>
            <strong>{mode === 'ideal' ? '五列同时接触孔壁' : '有一列先接触孔壁'}</strong>
            <p>
              {mode === 'ideal'
                ? '五个孔都在设计的位置。在这个模型里，锁芯受力时，五列一起碰到孔壁。切换到「有偏差模型」，看看还有几列最先接触。'
                : '在这组教学设定下，微米级错位让接触先后变得不同。颜色只区分状态，不代表实测温度或受力。'}
            </p>
          </div>
        </div>

        <details><summary>延伸实验 · 用木板和支点重现接触先后</summary><DiscoveryLab /></details>
        <div className="principle-grid">
          <article>
            <span>01 · 对称性破缺</span>
            <h3>公差和偏差不是同一个概念。</h3>
            <p>公差描述允许的尺寸变化范围，偏差是相对标称尺寸的差值。这里的 30 μm 是示意档位，不是所有偏差的上限。</p>
          </article>
          <article>
            <span>02 · 静摩擦窗口</span>
            <h3>扭矩必须刚刚好。</h3>
            <p>在本模型中，输入过弱与过强会出现不同的接触状态。界面百分比是教学参数，不是真实测量或通用阈值。</p>
          </article>
          <article>
            <span>03 · 工程反制</span>
            <h3>几何形状也会改变反馈。</h3>
            <p>不同的几何轮廓会改变接触位置和运动反馈。这一页只演示定性现象，不用来判断真实结构。</p>
          </article>
        </div>

        <div className="modal-footer">
          <p>可视化把微米位移夸张到肉眼尺度；数值与状态机是确定性教学模型，不代表真实开锁参数。</p>
          <div>
            <button type="button" className="ghost-button" onClick={close}>{onNext ? '留在本关' : '返回'}</button>
            {onNext && (
              <button type="button" className="primary-button" onClick={onNext}>
                第 2 关 · 检查偏差与接触先后
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}

function SymmetryDiagram({ mode }: { mode: 'ideal' | 'real' }) {
  const offsets = mode === 'ideal' ? [0, 0, 0, 0, 0] : [29, -12, 38, 7, -24]
  return (
    <div className={`symmetry-diagram ${mode}`}>
      <svg viewBox="0 0 620 230" aria-label={mode === 'ideal' ? '理想对称死锁示意图' : '有偏差模型单根受力示意图'}>
        <defs>
          <linearGradient id="symBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1d2a" />
            <stop offset="1" stopColor="#122b3c" />
          </linearGradient>
          <filter id="symGlow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="620" height="230" fill="#06121d" />
        <rect y="0" width="620" height="112" fill="url(#symBody)" />
        <rect y="112" width="620" height="118" fill="#0b1c29" />
        <line x1="0" y1="112" x2="620" y2="112" stroke="#55ddff" strokeWidth="1.3" strokeOpacity=".5" />
        <text x="18" y="22" fill="#5f8ca1" fontSize="9" letterSpacing="2">OUTER BODY</text>
        <text x="18" y="218" fill="#5f8ca1" fontSize="9" letterSpacing="2">INNER PLUG</text>
        <path
          d={
            mode === 'ideal'
              ? 'M 0 112 L 620 112'
              : 'M 0 112 L 138 112 L 138 119 L 520 119 L 520 112 L 620 112'
          }
          stroke="#7ee8ff"
          strokeWidth="2"
          fill="none"
          filter="url(#symGlow)"
        />

        {offsets.map((offset, index) => {
          const base = 92 + index * 109
          const x = base + offset * 1.4
          const binding = mode === 'real' && index === 2
          return (
            <g key={index}>
              <rect x={base - 23} y="58" width="46" height="120" rx="8" fill="#020a11" stroke="#214a5d" />
              <rect x={x - 6} y="65" width="12" height="104" rx="5" fill="#9dcbd8" />
              <circle cx={x} cy="112" r={binding ? 11 : 7} fill={binding ? '#ff8a45' : '#18394a'} stroke={binding ? '#ffb06e' : '#62cde7'} filter={binding ? 'url(#symGlow)' : undefined} />
              {binding && (
                <g>
                  <path d="M 305 88 l 8 8 -8 8" fill="none" stroke="#ff8a45" strokeWidth="2" />
                  <path d="M 268 88 l -8 8 8 8" fill="none" stroke="#ff8a45" strokeWidth="2" />
                </g>
              )}
              <text x={x} y="195" textAnchor="middle" fill={binding ? '#ffb06e' : '#7395a6'} fontSize="9" fontFamily="monospace">
                {offset > 0 ? '+' : ''}{offset}
              </text>
            </g>
          )
        })}
        <g textAnchor="end">
          <text x="602" y="28" fill={mode === 'ideal' ? '#ffc857' : '#ff8a45'} fontSize="11" letterSpacing="1">
            {mode === 'ideal' ? 'ALL BIND' : 'P-03 BIND'}
          </text>
          <text x="602" y="44" fill="#688c9e" fontSize="8">
            {mode === 'ideal' ? '5 / 5 LOADED' : '1 / 5 LOADED'}
          </text>
        </g>
      </svg>
      <div className="diagram-legend">
        <span><i className="dot-orange" />受力咬死</span>
        <span><i className="dot-blue" />松动</span>
        <span><i className="dot-cyan" />剪切线</span>
      </div>
    </div>
  )
}
