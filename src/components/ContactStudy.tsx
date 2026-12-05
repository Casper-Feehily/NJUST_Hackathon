import { useEffect, useRef, useState } from 'react'
import { centered, columns, ContactView, measure } from './ContactView'
import { PrincipleModal } from './PrincipleModal'

export function ContactStudy({ onFree }: { onFree: (offset: number) => void }) {
  const [step, setStep] = useState<'baseline' | 'baselineResult' | 'adjust' | 'result' | 'conclusion'>('baseline')
  const [offset, setOffset] = useState(8)
  const [handbook, setHandbook] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [step])
  const baseline = step === 'baseline' || step === 'baselineResult'
  const conclusion = step === 'conclusion'
  const offsets = [0,0,offset,0,0]
  const reading = measure(offsets)
  return <main className="room-scroll"><article className="room-sheet" key={step}>
    <header className="room-header"><strong>锁芯 X 光室 / {conclusion ? '实验结论' : '对照实验'}</strong>
      <button className="ghost-button" onClick={() => setHandbook(true)}>原理手册</button></header>
    <h1 ref={heading} tabIndex={-1}>{conclusion ? '哪一列先碰到，由起始间隙决定' : '把一个孔移近弹子，会更早接触吗？'}</h1>
    {conclusion ? <>
      <p>你保持了孔径、弹子直径和移动方向相同，只改变第 3 个孔的中心位置。</p>
      <table className="result-table"><caption>本次实验的两次记录</caption><thead><tr><th>样本</th><th>孔心左偏</th><th>首次接触距离</th><th>最先接触</th></tr></thead><tbody>
        <tr><th>A</th><td>0 μm</td><td>{measure(centered).travel} μm</td><td>五列同时</td></tr>
        <tr><th>B</th><td>{offset} μm</td><td>{reading.travel} μm</td><td>{columns(reading.first)}</td></tr>
      </tbody></table>
      <section className="study-feedback"><h2>从读数回到图里</h2><p>第 3 个孔向左移了 {offset} μm，右侧孔壁也靠近弹子 {offset} μm。于是向右只需移动 20 − {offset} = {reading.travel} μm，这一列的间隙就先合上。其余四列此时各剩 {offset} μm。</p></section>
      <p>如果两列的间隙同样小呢？带着样本 B 进入自由实验室，把同样的偏差给另一列，看看它们会不会同时接触。</p>
      <div className="study-actions"><button className="primary-button" onClick={() => onFree(offset)}>带着样本 B 进入自由实验室 →</button>
      <button className="ghost-button" onClick={() => setStep('adjust')}>回去修改样本 B</button></div>
    </> : <>
      <p>{step === 'baselineResult' ? '五列同时归零，A 的基准记录为 20 μm。接下来换成样本 B，只移动第 3 个孔。' : baseline ? '沿弹子长轴往下看，金色圆面是弹子，青色圆周是装它的孔的内壁。孔位指孔中心的位置。先测五个孔都居中的样本 A，再用同一窗口比较样本 B。' :
        step === 'adjust' ? 'A 已记录：向右移动 20 μm，五列同时接触。现在只把第 3 个孔向左移一点，观察它右侧还有多大间隙。' : '图已停在样本 B 第一次接触的瞬间。对照五列下方的余量，看哪一列先归零。'}</p>
      <details className="room-details"><summary>探针在哪里？它和这幅图有什么关系？</summary><p>探针是侧视剖面中弹子下方、尖端朝上的虚拟细杆。它一次作用于一列，用来观察推力输入与模型阻力的变化。这幅俯视图测量的是向右的接触距离。进入自由实验室的「探针与阻力」可以在侧视图里看到针尖。</p></details>
      {step === 'adjust' && <label className="study-slider">第 3 个孔向左偏移 <output>{offset} μm</output><input type="range" min="1" max="18" value={offset} onChange={e => setOffset(Number(e.target.value))}/></label>}
      <ContactView title={baseline ? '样本 A · 孔心居中' : '样本 B · 第 3 个孔偏移'} offsets={baseline ? centered : offsets} ran={step === 'result' || step === 'baselineResult'}/>
      <button className="primary-button" onClick={() => setStep(step === 'baseline' ? 'baselineResult' : baseline ? 'adjust' : step === 'adjust' ? 'result' : 'conclusion')}>{step === 'baselineResult' ? '记录 A，换样本 B' : baseline ? '测量 A 并记录基准' : step === 'adjust' ? '测量 B 的首次接触' : '用两次记录得出结论 →'}</button>
    </>}
    {handbook && <PrincipleModal onClose={() => setHandbook(false)}/>}
  </article></main>
}
