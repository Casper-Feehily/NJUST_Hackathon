import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { LockState, PinModel } from '../core/lock'
import { PIN_STATE_LABEL, stateColor } from '../data/stages'

interface XrayViewProps {
  state: LockState
  pressure: number
  blind: boolean
  onSelectPin: (id: number) => void
  onPressure: (value: number) => void
  onRelease: () => void
}

const PIN_X = [150, 320, 490, 660, 830]
const SHEAR_Y = 250
const TRAVEL = [58, 75, 64, 82, 61]

export function XrayView({ state, pressure, blind, onSelectPin, onPressure, onRelease }: XrayViewProps) {
  const svgWrapRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ pointerId: number; startY: number } | null>(null)
  const selected = state.pins[state.selectedPin - 1]

  function pinFromPointer(event: ReactPointerEvent<HTMLDivElement>): number {
    const rect = event.currentTarget.getBoundingClientRect()
    const normalized = ((event.clientX - rect.left) / rect.width) * 1000
    let nearest = 0
    let distance = Number.POSITIVE_INFINITY
    PIN_X.forEach((x, index) => {
      const nextDistance = Math.abs(x - normalized)
      if (nextDistance < distance) {
        distance = nextDistance
        nearest = index
      }
    })
    return nearest + 1
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    onSelectPin(pinFromPointer(event))
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY }
    onPressure(0)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      const delta = dragRef.current.startY - event.clientY
      onPressure(Math.min(1, Math.max(0, delta / 112)))
      return
    }
    const pin = pinFromPointer(event)
    if (pin !== state.selectedPin) onSelectPin(pin)
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dragRef.current = null
    onRelease()
  }

  return (
    <section className={`instrument-panel xray-panel ${blind ? 'is-blind' : ''}`}>
      <div className="panel-heading">
        <div className="panel-index">
          <span className="panel-index-mark">B</span>
          <div>
            <div className="eyebrow">X-RAY CROSS SECTION · LIVE FORCE MAP</div>
            <h2>侧视 X 光剖面 <span>5-PIN</span></h2>
          </div>
        </div>
        <div className="panel-metrics">
          <span>PICK <b>P-{String(selected.id).padStart(2, '0')}</b></span>
          <span>PRESSURE <b>{Math.round(pressure * 100)}%</b></span>
          <span className={`metric-state state-${selected.state}`}>{PIN_STATE_LABEL[selected.state]}</span>
        </div>
      </div>

      <div
        ref={svgWrapRef}
        className="xray-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={(event) => {
          if (dragRef.current?.pointerId === event.pointerId) handlePointerUp(event)
        }}
        role="application"
        aria-label="锁芯 X 光剖面。左右移动选择弹子，向上拖动施加推力。"
      >
        <svg className="xray-svg" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="bodySteel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0b1825" />
              <stop offset=".52" stopColor="#142c3e" />
              <stop offset="1" stopColor="#07111b" />
            </linearGradient>
            <linearGradient id="plugSteel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#19394c" />
              <stop offset=".45" stopColor="#102737" />
              <stop offset="1" stopColor="#071521" />
            </linearGradient>
            <linearGradient id="driverMetal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#31566c" />
              <stop offset=".22" stopColor="#8db6c5" />
              <stop offset=".43" stopColor="#e0f7fb" />
              <stop offset=".62" stopColor="#7ca7b8" />
              <stop offset="1" stopColor="#223f52" />
            </linearGradient>
            <linearGradient id="keyMetal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#614722" />
              <stop offset=".27" stopColor="#c7a462" />
              <stop offset=".5" stopColor="#f5e1a7" />
              <stop offset=".72" stopColor="#b58a48" />
              <stop offset="1" stopColor="#51381b" />
            </linearGradient>
            <linearGradient id="pickMetal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#247c91" />
              <stop offset=".5" stopColor="#c9fbff" />
              <stop offset="1" stopColor="#1e687c" />
            </linearGradient>
            <pattern id="xrayGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#42bad8" strokeOpacity=".06" strokeWidth=".7" />
            </pattern>
            <filter id="xrayGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="softGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="bodyClip">
              <rect x="42" y="26" width="916" height="440" rx="18" />
            </clipPath>
          </defs>

          <rect width="1000" height="500" fill="#050d16" />
          <rect width="1000" height="500" fill="url(#xrayGrid)" />

          <g clipPath="url(#bodyClip)">
            <rect x="42" y="26" width="916" height="440" rx="18" fill="url(#bodySteel)" />
            <rect x="64" y="250" width="872" height="216" fill="url(#plugSteel)" />
            <rect x="64" y="250" width="872" height="9" fill="#06131d" fillOpacity=".55" />

            <g opacity=".4">
              {Array.from({ length: 13 }).map((_, index) => (
                <line
                  key={index}
                  x1="0"
                  y1={38 + index * 34}
                  x2="1000"
                  y2={38 + index * 34}
                  stroke="#407e95"
                  strokeOpacity=".16"
                  strokeWidth=".65"
                />
              ))}
            </g>

            <line x1="42" y1={SHEAR_Y} x2="958" y2={SHEAR_Y} stroke="#4ed9ff" strokeWidth="1.2" strokeOpacity=".45" />
            <line x1="42" y1={SHEAR_Y} x2="958" y2={SHEAR_Y} stroke="#4ed9ff" strokeWidth="5" strokeOpacity=".06" />
            <text x="72" y={SHEAR_Y - 8} fill="#68c3dc" fontSize="9" letterSpacing="2">SHEAR LINE / 剪切线</text>

            {state.pins.map((pin, index) => (
              <PinColumn
                key={pin.id}
                pin={pin}
                x={PIN_X[index]}
                travel={TRAVEL[index]}
                selected={pin.id === state.selectedPin}
                pressure={pressure}
                falseSetActive={state.falseSetActive}
              />
            ))}

            <Pick
              x={PIN_X[state.selectedPin - 1]}
              pin={selected}
              travel={TRAVEL[state.selectedPin - 1]}
              pressure={pressure}
            />
          </g>

          <rect x="42" y="26" width="916" height="440" rx="18" fill="none" stroke="#2b5368" strokeWidth="1.4" />
          <rect x="49" y="33" width="902" height="426" rx="14" fill="none" stroke="#4ed9ff" strokeOpacity=".08" />

          <text x="62" y="474" fill="#5b8397" fontSize="9" letterSpacing="2">KEYWAY BED · PICK CHANNEL</text>
          <text x="938" y="474" fill="#5b8397" fontSize="9" letterSpacing="2" textAnchor="end">TORQUE {(state.torque).toFixed(0)}%</text>

          {Array.from({ length: 23 }).map((_, index) => (
            <line
              key={`scale-${index}`}
              x1={72 + index * 38}
              y1="458"
              x2={72 + index * 38}
              y2={index % 5 === 0 ? 446 : 451}
              stroke="#5c7f91"
              strokeOpacity={index % 5 === 0 ? 0.7 : 0.35}
              strokeWidth="1"
            />
          ))}
        </svg>

        <div className="xray-state-badge" style={{ borderColor: `${stateColor(selected.state)}66` }}>
          <span>P-{String(selected.id).padStart(2, '0')}</span>
          <strong style={{ color: stateColor(selected.state) }}>{PIN_STATE_LABEL[selected.state]}</strong>
        </div>
        <div className="drag-hint">
          <span className="mouse-glyph" />
          左右选弹子 · 向上拖动上顶
        </div>
        {blind && (
          <div className="blind-veil xray-veil">
            <div className="blind-veil-grid" />
            <div className="blind-veil-copy">
              <span className="blind-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A9.8 9.8 0 0112 5c5 0 8.6 4.7 9.5 7a12.4 12.4 0 01-3 4.2M6.1 6.3A13.7 13.7 0 002.5 12c.9 2.3 4.5 7 9.5 7 1.4 0 2.7-.4 3.9-1" />
                </svg>
              </span>
              <strong>X 光遮罩已开启</strong>
              <em>在此区域拖动仍可上顶 · 仅凭阻力仪表与声音</em>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function PinColumn({
  pin,
  x,
  travel,
  selected,
  pressure,
  falseSetActive,
}: {
  pin: PinModel
  x: number
  travel: number
  selected: boolean
  pressure: number
  falseSetActive: boolean
}) {
  const color = stateColor(pin.state)
  const gapY = pin.state === 'set' ? SHEAR_Y : SHEAR_Y + travel * (1 - pin.lift)
  const driverHeight = 94
  const driverTop = gapY - driverHeight
  const driverBottom = gapY
  const keyTop = gapY + 4
  const keyBottom = 450 - pin.lift * travel
  const springStart = 47
  const springEnd = Math.max(springStart + 14, driverTop - 8)
  const isBinding = pin.state === 'binding'
  const isJammed = pin.state === 'jammed'
  const isSet = pin.state === 'set'
  const isFalseSet = pin.state === 'falseSet'
  const isOverset = pin.state === 'overset'
  const wobble = isBinding && pressure > 0.05 ? Math.sin(pin.lift * 90) * 2.1 * pressure : 0

  return (
    <g>
      <rect x={x - 39} y="36" width="78" height="424" rx="15" fill="#030b12" stroke="#183a4c" strokeWidth="1" />
      <rect x={x - 31} y="42" width="62" height="412" rx="11" fill="#06131e" stroke={color} strokeOpacity=".13" />

      {selected && (
        <rect
          x={x - 38}
          y="35"
          width="76"
          height="426"
          rx="15"
          fill="none"
          stroke="#7de8ff"
          strokeOpacity=".22"
          strokeWidth="1"
          strokeDasharray="5 8"
        />
      )}

      <path d={springPath(x, springStart, springEnd, 11)} fill="none" stroke="#8ba9b7" strokeWidth="2" strokeOpacity=".75" />
      <rect x={x - 23} y="43" width="46" height="5" rx="2.5" fill="#5d7888" />
      <circle cx={x} cy={driverTop + 5} r="5.5" fill="#264254" stroke="#7b9cab" strokeWidth="1" />

      <g transform={`translate(${wobble} 0)`}>
        {pin.isSpool ? (
          <path
            d={spoolPath(x, driverTop, driverHeight)}
            fill="url(#driverMetal)"
            stroke={color}
            strokeWidth={isBinding || isFalseSet ? 2 : 1}
            filter={isFalseSet ? 'url(#xrayGlow)' : undefined}
          />
        ) : (
          <rect
            x={x - 13}
            y={driverTop}
            width="26"
            height={driverHeight}
            rx="6"
            fill="url(#driverMetal)"
            stroke={color}
            strokeWidth={isBinding || isJammed ? 2 : 1}
            filter={isBinding ? 'url(#softGlow)' : undefined}
          />
        )}
        <line x1={x - 5} y1={driverTop + 7} x2={x - 5} y2={driverBottom - 7} stroke="#effdff" strokeOpacity=".46" strokeWidth="1" />

        <path
          d={`M ${x - 13} ${keyTop + 3} Q ${x - 15} ${keyBottom} ${x - 10} ${keyBottom} L ${x + 10} ${keyBottom} Q ${x + 15} ${keyBottom} ${x + 13} ${keyTop + 3} Z`}
          fill="url(#keyMetal)"
          stroke={color}
          strokeWidth={isBinding ? 1.7 : 0.9}
          opacity={0.92}
        />
        <line x1={x - 4} y1={keyTop + 9} x2={x - 4} y2={keyBottom - 5} stroke="#fff1c9" strokeOpacity=".42" strokeWidth="1" />

        {isSet && (
          <g filter="url(#xrayGlow)">
            <line x1={x - 32} y1={SHEAR_Y} x2={x + 32} y2={SHEAR_Y} stroke="#4cf0ae" strokeWidth="3" />
            <rect x={x - 16} y={SHEAR_Y - 3} width="32" height="6" rx="3" fill="#4cf0ae" />
            <text x={x + 40} y={SHEAR_Y + 4} fill="#4cf0ae" fontSize="9" letterSpacing="1">SET</text>
          </g>
        )}

        {isBinding && (
          <g className="binding-fx">
            <circle cx={x} cy={gapY} r="27" fill="none" stroke="#ff8a45" strokeWidth="1.2" strokeDasharray="3 6" filter="url(#xrayGlow)" />
            <path d={`M ${x - 55} ${gapY} l 12 -5 v 10 z`} fill="#ff8a45" />
            <path d={`M ${x + 55} ${gapY} l -12 -5 v 10 z`} fill="#ff8a45" />
            <line x1={x - 43} y1={gapY} x2={x - 20} y2={gapY} stroke="#ff8a45" strokeWidth="1" />
            <line x1={x + 20} y1={gapY} x2={x + 43} y2={gapY} stroke="#ff8a45" strokeWidth="1" />
          </g>
        )}

        {isJammed && (
          <g>
            <rect x={x - 30} y={SHEAR_Y - 50} width="60" height="18" rx="4" fill="#6e43b7" fillOpacity=".32" stroke="#a98cff" />
            <text x={x} y={SHEAR_Y - 37} textAnchor="middle" fill="#d8caff" fontSize="8" letterSpacing="1">OVERLOAD</text>
          </g>
        )}

        {isOverset && (
          <g>
            <path d={`M ${x} ${gapY - 32} l -8 18 h 16 z`} fill="#ffc857" />
            <text x={x + 14} y={gapY - 22} fill="#ffc857" fontSize="9" letterSpacing="1">OVERSET</text>
          </g>
        )}

        {isFalseSet && falseSetActive && (
          <g>
            <rect x={x - 34} y={SHEAR_Y + 28} width="68" height="18" rx="4" fill="#a98cff" fillOpacity=".16" stroke="#a98cff" />
            <text x={x} y={SHEAR_Y + 41} textAnchor="middle" fill="#d0c1ff" fontSize="8" letterSpacing="1">FALSE SET</text>
          </g>
        )}
      </g>

      {isBinding && pressure > 0.04 && (
        <g className="friction-particles">
          <circle cx={x - 18} cy={gapY + 16} r="1.6" fill="#ffc08e" />
          <circle cx={x + 14} cy={gapY - 20} r="1.2" fill="#ff9b63" />
          <circle cx={x + 24} cy={gapY + 12} r="1" fill="#ffd0a8" />
        </g>
      )}

      <text x={x} y="22" textAnchor="middle" fill={selected ? '#c7f5ff' : '#6f929f'} fontSize="10" letterSpacing="1.4">
        P{String(pin.id).padStart(2, '0')}
      </text>
      <text x={x} y="488" textAnchor="middle" fill="#54788a" fontSize="8" letterSpacing="1">
        {pin.keyPinLength.toFixed(2)} mm
      </text>
    </g>
  )
}

function Pick({ x, pin, travel, pressure }: { x: number; pin: PinModel; travel: number; pressure: number }) {
  const keyBottom = 450 - pin.lift * travel
  const tipY = Math.min(478, keyBottom + 2)
  const lift = Math.round(pressure * 100)
  return (
    <g className="pick-assembly">
      <line x1={x} y1={tipY + 2} x2={x} y2="492" stroke="#2b9eb4" strokeWidth="2" strokeOpacity=".25" />
      <path d={`M ${x - 7} ${tipY + 4} L ${x} ${tipY - 8} L ${x + 7} ${tipY + 4} L ${x + 4} ${tipY + 14} L ${x - 4} ${tipY + 14} Z`} fill="url(#pickMetal)" filter="url(#xrayGlow)" />
      <rect x={x - 3} y={tipY + 12} width="6" height={Math.max(8, 480 - tipY)} rx="3" fill="#256e81" />
      <circle cx={x} cy={tipY - 2} r="3.4" fill="#e6feff" filter="url(#xrayGlow)" />
      <rect x={x - 24} y="478" width="48" height="13" rx="5" fill="#07141e" stroke="#5dc6d8" strokeOpacity=".35" />
      <text x={x} y="487.5" textAnchor="middle" fill="#8cd8e8" fontSize="7" letterSpacing="1">
        FORCE {lift}%
      </text>
    </g>
  )
}

function springPath(x: number, startY: number, endY: number, turns: number): string {
  const height = endY - startY
  if (height <= 0) return ''
  const segment = height / (turns * 2)
  let path = `M ${x} ${startY}`
  for (let index = 0; index < turns * 2; index += 1) {
    const y = startY + segment * (index + 0.5)
    const dx = index % 2 === 0 ? 12 : -12
    path += ` L ${x + dx} ${y}`
  }
  path += ` L ${x} ${endY}`
  return path
}

function spoolPath(x: number, top: number, height: number): string {
  const waistStart = top + height * 0.35
  const waistEnd = top + height * 0.65
  return [
    `M ${x - 14} ${top + 4}`,
    `Q ${x - 14} ${top} ${x - 8} ${top}`,
    `L ${x + 8} ${top}`,
    `Q ${x + 14} ${top} ${x + 14} ${top + 4}`,
    `L ${x + 10} ${waistStart}`,
    `Q ${x + 5} ${waistStart + 4} ${x + 5} ${waistStart + 8}`,
    `L ${x + 5} ${waistEnd - 8}`,
    `Q ${x + 5} ${waistEnd - 4} ${x + 10} ${waistEnd}`,
    `L ${x + 14} ${top + height - 4}`,
    `Q ${x + 14} ${top + height} ${x + 8} ${top + height}`,
    `L ${x - 8} ${top + height}`,
    `Q ${x - 14} ${top + height} ${x - 14} ${top + height - 4}`,
    `L ${x - 10} ${waistEnd}`,
    `Q ${x - 5} ${waistEnd - 4} ${x - 5} ${waistEnd - 8}`,
    `L ${x - 5} ${waistStart + 8}`,
    `Q ${x - 5} ${waistStart + 4} ${x - 10} ${waistStart}`,
    'Z',
  ].join(' ')
}
