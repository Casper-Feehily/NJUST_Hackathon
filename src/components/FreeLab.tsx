import { useEffect, useState } from 'react'
import guideText from '../../自由实验室使用指南.md?raw'
import { useLockEngine } from '../hooks/useLockEngine'
import { soundEngine } from '../audio/SoundEngine'
import { PIN_STATE_LABEL } from '../data/stages'
import { ContactView, measure, columns } from './ContactView'
import { MicroscopeView } from './MicroscopeView'
import { XrayView } from './XrayView'
import { KeyDemo } from './KeyDemo'
import { getResistance } from './ControlPanel'
import { PrincipleModal } from './PrincipleModal'
import { RoomDialog } from './RoomDialog'

const pages = guideText.trim().split(/^## /m).slice(1).map(section => {
  const [title, ...paragraphs] = section.trim().split(/\r?\n\s*\r?\n/)
  return { title, paragraphs }
})
const guideKey = 'micron-lab-module-guide-v1'
let seenThisSession = false
function needsGuide() {
  if (seenThisSession) return false
  try { return localStorage.getItem(guideKey) !== 'seen' } catch { return true }
}
const modules = ['geometry','microscope','probe','sound','key'] as const
const descriptions = [
  '沿用你的样本 B。试着给另一列相同的偏差，观察最先接触的列数。',
  '选定一列，用显微镜追踪改变加工公差前后的孔心位置。',
  '侧视图下方的细杆是探针。先选一列，找到针尖，再对照推力输入和阻力反馈。',
  '先试听反馈，再遮住剖面，用阻力与声音观察同一个样本。',
  '从侧面看接缝对齐，再从正面看锁芯转动。',
]
const samples = [
  { name:'松动弹跳', play:() => soundEngine.springTick(), note:'阻力较低' },
  { name:'就位声', play:() => soundEngine.setClick(), note:'阻力下降' },
  { name:'闷响', play:() => soundEngine.overset(), note:'阻力上升' },
]
export function FreeLab({ offset, visible }: { offset: number; visible: boolean }) {
  const [active,setActive] = useState(0)
  const [guide,setGuide] = useState<number | null>(() => needsGuide() ? 0 : null)
  const [handbook,setHandbook] = useState(false)
  const [offsets,setOffsets] = useState([0,0,offset,0,0])
  const [hole,setHole] = useState(1)
  const [ran,setRan] = useState(false)
  const [records,setRecords] = useState<string[]>([])
  const [reference,setReference] = useState<{id:number; value:number; tolerance:number} | null>(null)
  const [blind,setBlind] = useState(true)
  const [muted,setMuted] = useState(false)
  const [structure,setStructure] = useState(true)
  const [audioNote,setAudioNote] = useState('')
  const engine = useLockEngine({ stage: 3, paused: !visible })
  const { state, release } = engine
  const selected = state.pins[state.selectedPin - 1]
  const module = modules[active]
  const covered = module === 'sound' && blind
  useEffect(() => {
    soundEngine.setMuted(muted)
  },[muted])
  useEffect(() => {
    if (!visible) return
    window.addEventListener('blur', release)
    return () => { window.removeEventListener('blur', release); release() }
  }, [release, visible])
  function changeModule(index:number) {
    release()
    setActive(index)
  }
  function dismissGuide() {
    seenThisSession = true
    try { localStorage.setItem(guideKey,'seen') } catch { /* In-memory fallback for offline storage. */ }
    setGuide(null)
  }
  const reading = measure(offsets)
  const row = `偏移 [${offsets.join('，')}] μm · 移动 ${reading.travel} μm · ${columns(reading.first)}接触`
  const selectColumn = (id:number) => module === 'geometry' ? setHole(id) : engine.selectPin(id)
  const currentColumn = module === 'geometry' ? hole : state.selectedPin
  const selector = <div className="room-selector" aria-label="观察列号"><strong>观察列</strong>{[1,2,3,4,5].map(id =>
    <button className="secondary-button" key={id} aria-label={`选择第 ${id} 列`} aria-pressed={currentColumn===id} onClick={() => selectColumn(id)}>{id}</button>)}</div>
  return <main className="room-scroll free-room">
    <div className="room-sheet">
      <header className="room-header"><h1>自由实验室</h1><div className="study-actions">
        <button className="secondary-button" onClick={() => { release(); setGuide(active) }}>使用指南</button>
        <button className="ghost-button" onClick={() => { release(); setHandbook(true) }}>原理手册</button>
      </div></header>
      <nav className="room-modules" aria-label="实验室模块">{pages.map((page,i) =>
        <button key={page.title} aria-current={active===i ? 'page' : undefined} onClick={() => changeModule(i)}>{page.title}</button>)}</nav>
      <section key={active} className="module-body">
        <h2>{pages[active].title}</h2><p>{descriptions[active]}</p>
        {module === 'geometry' && <>
          {selector}<label className="study-slider">第 {hole} 个孔的孔心左偏 <output>{offsets[hole-1]} μm</output><input type="range" min="0" max="18" value={offsets[hole-1]} onChange={e => {
            const value=Number(e.target.value)
            setOffsets(old => old.map((v,i) => i===hole-1 ? value : v)); setRan(false)
          }}/></label>
          <ContactView title="五列间隙" offsets={offsets} ran={ran}/>
          <div className="study-actions"><button className="primary-button" onClick={() => setRan(v=>!v)}>{ran ? '回到移动前' : '运行至第一次接触'}</button>
          <button className="secondary-button" disabled={!ran || records.includes(row)} onClick={() => setRecords(old=>[...old,row])}>记入记录</button>
          <button className="ghost-button" onClick={() => {setOffsets([0,0,offset,0,0]);setRan(false)}}>恢复样本 B</button></div>
          {!!records.length && <ul className="reading-list" aria-label="实验记录">{records.map(r=><li key={r}>{r}</li>)}</ul>}
        </>}
        {module === 'microscope' && <>
          {selector}<div className="room-instrument"><MicroscopeView state={state} blind={false}/></div>
          <label className="study-slider">加工公差档位 <output>{state.tolerance} μm</output><input type="range" min="0" max="80" value={state.tolerance} onChange={e=>engine.setTolerance(Number(e.target.value))}/></label>
          <div className="study-actions"><button className="secondary-button" onClick={()=>setReference({id:selected.id,value:selected.offset,tolerance:state.tolerance})}>记下此列</button>
          <label><input type="checkbox" checked={state.spoolEnabled} onChange={e=>engine.toggleSpool(e.target.checked)}/> 工字形弹子</label></div>
          {reference && <p className="study-feedback">第 {reference.id} 列 · 记录时 {reference.tolerance} μm 档，偏移 {reference.value} μm；当前 {state.tolerance} μm 档，偏移 {state.pins[reference.id-1].offset} μm。</p>}
        </>}
        {(module === 'probe' || module === 'sound') && <>
          {module === 'sound' && <><div className="study-actions">{samples.map(s=><button key={s.name} className="secondary-button" onClick={async()=>{
            setMuted(false); soundEngine.setMuted(false); await soundEngine.init(); s.play(); setAudioNote(s.name+' · '+s.note)
          }}>试听{s.name}</button>)}</div><p role="status">{audioNote}</p>
          <div className="study-actions"><button className="secondary-button" onClick={()=>setBlind(v=>!v)}>{blind ? '恢复剖面' : '遮住剖面'}</button>
          <button className="ghost-button" onClick={()=>setMuted(v=>!v)}>{muted ? '开启声音' : '静音'}</button></div></>}
          {selector}
          {covered ? <p className="study-feedback">剖面已遮住 · 当前观察第 {selected.id} 列。读数和声音保持可用。</p> :
            <div className="room-instrument xray-instrument"><XrayView state={state} pressure={engine.pressure} blind={false} showStructure={structure}
              onToggleStructure={()=>setStructure(v=>!v)} onSelectPin={engine.selectPin} onPressure={engine.setPressure}
              onRelease={release} pinLessons={engine.pinLessons}/></div>}
          <div className="room-readouts"><span>推力输入 <b>{Math.round(engine.pressure*100)}%</b></span><span>阻力反馈 <b>{Math.round(getResistance(state,engine.pressure))}%</b></span>
          {!covered && <span>弹子状态 <b>{PIN_STATE_LABEL[selected.state]}</b></span>}</div>
          <button className="primary-button probe-hold" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);void soundEngine.init();engine.setPressure(.78)}}
            onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
            onKeyDown={e=>{if(e.key===' ' || e.key==='Enter'){e.preventDefault();if(!e.repeat)engine.setPressure(.78)}}}
            onKeyUp={e=>{if(e.key===' ' || e.key==='Enter'){e.preventDefault();release()}}}>按住施加探针推力</button>
          {module==='probe' && <details className="room-details"><summary>转动输入与受力顺序</summary>
            <label className="study-slider">扭矩 <output>{state.torque}%</output><input type="range" min="0" max="100" value={state.torque} onChange={e=>engine.setTorque(Number(e.target.value))}/></label>
            <p>{state.unlocked ? '锁芯已转开' : '锁芯未转开'} · 已用 {state.time.toFixed(1)} 秒 · 转角 {state.coreAngle.toFixed(1)}° · {state.tolerance===0 ? '孔位完全对称' : '模型队列：'+engine.queue.join(' → ')}</p></details>}
        </>}
        {module==='key' && <KeyDemo onStartExperiment={()=>changeModule(0)} onComplete={()=>{}}/>}
        {['microscope','probe','sound'].includes(module) && <button className="ghost-button room-reset" onClick={()=>{engine.reset();setReference(null);setAudioNote('')}}>重置加工样本</button>}
      </section>
    </div>
    {guide!==null && <RoomDialog title="自由实验室使用指南" onClose={dismissGuide}>
      <p className="room-page">第 {guide+1} 页 / 共 {pages.length} 页</p><h3>{pages[guide].title}</h3>
      {pages[guide].paragraphs.map(p=><p key={p}>{p}</p>)}
      <div className="study-actions"><button className="secondary-button" disabled={guide===0} onClick={()=>setGuide(guide-1)}>上一页</button>
        {guide<pages.length-1 ? <button className="primary-button" onClick={()=>setGuide(guide+1)}>下一页 →</button> :
        <button className="primary-button" onClick={dismissGuide}>读完，进入实验室</button>}</div>
      <a className="guide-download" download="自由实验室使用指南.md" href={'data:text/markdown;charset=utf-8,'+encodeURIComponent(guideText)}>保存完整指南</a>
    </RoomDialog>}
    {handbook && <PrincipleModal onClose={()=>setHandbook(false)}/>}
  </main>
}
