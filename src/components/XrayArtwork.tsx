import type { ReactNode } from 'react'

export const PIN_X = [150, 320, 490, 660, 830]
export const TRAVEL = [58, 75, 64, 82, 61]
export const SHEAR_Y = 250
export const PIN_REST_BOTTOM = 450
export const DRIVER_HEIGHT = 94
export const SPRING_START = 47

export function XrayFrame({ children }: { children: ReactNode }) {
  return (
    <>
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
        <rect x="64" y={SHEAR_Y} width="872" height="216" fill="url(#plugSteel)" />
        <rect x="64" y={SHEAR_Y} width="872" height="9" fill="#06131d" fillOpacity=".55" />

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

        {children}
      </g>

      <rect x="42" y="26" width="916" height="440" rx="18" fill="none" stroke="#2b5368" strokeWidth="1.4" />
      <rect x="49" y="33" width="902" height="426" rx="14" fill="none" stroke="#4ed9ff" strokeOpacity=".08" />
    </>
  )
}

export function XrayShearLine({ dashed = false }: { dashed?: boolean }) {
  return (
    <>
      <line
        x1="42" y1={SHEAR_Y} x2="958" y2={SHEAR_Y}
        stroke="#4ed9ff"
        strokeWidth={dashed ? 2.4 : 1.2}
        strokeOpacity={dashed ? 1 : .45}
        strokeDasharray={dashed ? '10 8' : undefined}
        className="xray-shear-line"
      />
      <line x1="42" y1={SHEAR_Y} x2="958" y2={SHEAR_Y} stroke="#4ed9ff" strokeWidth="5" strokeOpacity=".06" />
      {dashed ? (
        <text x="945" y={SHEAR_Y - 10} textAnchor="end" fill="#82e2ff" fontSize="18">剪切线</text>
      ) : (
        <text x="72" y={SHEAR_Y - 8} fill="#68c3dc" fontSize="9" letterSpacing="2">SHEAR LINE / 剪切线</text>
      )}
    </>
  )
}

export function XrayPinChannel({ x, color }: { x: number; color: string }) {
  return (
    <>
      <rect x={x - 39} y="36" width="78" height="424" rx="15" fill="#030b12" stroke="#183a4c" strokeWidth="1" />
      <rect x={x - 31} y="42" width="62" height="412" rx="11" fill="#06131e" stroke={color} strokeOpacity=".13" />
    </>
  )
}

export function XraySpring({ x, endY, className }: { x: number; endY: number; className?: string }) {
  return (
    <>
      <path
        className={className}
        d={springPath(x, SPRING_START, Math.max(SPRING_START + 14, endY), 11)}
        fill="none" stroke="#8ba9b7" strokeWidth="2" strokeOpacity=".75"
      />
      <rect x={x - 23} y="43" width="46" height="5" rx="2.5" fill="#5d7888" />
    </>
  )
}

export function XrayDriverPin({
  x, bottom, color, strong, glow,
}: {
  x: number; bottom: number; color: string; strong?: boolean; glow?: boolean
}) {
  const top = bottom - DRIVER_HEIGHT

  return (
    <>
      <rect
        x={x - 13} y={top} width="26" height={DRIVER_HEIGHT} rx="6"
        fill="url(#driverMetal)" stroke={color} strokeWidth={strong ? 2 : 1}
        filter={glow ? 'url(#softGlow)' : undefined}
      />
      <line x1={x - 5} y1={top + 7} x2={x - 5} y2={bottom - 7} stroke="#effdff" strokeOpacity=".46" strokeWidth="1" />
    </>
  )
}

export function XrayLowerPin({ x, top, bottom, color, strong }: {
  x: number; top: number; bottom: number; color: string; strong?: boolean
}) {
  return (
    <>
      <path
        d={`M ${x - 13} ${top} Q ${x - 15} ${bottom} ${x - 10} ${bottom} L ${x + 10} ${bottom} Q ${x + 15} ${bottom} ${x + 13} ${top} Z`}
        fill="url(#keyMetal)" stroke={color} strokeWidth={strong ? 1.7 : .9} opacity={0.92}
      />
      <line x1={x - 4} y1={top + 6} x2={x - 4} y2={bottom - 5} stroke="#fff1c9" strokeOpacity=".42" strokeWidth="1" />
    </>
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
