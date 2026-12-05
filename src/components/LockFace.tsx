import type { CSSProperties, ReactNode } from 'react'
import type { LockState } from '../core/lock'

export function LockFace({ plugClassName, plugStyle, children }: {
  plugClassName: string
  plugStyle?: CSSProperties
  children: ReactNode
}) {
  return (
    <>
      <circle cx="120" cy="122" r="85" fill="#0b1c28" stroke="#315769" strokeWidth="2" />
      <circle cx="120" cy="122" r="65" fill="#040a12" stroke="#416274" />
      <path d="M120 43v11m79 68h-11m-68 79v-11m-79-68h11" stroke="#7296a8" strokeWidth="2" />
      <g className={plugClassName} style={plugStyle}>
        <circle cx="120" cy="122" r="58" fill="#15354a" stroke="#6bacc4" strokeWidth="2" />
        <path d="M120 70v10" stroke="#d3f5ff" strokeWidth="3" strokeLinecap="round" />
        <path d="M113 94h14v22l-5 5v27h-12v-28l3-6Z" fill="#050c13" stroke="#7eaabd" strokeWidth="1.5" />
        {children}
      </g>
    </>
  )
}

const MICRO_ANGLE_SCALE = 5
const CLOCKWISE_ARC = 'M120 19a103 103 0 0 1 103 103'
const COUNTER_ARC = 'M223 122a103 103 0 0 0-103-103'

export function TorqueFace({ state, color, blind }: {
  state: Pick<LockState, 'torque' | 'coreAngle' | 'counterRotation' | 'unlocked'>
  color: string
  blind: boolean
}) {
  const { torque, counterRotation, unlocked } = state
  const coreAngle = blind && !unlocked ? 0 : state.coreAngle
  const reverse = !blind && counterRotation > 0.02
  const accent = unlocked ? '#4cf0ae' : reverse ? '#c3a9ff' : color
  const displayAngle = unlocked ? coreAngle : coreAngle * MICRO_ANGLE_SCALE
  const toolDeflection = unlocked ? 0 : torque * 0.12
  const clockwise = !reverse

  return (
    <figure className="torque-face" data-core-angle={coreAngle} data-unlocked={unlocked}>
      <svg
        viewBox="0 0 240 246"
        role="img"
        aria-label={unlocked ? '锁孔端面，锁芯已转动 90 度' : reverse ? '锁孔端面，锁芯向回转动并反推扳手' : '锁孔端面，扳手顺时针施力'}
      >
        <LockFace plugClassName="torque-face__rotor" plugStyle={{ transform: `rotate(${displayAngle}deg)` }}>
          <g className="torque-face__tool" style={{ transform: `rotate(${toolDeflection}deg)` }}>
            <path d="M116 113v22q0 8 8 8h55" fill="none" stroke="#07131b" strokeWidth="14" strokeLinecap="round" />
            <path d="M116 113v22q0 8 8 8h55" fill="none" stroke="#f2c979" strokeWidth="8" strokeLinecap="round" />
            <path d="M131 143h41" stroke="#ad8346" strokeWidth="3" strokeLinecap="round" />
          </g>
        </LockFace>
        <path d={CLOCKWISE_ARC} fill="none" stroke="#265064" strokeWidth="3" />
        <path
          d={clockwise ? CLOCKWISE_ARC : COUNTER_ARC}
          fill="none"
          stroke={accent}
          strokeWidth="4"
          pathLength="100"
          strokeDasharray={clockwise && !unlocked ? `${torque} 100` : undefined}
        />
        <path
          d={clockwise ? 'm216 112 7 10 7-10' : 'm130 12-10 7 10 7'}
          fill="none"
          stroke={accent}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={unlocked || reverse ? 1 : torque / 100}
        />
      </svg>
      <figcaption>锁孔端面{!blind && !unlocked && ` · 小角度 ×${MICRO_ANGLE_SCALE}`}</figcaption>
    </figure>
  )
}
