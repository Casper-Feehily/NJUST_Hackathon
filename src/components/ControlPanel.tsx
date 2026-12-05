import { TORQUE_CEILING, TORQUE_FLOOR, type LockState } from '../core/lock'
import { PIN_ORDER, PIN_STATE_LABEL, stateColor } from '../data/stages'
import { TorqueFace } from './LockFace'

interface ControlPanelProps {
  state: LockState
  pressure: number
  queue: number[]
  stage: number
  blind: boolean
  muted: boolean
  onTorque: (value: number) => void
  onSelectPin: (id: number) => void
  onPressure: (value: number) => void
  onRelease: () => void
  onTolerance: (value: number) => void
  onSpool: (enabled: boolean) => void
  onToggleBlind: () => void
  onPreviewSound: (sound: BlindSound) => void
  onReset: () => void
  onExplain: () => void
  highlightExplanation: boolean
}

const TORQUE_ZONES = [
  { label: '太松', detail: '卡不住', english: 'LOOSE', color: '#55c8ff' },
  { label: '合适', detail: '可逐个顶', english: 'FRICTION', color: '#ffb45f' },
  { label: '太紧', detail: '全卡死', english: 'JAM', color: '#a98cff' },
]

const BLIND_SOUNDS = [
  { sound: 'springTick', label: '松动弹跳声', resistance: '阻力较低' },
  { sound: 'setClick', label: '就位咔哒声', resistance: '阻力骤降' },
  { sound: 'overset', label: '顶过头闷响', resistance: '阻力升高并卡住' },
] as const

export type BlindSound = typeof BLIND_SOUNDS[number]['sound']

export function ControlPanel({
  state,
  pressure,
  queue,
  stage,
  blind,
  muted,
  onTorque,
  onSelectPin,
  onPressure,
  onRelease,
  onTolerance,
  onSpool,
  onToggleBlind,
  onPreviewSound,
  onReset,
  onExplain,
  highlightExplanation,
}: ControlPanelProps) {
  const selected = state.pins[state.selectedPin - 1]
  const resistance = getResistance(state, pressure)
  const selectedColor = stateColor(selected.state)
  const torqueZone = state.torque < TORQUE_FLOOR ? 0 : state.torque > TORQUE_CEILING ? 2 : 1
  const torqueColor = TORQUE_ZONES[torqueZone].color
  const isZero = state.tolerance === 0
  const spool = state.pins.find((pin) => pin.isSpool)
  const normalsSet = state.pins.filter((pin) => !pin.isSpool).every((pin) => pin.state === 'set')

  return (
    <aside className="console-panel">
      <div className="console-head">
        <h2>实验控制台</h2>
        <div className={`console-link ${state.unlocked ? 'is-online' : ''}`}>
          <i />
          {state.unlocked ? '锁芯已开' : '锁芯未开'}
        </div>
      </div>

      {stage === 4 && (
        <section className="sound-guide" aria-labelledby="sound-guide-title">
          <div className="section-title">
            <h3 id="sound-guide-title">声音与阻力图鉴</h3>
            {muted && <span className="sound-guide-muted">试听会开启声音</span>}
          </div>
          <div className="sound-guide-samples">
            {BLIND_SOUNDS.map(({ sound, label, resistance }) => (
              <button type="button" key={sound} onClick={() => onPreviewSound(sound)}>
                <strong>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M3 1.5 10 6l-7 4.5z" fill="currentColor" />
                  </svg>
                  {label}
                </strong>
                <small>{resistance}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="console-scroll">
        <InstrumentGroup expanded={stage !== 1}>
        {stage === 1 && <summary>更多仪表 · 扭矩与阻力</summary>}
        <section className="control-section torque-section">
          <div className="section-title">
            <span>01</span>
            <h3>扭矩推杆</h3>
            <em>TORQUE</em>
          </div>
          <div className="torque-layout">
            <TorqueFace state={state} color={torqueColor} blind={blind} />
            <div className="torque-readout">
              <div className="big-readout" style={{ color: torqueColor }}>
                {Math.round(state.torque)}
                <small>%</small>
              </div>
              <div className="readout-caption">顺时针施力</div>
              {(!blind || state.unlocked) && (
                <div className="torque-angle" data-counter={state.counterRotation > 0.02}>
                  {state.unlocked
                    ? '已解锁 · 90°'
                    : state.counterRotation > 0.02
                      ? `扳手被顶回 · 回到 ${state.coreAngle.toFixed(1)}°`
                      : `${state.falseSetActive ? '假开启' : '锁芯角度'} · ${state.coreAngle.toFixed(1)}°`}
                </div>
              )}
              <div className="torque-zone">
                {TORQUE_ZONES.map(({ label, detail, english }, index) => (
                  <div key={english} aria-current={index === torqueZone ? 'true' : undefined}>
                    <strong>{label}</strong>
                    <span>（{isZero && english === 'FRICTION' ? '本关仍卡住' : detail}）</span>
                    <small>{english}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="range-wrap">
            <div className="range-ticks">
              <span>0</span>
              <span>10</span>
              <span>75</span>
              <span>100</span>
            </div>
            <input
              className="torque-range"
              type="range"
              min="0"
              max="100"
              value={state.torque}
              onChange={(event) => onTorque(Number(event.target.value))}
              aria-label="施加扭矩百分比"
              style={{
                background: `linear-gradient(90deg, #28718d 0%, #55c8ff 10%, #ffb45f 10%, #ff8a45 75%, #8f6bdd 75%, #a98cff 100%)`,
              }}
            />
            <div className="friction-window" style={{ left: '10%', width: '65%' }}>
              <span>有效静摩擦窗口 10–75%</span>
            </div>
          </div>
          <p className="control-hint">
            {state.falseSetActive
              ? '工字弹子细腰卡在剪切线：探针正被反推。将扭矩手动降到 28% 以下，再继续上顶越过假开启。'
              : state.torque < TORQUE_FLOOR
              ? '无剪切力：弹子可以顶起，但锁芯没有台阶承托，松手即回落。'
              : state.torque > TORQUE_CEILING
                ? '过载：法向压力超过探针最大推力，受力弹子完全咬死。'
                : isZero
                  ? '对称死锁：五根弹子同时受力，没有任何一根先让出空间。'
                  : '有效窗口：只有偏差最大的弹子正在独自承受剪切扭矩。'}
          </p>
        </section>

        <section className="control-section gauge-section">
          <div className="section-title">
            <span>02</span>
            <h3>探针阻力</h3>
            <em>FEEDBACK</em>
          </div>
          <div className="gauge-header">
            <div>
              <strong style={{ color: selectedColor }}>{Math.round(resistance)}</strong>
              <small>%</small>
            </div>
            <div className="gauge-legend">
              <span>探针 P-{String(selected.id).padStart(2, '0')}</span>
              <em style={{ color: selectedColor }}>{blind ? '仅看阻力' : PIN_STATE_LABEL[selected.state]}</em>
            </div>
          </div>
          <SegmentGauge value={resistance} color={selectedColor} time={state.time} />
          <div className="gauge-scale">
            <span>易推动 <small>FREE</small></span>
            <span>有阻力 <small>BIND</small></span>
            <span>推不动 <small>WALL</small></span>
          </div>
          <div className="resistance-row">
            <span>推力输入</span>
            <div className="thin-bar">
              <i style={{ width: `${Math.round(pressure * 100)}%` }} />
            </div>
            <b>{Math.round(pressure * 100)}%</b>
          </div>
        </section>

        </InstrumentGroup>
        <section className="control-section probe-section">
          <div className="section-title">
            <span>03</span>
            <h3>探针位置</h3>
            <em>PICK</em>
          </div>
          <div className="pin-selector">
            {state.pins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                className={pin.id === state.selectedPin ? 'is-selected' : ''}
                onClick={() => onSelectPin(pin.id)}
                style={{ '--pin-color': stateColor(pin.state) } as React.CSSProperties}
              >
                <span>{pin.id}</span>
                <i />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="push-button"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              onPressure(0.78)
            }}
            onPointerUp={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId)
              }
              onRelease()
            }}
            onPointerCancel={onRelease}
            onPointerLeave={onRelease}
          >
            <span className="push-button-fill" style={{ height: `${Math.round(pressure * 100)}%` }} />
            <span className="push-button-label">
              <b>按住上顶</b>
              <em>HOLD / SPACE</em>
            </span>
          </button>
          <p className="micro-hint">也可直接在 X 光视窗内向上拖动探针。数字键 1–5 切换弹子。</p>
        </section>

        {stage === 2 && (
          <section className="control-section queue-section">
            <div className="section-title">
              <span>04</span>
              <h3>受力顺序</h3>
              <em>QUEUE</em>
            </div>
            <div className="queue">
              {(queue.length ? queue : PIN_ORDER).map((id, index) => {
                const pin = state.pins[id - 1]
                const isCurrent = pin?.state === 'binding' || pin?.state === 'jammed'
                const isDone = pin?.state === 'set'
                return (
                  <div key={id} className={`queue-item ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}>
                    <span>{id}</span>
                    <i />
                    {index < 4 && <em>→</em>}
                  </div>
                )
              })}
            </div>
            <p className="control-hint">
              公差把“同时咬死”排序成一条单线队列。先处理偏差最大的 P{queue[0] ?? 3}，锁芯每让出 0.4°，下一根才接力受力。
            </p>
          </section>
        )}

        {stage === 3 && (
          <section className="control-section sandbox-section">
            <div className="section-title">
              <span>04</span>
              <h3>工程师沙盒</h3>
              <em>SANDBOX</em>
            </div>
            <div className="sandbox-row">
              <div className="sandbox-label">
                <span>机床公差</span>
                <b style={{ color: isZero ? '#ff8a45' : '#55ddff' }}>{state.tolerance} μm</b>
              </div>
              <input
                className="sandbox-range"
                type="range"
                min="0"
                max="80"
                step="1"
                value={state.tolerance}
                onChange={(event) => onTolerance(Number(event.target.value))}
                aria-label="机床加工公差"
              />
              <div className="sandbox-scale">
                <span>0 理想</span>
                <span>5 精密</span>
                <span>30 常规</span>
                <span>80 粗糙</span>
              </div>
            </div>
            <div className="sandbox-row spool-row">
              <div className="sandbox-label">
                <span>工字弹子</span>
                <b style={{ color: state.spoolEnabled ? '#a98cff' : '#5e8498' }}>{state.spoolEnabled ? 'P-03 已替换' : 'OFF'}</b>
              </div>
              <button
                type="button"
                className={`switch ${state.spoolEnabled ? 'is-on' : ''}`}
                onClick={() => onSpool(!state.spoolEnabled)}
                role="switch"
                aria-checked={state.spoolEnabled}
              >
                <span />
              </button>
            </div>
            {isZero && <p className="control-hint warning">0 μm 会重新触发全体死锁。调到 5 μm 以上才能得到可排序队列。</p>}
            {state.spoolEnabled && !normalsSet && (
              <p className="control-hint">先让四根普通弹子全部就位，工字弹子的细腰才会落入剪切线。</p>
            )}
            {state.spoolEnabled && normalsSet && spool && spool.state !== 'set' && (
              <p className="control-hint violet">
                假开启：细腰卡住后锁芯会转至 4°。继续上顶会反推扭矩；把扭矩松到 28% 以下，再顺势越过。
              </p>
            )}
          </section>
        )}

        {stage === 4 && (
          <section className="control-section blind-section">
            <div className="section-title">
              <span>04</span>
              <h3>盲测协议</h3>
              <em>BLIND</em>
            </div>
            <div className="blind-status">
              <span className={blind ? 'is-active' : ''}>{blind ? 'X-RAY OFF' : 'X-RAY ON'}</span>
              <p>
                {blind
                  ? '视野已遮罩。依据阻力台阶、摩擦声与“咔哒”定位每一根弹子。'
                  : '视觉已恢复。可以对照刚才的触觉记忆复盘。'}
              </p>
            </div>
            <button type="button" className={`secondary-button ${blind ? 'is-violet' : ''}`} onClick={onToggleBlind}>
              {blind ? '恢复 X 光视野' : '重新遮罩视窗'}
            </button>
            <p className="micro-hint">盲测中不显示受力顺序。数字键 1–5 选位，按住 Space 或“上顶”按钮施力。</p>
          </section>
        )}

        <div className="console-actions">
          <button type="button" className="ghost-button" onClick={onReset}>
            重置本关
          </button>
          <span className="console-elapsed">已用 {state.time.toFixed(1)} 秒</span>
        </div>
      </div>
      {stage === 1 && (
        <section className="theory-section">
          <h3>为什么绝对对称反而打不开？</h3>
          <button
            type="button"
            className={`primary-button ${highlightExplanation ? 'is-highlighted' : ''}`}
            onClick={onExplain}
            aria-haspopup="dialog"
          >
            展开对称性破缺对比
            <span aria-hidden="true">→</span>
          </button>
        </section>
      )}
    </aside>
  )
}

function SegmentGauge({ value, color, time }: { value: number; color: string; time: number }) {
  const total = 28
  const active = Math.round((value / 100) * total)
  return (
    <div className="segment-gauge" aria-label={`探针阻力 ${Math.round(value)}%`}>
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index < active
        const noise = Math.sin(time * 17 + index * 1.8) * 0.08
        const opacity = isActive ? 0.62 + noise + index * 0.011 : 0.12
        return <i key={index} style={{ background: isActive ? color : '#214254', opacity }} />
      })}
      <span className="gauge-needle" style={{ left: `${value}%` }} />
    </div>
  )
}

export function getResistance(state: LockState, pressure: number): number {
  const pin = state.pins[state.selectedPin - 1]
  if (!pin) return 0
  if (state.unlocked) return 2
  let value = 4 + pressure * 18
  switch (pin.state) {
    case 'binding':
      value = 44 + state.torque * 0.42 + pressure * 16
      break
    case 'jammed':
      value = 92 + pressure * 7
      break
    case 'overset':
      value = 78 + pressure * 12
      break
    case 'falseSet':
      value = 70 + pressure * 21
      break
    case 'set':
      value = 5 + pressure * 8
      break
    default:
      value = 6 + pressure * (pin.lift > 0.5 ? 38 : 16)
      break
  }
  const jitter = pin.state === 'binding' || pin.state === 'falseSet' ? Math.sin(state.time * 31) * 2.8 : 0
  return Math.max(0, Math.min(100, value + jitter))
}

function InstrumentGroup({ expanded, children }: { expanded: boolean; children: React.ReactNode }) {
  return expanded ? <>{children}</> : <details className="extra-instruments">{children}</details>
}
