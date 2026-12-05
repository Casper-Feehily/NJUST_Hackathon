import { useState } from 'react'
import './DiscoveryLab.css'

type Answer = 'even' | 'uneven' | 'same'
const groups = [
  { name: 'A · 齐平', heights: [28, 28, 28] },
  { name: 'B · 略有高低差', heights: [20, 28, 23] },
] as const
const labels: Record<Answer, string> = { even: 'A 更多', uneven: 'B 更多', same: '一样多' }

function firstContacts(heights: readonly number[]) {
  const highest = Math.max(...heights)
  return heights.map(height => height === highest)
}

function ContactPanel({ name, heights }: { name: string; heights: readonly number[] }) {
  const contact = firstContacts(heights)
  return (
    <figure className="discovery-panel">
      <figcaption>{name}</figcaption>
      <svg viewBox="0 0 210 82" role="img" aria-label={name + '：' + contact.filter(Boolean).length + ' 处先接触'}>
        <rect x="18" y="21" width="174" height="8" rx="3" fill="#93eaff" />
        <path d="M15 57H195" stroke="#526c7d" strokeWidth="2" />
        {heights.map((height, i) => (
          <g key={i}>
            <rect x={35 + 59 * i} y={57 - height} width="22" height={height} rx="3" fill={contact[i] ? '#ffd288' : '#6d98af'} />
            <text x={46 + 59 * i} y="76" textAnchor="middle" fill="#dcecf4" fontSize="11">{contact[i] ? '接触' : '有间隙'}</text>
          </g>
        ))}
      </svg>
      <strong>{contact.filter(Boolean).length} 处先接触</strong>
    </figure>
  )
}

export function DiscoveryLab() {
  const [answer, setAnswer] = useState<Answer | ''>('')
  const [revealed, setRevealed] = useState(false)
  const [observation, setObservation] = useState('')
  const [saved, setSaved] = useState('')
  const [transfer, setTransfer] = useState<'thick' | 'all' | ''>('')
  const reset = () => {
    setAnswer('')
    setRevealed(false)
    setObservation('')
    setSaved('')
    setTransfer('')
  }
  return (
    <section className="discovery-lab" aria-labelledby="discovery-title">
      <header>
        <p>一分钟对照实验</p>
        <h3 id="discovery-title">一点点高低差，会改变哪里先接触？</h3>
        <p>同一块刚性压板，保持水平、慢慢下移，碰到后就停。只改变支点高度；这里不模拟倾斜和变形。</p>
      </header>
      <fieldset>
        <legend>1 · 先猜：哪组最先碰到的支点更多？</legend>
        <p>A 组三个支点齐平；B 组三个支点有微小高低差。</p>
        <div className="discovery-choices">
          {(Object.keys(labels) as Answer[]).map(key => (
            <button type="button" key={key} aria-pressed={answer === key} disabled={revealed} onClick={() => setAnswer(key)}>{labels[key]}</button>
          ))}
          <button className="discovery-primary" type="button" disabled={!answer || revealed} onClick={() => setRevealed(true)}>查看对照</button>
        </div>
      </fieldset>
      {revealed && <>
        <section aria-label="对照结果">
          <h4>2 · 看同一瞬间</h4>
          <p role="status">{answer === 'even' ? '和你的预测一致。' : '结果与预测不同。'} A 组三处同时接触；B 组先接触一处。空隙为示意放大。</p>
          <div className="discovery-results">{groups.map(group => <ContactPanel key={group.name} {...group} />)}</div>
        </section>
        <section aria-label="我的发现">
          <h4>3 · 用你自己的话说</h4>
          <label htmlFor="discovery-note">我只改变了什么？我看到什么证据？我由此发现了什么？</label>
          <textarea id="discovery-note" value={observation} rows={3} maxLength={240} placeholder="我只改变了……；我看到……；所以我发现……" onChange={event => { setObservation(event.target.value); setSaved('') }} />
          <div className="discovery-choices">
            <button type="button" disabled={!observation.trim()} onClick={() => setSaved(observation.trim())}>生成我的发现卡</button>
            <button type="button" onClick={reset}>再做一遍</button>
          </div>
          {saved && <output className="discovery-note" aria-live="polite"><strong>我的发现</strong><span>{saved}</span><small>仅显示在本次页面，不上传、不评分。</small></output>}
        </section>
        <section className="discovery-transfer">
          <h4>加试 · 换到生活里</h4>
          <p>三个信封并排放平，其中一个较厚。一块水平玻璃板垂直下移，刚碰到就停。它会先碰到什么？</p>
          <div className="discovery-choices">
            <button type="button" aria-pressed={transfer === 'thick'} onClick={() => setTransfer('thick')}>较厚的信封</button>
            <button type="button" aria-pressed={transfer === 'all'} onClick={() => setTransfer('all')}>三个同时</button>
          </div>
          {transfer && <p role="status">{transfer === 'thick' ? '对。' : '再看一眼对照 B。'}在忽略变形且玻璃保持水平时，更高的表面先接触。</p>}
        </section>
      </>}
    </section>
  )
}
