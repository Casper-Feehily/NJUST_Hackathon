import { useEffect, useRef, useState } from 'react'
import { createLock, getBindingIds, STAGE_CONFIGS } from '../core/lock'
import { KeyDemo } from './KeyDemo'
import { TopBar } from './TopBar'
import { PrincipleModal } from './PrincipleModal'
import './ContactStudy.css'

const studyLabels = [
  ['认识锁芯', '钥匙演示'], ['观察 A', '孔位整齐'], ['对照 B', '孔位有偏差'],
  ['验证猜想', '互换孔位偏差'], ['辨认样本', '根据证据判断'],
]
const titles = ['', '先看孔位整齐的锁', '换一把孔位有偏差的锁', '总是第 3 列先碰到吗？', '只看记录，你能认出是哪把锁吗？']
const prompts = ['', '刚才从侧面看弹子被钥匙托起。现在换个角度，放大看每列弹子和孔壁之间的空隙。先看 A：五个孔都在设计的位置。轻转锁芯，在刚碰到孔壁时数一数，有几列同时碰到了？',
  '转动幅度和观察方法都与 A 相同，只把孔的位置错开一点。再观察刚接触的那一刻，和 A 比一比。',
  '在模型 B 中，第 3 列最先碰到。现在把第 1、3 列的孔位偏差互换，其他条件照旧。猜猜先碰到的还是第 3 列，还是会换成第 1 列？',
  '这里藏起了 A、B 中一把锁的孔位。你能看到它刚开始接触时五列的记录。用之前的发现判断它是哪一个样本。']
type StudyRecord = { count: number; ids: number[] }
type Answer = { label: string; value: number }

function StudyTrial({ stage, records, hiddenSample, onRecord, onNext }: {
  stage: number; hiddenSample: number; records: Record<number, StudyRecord>; onRecord: (entry: StudyRecord) => void; onNext: () => void
}) {
  const [ran, setRan] = useState(false)
  const [choice, setChoice] = useState<number | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const config = STAGE_CONFIGS[stage === 4 ? hiddenSample : stage === 1 ? 0 : 1]
  const offsets = [...config.offsets]
  if (stage === 3) [offsets[0], offsets[2]] = [offsets[2], offsets[0]]
  const ids = getBindingIds(createLock({ ...config, offsets }))
  const correct = stage === 4 ? hiddenSample : stage === 3 ? ids[0] : ids.length
  const matched = ran && choice === correct
  const options: Answer[] = stage === 4 ? [{ label: 'A · 孔位整齐', value: 0 }, { label: 'B · 孔位有偏差', value: 1 }]
    : stage === 3 ? [{ label: '第 1 列', value: 1 }, { label: '第 3 列', value: 3 }]
    : [{ label: '只有一列', value: 1 }, { label: '五列同时', value: 5 }]
  function answer(value: number) {
    setChoice(value)
    if (value === correct) onRecord({ count: ids.length, ids })
  }
  const result = ['', 'A 的五处间隙一样大，所以刚接触时，五列都碰到了。记下这个数，再看看 B。',
    'B 只有一列先碰到，其他四列还留着空隙。和 A 相比，只改变孔的位置，最先接触的列数就变了。',
    '最先接触的位置也跟着换到了第 1 列。决定先后的，是哪处间隙先合上。',
    '你根据接触记录认出了样本。回到最初的问题：在这两个模型中，孔位整齐时五列同时接触，孔位错开时一列先接触。']
  return <main className="study-scroll" key={stage}>
    <article className="study-sheet">
      <p className="study-question">我们在研究 · 孔的位置稍微偏一点，会改变五列弹子碰到孔壁的先后吗？</p>
      <h1 tabIndex={-1} ref={heading}>{titles[stage]}</h1>
      <p>{prompts[stage]}</p>
      <figure className="study-figure">
        <figcaption>{stage === 4 ? '隐藏孔位的接触记录' : '把五处间隙放大看'} <small>{ran ? '画面停在第一次接触' : '转动之前'}</small></figcaption>
        {stage !== 4 && <p>每一格是一列弹子。圆点代表弹子，右侧短线代表相邻孔壁，二者之间的空白就是间隙。图中距离已放大。</p>}
        <div className="study-columns">{offsets.map((offset, i) => {
          const gap = 24 - Math.abs(offset) / 2
          const travel = 24 - Math.max(...offsets.map(Math.abs)) / 2
          const hit = ran && ids.includes(i + 1)
          return <div className="study-column" key={i}>
            <b>第 {i + 1} 列</b>
            {stage !== 4 && <svg viewBox="0 0 85 60" aria-hidden="true">
              <path d={`M${36+gap} 9v42`} stroke="#87aabd" strokeWidth="4"/>
              <circle cx="26" cy="30" r="8" fill={hit ? '#ffc36d' : '#aed3e0'} style={{ transform: `translateX(${ran ? travel : 0}px)` }}/>
            </svg>}
            <span data-hit={hit}>{ran ? hit ? '已接触' : '有空隙' : stage === 4 ? '待查看' : '有空隙'}</span>
          </div>
        })}</div>
      </figure>
      {!ran ? <button className="primary-button" onClick={() => setRan(true)}>{stage === 4 ? '查看第一次接触的记录' : '轻转锁芯，停在第一次接触'}</button> :
        <div className="study-answer"><strong>{stage === 4 ? '这条记录来自哪把锁？' : stage === 3 ? '互换偏差后，哪一列先碰到？' : '画面停住时，有几列已经接触？'}</strong>
          <div className="study-actions">{options.map(o => <button key={o.value} className="secondary-button" aria-pressed={choice === o.value} onClick={() => answer(o.value)}>{o.label}</button>)}</div>
        </div>}
      <div aria-live="polite">{choice !== null && <p className="study-feedback">{matched ? result[stage] : stage === 4 ? '再数数写着「已接触」的列。A 的五处间隙相同，B 的间隙有大有小。' : '再看每列下面的文字。只数写着「已接触」的列，留着空隙的列还没碰到孔壁。'}</p>}</div>
      {matched && stage < 4 && <button className="primary-button" onClick={onNext}>{['','换 B，用同样的方法观察','互换两处偏差，验证原因','隐藏孔位，检验我的判断'][stage]} →</button>}
      {matched && stage === 4 && <button className="secondary-button" onClick={onNext}>回到 A，再做一次对照</button>}
      {Object.keys(records).length > 0 && <aside className="study-log"><strong>我的观察记录</strong>
        {Object.entries(records).map(([s,r]) => <span key={s}>{['','A · 孔位整齐','B · 孔位有偏差','互换偏差后','隐藏孔位的样本'][Number(s)]}：{r.count === 5 ? '五列同时接触' : `第 ${r.ids[0]} 列先接触`}</span>)}
      </aside>}
    </article>
  </main>
}

export function ContactStudy({ onFree }: { onFree: (stage: number) => void }) {
  const [stage,setStage] = useState(0)
  const [records,setRecords] = useState<Record<number,StudyRecord>>({})
  const [hiddenSample] = useState(() => Math.random() < .5 ? 0 : 1)
  const [demoDone,setDemoDone] = useState(false)
  const [handbook,setHandbook] = useState(false)
  const completed = new Set(Object.keys(records).map(Number))
  if (demoDone) completed.add(0)
  return <div className="app-shell">
    <TopBar stage={stage} blind={false} completed={completed} muted={false} onStage={setStage} onOpenPrinciple={() => setHandbook(true)} studyLabels={studyLabels}/>
    {stage === 0 ? <KeyDemo onComplete={() => setDemoDone(true)} onStartExperiment={() => setStage(1)} /> :
      <StudyTrial key={stage} stage={stage} records={records} hiddenSample={hiddenSample} onRecord={entry => setRecords(previous => ({...previous,[stage]:entry}))} onNext={() => setStage(stage === 4 ? 1 : stage + 1)}/>}
    <button type="button" className="study-free" onClick={() => onFree(stage)}>打开自由实验台</button>
    {handbook && <PrincipleModal onClose={() => setHandbook(false)} />}
  </div>
}
