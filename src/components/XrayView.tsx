import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { LockState, PinModel } from '../core/lock'
import { PIN_STATE_LABEL, stateColor } from '../data/stages'
import {
  DRIVER_HEIGHT, PIN_REST_BOTTOM, PIN_X, SHEAR_Y, TRAVEL, XrayDriverPin, XrayFrame, XrayLowerPin,
  XrayPinChannel, XrayShearLine, XraySpring,
} from './XrayArtwork'

interface XrayViewProps {
  state: LockState
  pressure: number
  blind: boolean
  onSelectPin: (id: number) => void
  onPressure: (value: number) => void
  onRelease: () => void
  onExplainDeadlock?: () => void
}

const DEADLOCK_OBSERVATION = '发现了吗？5 根弹子同时卡住，谁也先到不了剪切线。'

export function XrayView({ state, pressure, blind, onSelectPin, onPressure, onRelease, onExplainDeadlock }: XrayViewProps) {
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
          <XrayFrame>
            <XrayShearLine />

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
          </XrayFrame>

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

      <div className="sr-only" role="status">
        {onExplainDeadlock ? DEADLOCK_OBSERVATION : ''}
      </div>
      {onExplainDeadlock && (
        <div className="experiment-discovery">
          <p>{DEADLOCK_OBSERVATION}</p>
          <button type="button" onClick={onExplainDeadlock} aria-haspopup="dialog">
            点这里看为什么 <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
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
  const driverTop = gapY - DRIVER_HEIGHT
  const keyTop = gapY + 4
  const keyBottom = PIN_REST_BOTTOM - pin.lift * travel
  const isBinding = pin.state === 'binding'
  const isJammed = pin.state === 'jammed'
  const isSet = pin.state === 'set'
  const isFalseSet = pin.state === 'falseSet'
  const isOverset = pin.state === 'overset'
  const wobble = isBinding && pressure > 0.05 ? Math.sin(pin.lift * 90) * 2.1 * pressure : 0

  return (
    <g>
      <XrayPinChannel x={x} color={color} />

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

      <XraySpring x={x} endY={driverTop - 8} />
      <circle cx={x} cy={driverTop + 5} r="5.5" fill="#264254" stroke="#7b9cab" strokeWidth="1" />

      <g transform={`translate(${wobble} 0)`}>
        {pin.isSpool ? (
          <>
            <path
              d={spoolPath(x, driverTop, DRIVER_HEIGHT)}
              fill="url(#driverMetal)"
              stroke={color}
              strokeWidth={isBinding || isFalseSet ? 2 : 1}
              filter={isFalseSet ? 'url(#xrayGlow)' : undefined}
            />
            <line x1={x - 5} y1={driverTop + 7} x2={x - 5} y2={gapY - 7} stroke="#effdff" strokeOpacity=".46" strokeWidth="1" />
          </>
        ) : (
          <XrayDriverPin
            x={x}
            bottom={gapY}
            color={color}
            strong={isBinding || isJammed}
            glow={isBinding}
          />
        )}
        <XrayLowerPin
          x={x}
          top={keyTop + 3}
          bottom={keyBottom}
          color={color}
          strong={isBinding}
        />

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
  const keyBottom = PIN_REST_BOTTOM - pin.lift * travel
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
