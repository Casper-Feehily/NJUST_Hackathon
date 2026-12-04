import { restGapForPin, type LockState } from '../core/lock'
import { signedMicrons, stateColor } from '../data/stages'

interface MicroscopeViewProps {
  state: LockState
  blind: boolean
}

const PIN_X = [155, 322.5, 490, 657.5, 825]
const SHEAR_Y = 126

export function MicroscopeView({ state, blind }: MicroscopeViewProps) {
  const coreShift = -Math.min(22, state.coreAngle * 4.2 + state.torque * 0.03)
  const selected = state.pins[state.selectedPin - 1]
  const maxAbsOffset = Math.max(40, ...state.pins.map((pin) => Math.abs(pin.offset)))
  const offsetScale = 1.45 * 40 / maxAbsOffset

  return (
    <section className={`instrument-panel microscope-panel ${blind ? 'is-blind' : ''}`}>
      <div className="panel-heading">
        <div className="panel-index">
          <span className="panel-index-mark">A</span>
          <div>
            <div className="eyebrow">OPTICAL INSPECTION · SHEAR PLANE</div>
            <h2>微米显微镜 <span>×1000</span></h2>
          </div>
        </div>
        <div className="panel-metrics">
          <span>DEPTH <b>0.68 mm</b></span>
          <span>FIELD <b>2.4 mm</b></span>
          <span className="metric-live"><i /> LIVE</span>
        </div>
      </div>

      <div className="micro-stage">
        <svg className="micro-svg" viewBox="0 0 1000 260" role="img" aria-label="锁芯剪切线显微俯视图">
          <defs>
            <linearGradient id="microBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0d1b2a" />
              <stop offset="1" stopColor="#122538" />
            </linearGradient>
            <linearGradient id="microPlug" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#162b3e" />
              <stop offset="1" stopColor="#0a1724" />
            </linearGradient>
            <linearGradient id="pinMetal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#47748b" />
              <stop offset=".45" stopColor="#d9f7ff" />
              <stop offset=".62" stopColor="#7fb7ca" />
              <stop offset="1" stopColor="#284b60" />
            </linearGradient>
            <pattern id="microGrid" width="25" height="25" patternUnits="userSpaceOnUse">
              <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#3aa7c8" strokeOpacity=".08" strokeWidth=".7" />
            </pattern>
            <filter id="cyanGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="greenGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width="1000" height="260" fill="#06111c" />
          <rect width="1000" height="260" fill="url(#microGrid)" />
          <rect x="0" y="0" width="1000" height={SHEAR_Y} fill="url(#microBody)" />
          <rect x="0" y={SHEAR_Y} width="1000" height={260 - SHEAR_Y} fill="url(#microPlug)" />

          <g opacity=".7">
            {Array.from({ length: 41 }).map((_, index) => (
              <line
                key={`v-${index}`}
                x1={index * 25}
                y1="0"
                x2={index * 25}
                y2="260"
                stroke="#5ec9e3"
                strokeOpacity={index % 4 === 0 ? 0.14 : 0.035}
                strokeWidth={index % 4 === 0 ? 0.8 : 0.4}
              />
            ))}
            {Array.from({ length: 11 }).map((_, index) => (
              <line
                key={`h-${index}`}
                x1="0"
                y1={index * 26}
                x2="1000"
                y2={index * 26}
                stroke="#5ec9e3"
                strokeOpacity={index % 5 === 0 ? 0.12 : 0.03}
                strokeWidth={index % 5 === 0 ? 0.8 : 0.4}
              />
            ))}
          </g>

          <g transform={`translate(${coreShift} 0)`}>
            <path
              d={buildCoreEdge(state, offsetScale)}
              fill="none"
              stroke="#61dcff"
              strokeWidth="1.7"
              strokeOpacity=".9"
              filter="url(#cyanGlow)"
            />
          </g>
          <line x1="0" y1={SHEAR_Y} x2="1000" y2={SHEAR_Y} stroke="#61dcff" strokeOpacity=".2" strokeWidth="1" />

          <text x="24" y="24" fill="#6f98ad" fontSize="10" letterSpacing="2">OUTER BODY / 外锁体</text>
          <text x="24" y="146" fill="#6f98ad" fontSize="10" letterSpacing="2">INNER PLUG</text>
          <text x="24" y="162" fill="#6f98ad" fontSize="10" letterSpacing="2">内锁芯</text>
          <text x="976" y={SHEAR_Y - 8} fill="#58bcd6" fontSize="9" textAnchor="end" letterSpacing="1.6">SHEAR LINE</text>

          {state.pins.map((pin, index) => {
            const baseX = PIN_X[index]
            const x = baseX + pin.offset * offsetScale
            const color = stateColor(pin.state)
            const isSelected = pin.id === state.selectedPin
            const isBinding = pin.state === 'binding' || pin.state === 'jammed'
            const isSet = pin.state === 'set'
            const isFalseSet = pin.state === 'falseSet'

            return (
              <g key={pin.id}>
                <rect x={baseX - 27} y="40" width="54" height="180" rx="8" fill="#020810" stroke="#1b4359" strokeWidth="1" />
                <rect x={x - 19} y="38" width="38" height="185" rx="8" fill="#0a1b28" stroke={color} strokeOpacity=".3" />

                {isBinding && (
                  <rect
                    x={x - 23}
                    y="39"
                    width="46"
                    height="183"
                    rx="9"
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    className="orange-pulse"
                    opacity=".8"
                  />
                )}

                <rect x={x - 8} y="46" width="16" height="166" rx="7" fill="url(#pinMetal)" />
                <line x1={x - 2.5} y1="49" x2={x - 2.5} y2="206" stroke="#e8fbff" strokeOpacity=".6" strokeWidth="1.5" />

                <circle
                  cx={x}
                  cy={SHEAR_Y}
                  r={isSet ? 13 : 10}
                  fill="#08151f"
                  stroke={color}
                  strokeWidth={isSet ? 3 : 1.5}
                  filter={isSet ? 'url(#greenGlow)' : undefined}
                />
                <circle cx={x} cy={SHEAR_Y} r="3.2" fill={color} />

                {isSet && (
                  <g filter="url(#greenGlow)">
                    <path
                      d={`M ${x - 30} ${SHEAR_Y + 5} v -8 h 60 v 8`}
                      fill="none"
                      stroke="#4cf0ae"
                      strokeWidth="2.5"
                    />
                    <rect x={x - 23} y={SHEAR_Y + 7} width="46" height="4" rx="2" fill="#4cf0ae" />
                  </g>
                )}

                {isBinding && (
                  <g className="contact-sparks">
                    <path d={`M ${x + 23} ${SHEAR_Y} l 13 -5`} stroke="#ffb066" strokeWidth="1.5" />
                    <path d={`M ${x + 23} ${SHEAR_Y + 4} l 16 2`} stroke="#ff8a45" strokeWidth="1.2" />
                    <path d={`M ${x + 23} ${SHEAR_Y - 5} l 11 -9`} stroke="#ffd0a4" strokeWidth="1" />
                  </g>
                )}

                {isFalseSet && (
                  <g>
                    <rect x={x - 27} y={SHEAR_Y - 24} width="54" height="16" rx="3" fill="#a98cff" fillOpacity=".16" stroke="#a98cff" />
                    <text x={x} y={SHEAR_Y - 13} textAnchor="middle" fill="#cbb9ff" fontSize="8" letterSpacing="1">FALSE SET</text>
                  </g>
                )}

                {isSelected && (
                  <g>
                    <path d={`M ${x} 15 l -5 -7 h 10 z`} fill="#c7f5ff" />
                    <line x1={x} y1="18" x2={x} y2="33" stroke="#c7f5ff" strokeOpacity=".55" strokeWidth="1" />
                  </g>
                )}

                <line
                  x1={baseX}
                  y1="231"
                  x2={x}
                  y2="231"
                  stroke={color}
                  strokeOpacity=".55"
                  strokeWidth="1.2"
                />
                <line x1={baseX} y1="227" x2={baseX} y2="235" stroke="#416273" strokeWidth="1" />
                <line x1={x} y1="227" x2={x} y2="235" stroke={color} strokeOpacity=".65" strokeWidth="1" />
                <text
                  x={x}
                  y="251"
                  textAnchor="middle"
                  fill={color}
                  fontFamily="SFMono-Regular, Menlo, monospace"
                  fontSize="10"
                  letterSpacing=".5"
                >
                  {pin.id.toString().padStart(2, '0')} · {signedMicrons(pin.offset)}
                </text>
              </g>
            )
          })}

          <g transform="translate(900 205)">
            <text x="0" y="0" fill="#5f8194" fontSize="8" letterSpacing="1">SCALE</text>
            <line x1="0" y1="10" x2="70" y2="10" stroke="#7c9daf" strokeWidth="1" />
            <line x1="0" y1="6" x2="0" y2="14" stroke="#7c9daf" />
            <line x1="35" y1="7" x2="35" y2="13" stroke="#7c9daf" />
            <line x1="70" y1="6" x2="70" y2="14" stroke="#7c9daf" />
            <text x="70" y="25" textAnchor="end" fill="#7c9daf" fontSize="8">100 μm</text>
          </g>
        </svg>

        <div className="micro-corner top-right">
          <span>PIN {String(selected.id).padStart(2, '0')}</span>
          <strong>{signedMicrons(selected.offset)}</strong>
          <em>REST GAP {(restGapForPin(selected) * 1000).toFixed(0)} μm</em>
        </div>
        <div className="micro-corner bottom-left">
          <span>CORE ANGLE</span>
          <strong>{state.coreAngle.toFixed(1)}°</strong>
        </div>

        <div className="scan-line" />
        {blind && <BlindVeil label="光学视野已关闭" />}
      </div>
    </section>
  )
}

function buildCoreEdge(state: LockState, offsetScale: number): string {
  const points: string[] = []
  points.push(`M -30 ${SHEAR_Y}`)
  for (const pin of state.pins) {
    const index = pin.id - 1
    const x = PIN_X[index] + pin.offset * offsetScale
    if (pin.state === 'set') {
      points.push(`L ${x - 31} ${SHEAR_Y}`)
      points.push(`L ${x - 31} ${SHEAR_Y - 7}`)
      points.push(`L ${x + 31} ${SHEAR_Y - 7}`)
      points.push(`L ${x + 31} ${SHEAR_Y}`)
    }
  }
  points.push(`L 1030 ${SHEAR_Y}`)
  return points.join(' ')
}

function BlindVeil({ label }: { label: string }) {
  return (
    <div className="blind-veil">
      <div className="blind-veil-grid" />
      <div className="blind-veil-copy">
        <span className="blind-icon">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A9.8 9.8 0 0112 5c5 0 8.6 4.7 9.5 7a12.4 12.4 0 01-3 4.2M6.1 6.3A13.7 13.7 0 002.5 12c.9 2.3 4.5 7 9.5 7 1.4 0 2.7-.4 3.9-1" />
          </svg>
        </span>
        <strong>{label}</strong>
        <em>BLIND MODE / 依靠声音与阻力</em>
      </div>
    </div>
  )
}
