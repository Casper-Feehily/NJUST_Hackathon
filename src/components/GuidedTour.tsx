import { useEffect, useRef, useState } from 'react'
import { LabBrand } from './LabBrand'
import './GuidedTour.css'

export function GuidedTour({ onExplore }: { onExplore: () => void }) {
  const [inside, setInside] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const interacted = useRef(false)
  useEffect(() => {
    if (interacted.current) heading.current?.focus({ preventScroll: true })
  }, [inside])

  function turnPage() {
    interacted.current = true
    setInside(current => !current)
  }

  return <div className="tour-shell">
    <main className="tour-main">
      <header className="tour-banner"><LabBrand heading={false} /></header>
      <article className="tour-card" aria-labelledby="tour-title">
        <div key={String(inside)} className="tour-page">
          <h1 id="tour-title" tabIndex={-1} ref={heading}>{inside ? '钥匙孔上方，排着五列小柱子' : '转动钥匙时，锁芯里发生了什么？'}</h1>
          <p className="tour-lead">{inside ? '这些小柱子叫弹子。仔细看每列两边的青色细线：它们勾出金属里一条窄窄的圆柱形通道，小柱子可以沿着它上下移动。顺着蓝色虚线看过去，现在穿过这条线的是银色的一段。' : '把钥匙插进门锁，轻轻一转，门就开了。这个动作很熟悉，可钥匙伸进锁里的那一截，我们平时看不见。'}</p>
        </div>
        <figure className="tour-figure tour-cutaway">
          <svg viewBox="0 0 360 155" role="img" aria-label={inside ? '五列弹子穿过蓝色分界线，银色和金色的接缝位于线下方' : '锁壳正面，中央是圆形锁芯和钥匙孔'}>
            <g className="tour-layer" opacity={inside ? 1 : 0}>
              <rect x="36" y="18" width="288" height="111" rx="12" fill="#204255"/>
              {[81,130,179,228,277].map((x,i) => {
                const joint = [89,102,83,97,91][i]
                return <g key={x}><rect x={x-15} y="24" width="30" height="100" rx="3" fill="#07151d" stroke="#71d9dd"/><rect x={x-9} y="29" width="18" height={joint-29} rx="4" fill="#abc7d3"/><rect x={x-9} y={joint+2} width="18" height={120-joint} rx="3" fill="#edc681"/></g>
              })}
              <path d="M27 74H333" stroke="#59dfff" strokeWidth="3" strokeDasharray="6 4"/>
            </g>
            <g className="tour-layer" opacity={inside ? 0 : 1}>
              <rect x="36" y="18" width="288" height="111" rx="12" fill="#173648" stroke="#4a7186"/>
              <circle cx="180" cy="74" r="46" fill="#375668" stroke="#a8cad8" strokeWidth="2"/>
              <path d="M176 50h10v17l-6 7 5 6-6 8v11h-6V78l4-6-4-7z" fill="#071622"/>
            </g>
          </svg>
          <figcaption>{inside ? '侧面剖开看 · 蓝线是内锁芯与外壳的分界' : '从正面看 · 中间的圆筒会随钥匙转动'}</figcaption>
        </figure>
        <div key={'action'+inside} className="tour-page">
          {inside ? <>
            <p className="tour-bridge"><strong>为什么锁匠用两根小棍也能开锁？</strong> 一根让锁芯有转动的趋势，另一根叫探针，一次只作用于一组弹子。</p>
            <p>钥匙能让五组弹子的接缝同时对齐。探针一次只能顶一组，为什么最后五组还是能到位？</p>
          </> : <p className="tour-bridge">钥匙上高低不同的齿，会把锁里的五组小柱子托到各自的高度。五组上下两段的接缝同时对齐锁芯与外壳的分界时，锁芯就能跟着钥匙转动。</p>}
          <p>{inside ? '接下来沿小柱子往下看，比较两个样本：把其中一个孔移近一点，哪一列会先碰到孔壁？你可以在同一个窗口测出两次距离。' : '试着让锁壳变透明，从侧面看看钥匙孔上方藏着什么。'}</p>
          <div className="tour-actions">
            <button type="button" className="tour-primary" onClick={inside ? onExplore : turnPage}>{inside ? '比较两把模型锁' : '透过锁壳看一眼'} →</button>
            <button type="button" className="tour-link" onClick={inside ? turnPage : onExplore}>{inside ? '回看正面' : '直接去实验台'}</button>
          </div>
        </div>
      </article>
    </main>
  </div>
}
