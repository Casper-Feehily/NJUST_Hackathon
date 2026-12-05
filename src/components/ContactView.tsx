export const centered = [0, 0, 0, 0, 0]
// Lengths in the local cross-section model are in micrometres.
const boreRadius = 30
const pinRadius = 10
const initialGap = boreRadius - pinRadius

export function measure(offsets: number[]) {
  const gaps = offsets.map(leftShift => initialGap - leftShift)
  const travel = Math.min(...gaps)
  const first = gaps.flatMap((gap, i) => gap === travel ? [i + 1] : [])
  return { travel, first }
}

export function columns(ids: number[]) {
  return ids.length === 5 ? '五列同时' : '第 ' + ids.join('、') + ' 列'
}

function Bore({ offset, travel, marks = false }: { offset: number; travel: number; marks?: boolean }) {
  const design = 52
  const actual = design - offset
  return <svg className="bore-drawing" viewBox="0 0 104 76" aria-hidden="true">
    <rect x="1" y="2" width="102" height="72" rx="5" fill="#244553" />
    <g className="bore-moving" style={{ transform: `translateX(${-offset}px)` }}>
      <circle cx={design} cy="38" r={boreRadius} fill="#07151d" stroke="#71d9dd" strokeWidth="1.3"/>
    </g>
    <circle className="bore-moving" cx={design} cy="38" r={pinRadius} fill="#e4b577" style={{ transform: `translateX(${travel}px)` }}/>
    {marks && <>
      <path d={`M${design} 5v64`} stroke="#f0f4ff" strokeDasharray="2 3" strokeWidth=".8"/>
      <path d={`M${actual-3} 38h6m-3 -3v6`} stroke="#70e0e8" strokeWidth="1.5"/>
      <path d={`M${design+pinRadius+travel} 38H${actual+boreRadius}`} stroke="#fff" strokeWidth="1.1"/>
    </>}
  </svg>
}

export function ContactView({ title, offsets, ran }: { title: string; offsets: number[]; ran: boolean }) {
  const { travel, first } = measure(offsets)
  return <figure className="study-figure">
    <figcaption>{title}<small>{ran ? '定格 · 第一次接触' : '起点 · 相对移动前'}</small></figcaption>
    <div className="study-columns">{offsets.map((offset,i) => {
      const gap = initialGap - offset - (ran ? travel : 0)
      return <div key={i} className="study-column">
        <b>第 {i+1} 列</b><Bore offset={offset} travel={ran ? travel : 0}/>
        <span data-hit={ran && first.includes(i+1)}>{gap === 0 ? '已接触' : `余 ${gap} μm`}</span>
      </div>
    })}</div>
    <p className="study-scale">金色圆面是弹子，青色圆周是孔壁。各列相对移动方向相同 →</p>
  </figure>
}
