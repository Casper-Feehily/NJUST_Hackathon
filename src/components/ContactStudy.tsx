import { useEffect, useRef, useState } from 'react'
import { KeyDemo } from './KeyDemo'
import { TopBar } from './TopBar'
import { PrincipleModal } from './PrincipleModal'
import './ContactStudy.css'

const labels = [
  ['认识锁芯', '钥匙演示'], ['认清孔壁', '放大一列'], ['对照观察', '比较 A 与 B'],
  ['测量实验台', '改变偏差大小'], ['验证实验台', '改变偏差位置'],
]
const centered = [0, 0, 0, 0, 0]
const sampleB = [0, 0, 8, 0, 0]
// Lengths in the local cross-section model are in micrometres.
const boreRadius = 30
const pinRadius = 10
const initialGap = boreRadius - pinRadius

function measure(offsets: number[]) {
  const gaps = offsets.map(leftShift => initialGap - leftShift)
  const travel = Math.min(...gaps)
  const first = gaps.flatMap((gap, i) => gap === travel ? [i + 1] : [])
  return { travel, first }
}

function columns(ids: number[]) {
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

function ContactView({ title, offsets, ran }: { title: string; offsets: number[]; ran: boolean }) {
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

function Anatomy({ next }: { next: () => void }) {
  const [shifted, setShifted] = useState(false)
  return <>
    <p>刚才从侧面看到了五列上下移动的弹子。现在沿其中一列的长轴往下看：圆柱形的弹子变成一个金色圆面，沿锁芯与外壳交界处的横截面看，弹子周围的孔口呈圆形。下面取外壳一侧的孔口作参照。钥匙插入的入口在锁芯正面，这里放大的是其中一个弹子孔。</p>
    <figure className="study-figure anatomy">
      <div className="anatomy-pair">
        <svg viewBox="0 0 104 65" role="img" aria-label="侧切面，一根弹子位于两侧孔壁之间，箭头沿着弹子的长轴向下看">
          <rect x="8" y="18" width="88" height="42" rx="3" fill="#244553"/>
          <path d="M35 18h34v42H35z" fill="#07151d"/>
          <path d="M35 18v42m34-42v42" stroke="#71d9dd" strokeWidth="1.3"/>
          <rect x="46" y="20" width="12" height="40" rx="2" fill="#e4b577"/>
          <path d="M52 2v13m-4-4 4 4 4-4" fill="none" stroke="#e7f4fa" strokeWidth="2"/>
        </svg>
        <small>侧切面 · 沿箭头向下看</small>
        <Bore offset={shifted ? 8 : 0} travel={0} marks/>
        <small>横截面 · 同一列的孔口</small>
      </div>
      <figcaption><strong>一列弹子的横截面</strong>
        <span><b>孔</b> · 青色圆周以内，是金属上钻出的圆柱形通道，弹子装在里面。</span>
        <span><b>孔壁</b> · 通道四周的金属内表面。横切一刀，它在图上留下青色圆周。</span>
        <span><b>孔位</b> · 孔的中心在哪里。虚线标出设计中心线，青色十字标出实际孔心。</span>
        <span><b>间隙</b> · 看右侧白色短线，从弹子边缘量到孔壁，就是向右运动前还剩的距离。</span>
      </figcaption>
    </figure>
    <button className="secondary-button" onClick={() => setShifted(v => !v)}>{shifted ? '把孔移回设计位置' : '让孔心向左偏 8 μm'}</button>
    <p className="study-feedback" aria-live="polite">{shifted ? '弹子留在原处，孔和孔壁一起向左移。右边孔壁靠近弹子，白线从 20 缩短到 12 微米。孔的直径始终相同。' : '此时孔心落在设计线上。右侧间隙是 20 微米（μm），1 毫米等于 1000 微米。试着移动孔心，看哪一段距离改变了。'}</p>
    <button className="primary-button" onClick={next}>把这一列放回五列中，比较谁先接触 →</button>
  </>
}

function Reading({ title, travel, first }: { title: string; travel: number; first: number[] }) {
  return <li><strong>{title}</strong><span>移动 {travel} μm 后，{columns(first)}接触</span></li>
}

const titles = ['', '锁里究竟是哪一个孔？', '有一个孔偏了，五列还会一起碰到吗？', '孔心多偏一点，还要移动多远才会碰到？', '先碰到，是因为它排在第 3 列吗？']

export function ContactStudy({ onFree }: { onFree: (stage: number) => void }) {
  const [stage, setStage] = useState(0)
  const [furthest, setFurthest] = useState(0)
  const [handbook, setHandbook] = useState(false)
  const [demoDone, setDemoDone] = useState(false)
  const [samples, setSamples] = useState(0)
  const [offset, setOffset] = useState(8)
  const [trials, setTrials] = useState<number[]>([])
  const lastMeasured = trials[trials.length - 1] ?? null
  const [estimate, setEstimate] = useState('')
  const [variant, setVariant] = useState(0)
  const [verified, setVerified] = useState(0)
  const [prediction, setPrediction] = useState<number | null>(null)
  const [tested, setTested] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [stage])
  function go(next: number) {
    if (next === 4 && lastMeasured !== null) setOffset(lastMeasured)
    setFurthest(current => Math.max(current, next))
    setStage(next)
  }
  const completed = new Set(Array.from({length: furthest}, (_,i) => i))
  if (demoDone) completed.add(0)
  if (verified === 2) completed.add(4)
  const measurementOffsets = [0,0,offset,0,0]
  const frozenOffset = lastMeasured ?? 8
  const verifyOffsets = [frozenOffset,0,variant === 1 ? frozenOffset : 0,0,0]
  const actual = measure(verifyOffsets)
  const known = tested && prediction === actual.first.length
  const measured = lastMeasured === offset
  function resetVerification() {
    setVariant(0); setVerified(0); setPrediction(null); setTested(false)
  }
  return <div className="app-shell">
    <TopBar stage={stage} blind={false} completed={completed} muted={false} onStage={go} studyLimit={furthest}
      onOpenPrinciple={() => setHandbook(true)} studyLabels={labels}/>
    {stage === 0 ? <KeyDemo onComplete={() => setDemoDone(true)} onStartExperiment={() => go(1)}/> :
      <main key={stage} className="study-scroll"><article className="study-sheet">
        <p className="study-question">{stage < 3 ? '研究问题 · 孔的位置会怎样改变第一次接触？' : '实验台 · 保持孔径、弹子直径和相对运动方向相同'}</p>
        <h1 ref={heading} tabIndex={-1}>{titles[stage]}</h1>
        {stage === 1 && <Anatomy next={() => go(2)}/>}
        {stage === 2 && <>
          <p>把五个弹子孔排开，从刚才的方向看。模型用一小段向右的相对移动表示锁芯刚开始转动，各列移动相同距离，第一处间隙合上就停。先记录 A，再只移动 B 的第 3 个孔。</p>
          <ContactView title="A · 五个孔都在设计位置" offsets={centered} ran={samples >= 1}/>
          {samples === 0 && <button className="primary-button" onClick={() => setSamples(1)}>让 A 移动到第一次接触</button>}
          {samples >= 1 && <>
            <p>A 的五处间隙都是 20 μm，刚才五列同时接触。B 的第 3 个孔向左偏了 8 μm。先看它的起始间隙，再决定你觉得哪一列会先碰到。</p>
            <ContactView title="B · 只把第 3 个孔向左移 8 μm" offsets={sampleB} ran={samples === 2}/>
            {samples === 1 && <button className="primary-button" onClick={() => setSamples(2)}>用同样的方法测 B</button>}
          </>}
          {samples === 2 && <div className="study-feedback"><strong>两次记录留下了一个新问题</strong>
            <p>A 移动 20 μm 才接触；B 移动 12 μm，第 3 列就碰到了。孔偏了 8 μm，接触距离也缩短了 8 μm。如果偏差再大一点，接触距离还会缩短同样多吗？</p>
            <button className="primary-button" onClick={() => go(3)}>带着 A、B 的读数进入测量实验台 →</button></div>}
        </>}
        {stage === 3 && <>
          <p>用 B 接着做。保留第 3 列作为样本，只改变它的孔心向左偏多少。先用滑块选一个不同于 8 μm 的数，读出右侧间隙，预测要移动多远才会碰到。</p>
          <label className="study-slider">第 3 个孔向左偏移 <output>{offset} μm</output>
            <input type="range" min="1" max="18" value={offset} onChange={e => { setOffset(Number(e.target.value)); setEstimate('') }}/>
          </label>
          <ContactView title="可调样本 · 读出接触前后的间隙" offsets={measurementOffsets} ran={measured}/>
          <label className="study-estimate">我预计移动 <input type="number" min="0" max="20" placeholder="可选" value={estimate} disabled={measured} onChange={e => setEstimate(e.target.value)}/> μm 时接触</label>
          <button className="secondary-button" disabled={offset === 8 || measured} onClick={() => { setTrials(previous => [...previous.filter(n => n !== offset), offset]); resetVerification() }}>测量并记录第一次接触</button>
          <ul className="reading-list"><Reading title="A · 偏移 0 μm" {...measure(centered)}/><Reading title="B · 偏移 8 μm" {...measure(sampleB)}/>
            {trials.map(n => <Reading key={n} title={`我的样本 · 偏移 ${n} μm`} {...measure([0,0,n,0,0])}/>)}</ul>
          {measured && <div className="study-feedback" role="status"><p>{estimate !== '' && `你预计移动 ${estimate} μm。实际移动了 ${initialGap-offset} μm。`}在你选的条件下，20 − {offset} = {initialGap-offset} μm。右侧原本留出的间隙，就是刚好接触所需的相对移动距离。</p>
            <p>这几次都是第 3 列先碰到。把同样的偏差移给第 1 列，结果会跟着换吗？</p>
            <button className="primary-button" onClick={() => go(4)}>保留 {offset} μm，去验证位置的影响 →</button></div>}
        </>}
        {stage === 4 && <>
          <p>{variant === 0 ? `沿用你测过的 ${frozenOffset} μm。把第 3 个孔移回中心，将同样的偏差放到第 1 个孔。观察各列间隙，预测有几列会最先接触。` :
            `刚才换到第 1 列后，接触距离仍是 ${initialGap-frozenOffset} μm。现在让第 1、3 个孔都向左偏 ${frozenOffset} μm。如果最短间隙一样大，还只会有一列先碰到吗？`}</p>
          <ContactView title={variant === 0 ? '验证一 · 转移相同的偏差' : '验证二 · 制造两个同样小的间隙'} offsets={verifyOffsets} ran={tested}/>
          <div className="study-answer"><strong>我的预测 · 最先碰到的有几列？</strong><div className="study-actions">
            {[1,2,5].map(n => <button className="secondary-button" key={n} aria-pressed={prediction===n} onClick={() => { setPrediction(n); setTested(false) }}>{n} 列</button>)}
          </div></div>
          <button className="secondary-button" disabled={prediction===null || tested} onClick={() => { setTested(true); if (prediction===actual.first.length) setVerified(variant+1) }}>运行样本，对照我的预测</button>
          {tested && <div className="study-feedback" role="status">
            <p>你预测 {prediction} 列。移动 {actual.travel} μm 后，{columns(actual.first)}接触，共 {actual.first.length} 列。{!known && '再看看哪些列的右侧间隙同时归零，然后修正预测。'}</p>
            {known && variant===0 && <button className="primary-button" onClick={() => { setVariant(1); setPrediction(null); setTested(false) }}>再给第 3 个孔同样的偏差 →</button>}
            {known && variant===1 && <><strong>你的发现</strong><p>孔位改变了运动方向上的间隙。最短间隙决定第一次接触的距离，同样短的间隙可以同时合上。</p>
              <p>现在可以自己选问题。自由实验台把多个孔一起放回锁芯：你可以改变加工公差，在显微镜里追踪同一列，检查不同档位怎样改变它离设计位置的距离。</p>
              <button className="primary-button" onClick={() => onFree(3)}>带着这个问题进入自由实验台 →</button></>}
          </div>}
        </>}
      </article></main>}
    {handbook && <PrincipleModal onClose={() => setHandbook(false)}/>}
  </div>
}
