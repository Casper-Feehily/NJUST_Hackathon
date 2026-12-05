import { useState } from 'react'
import { ContactStudy } from './components/ContactStudy'
import { GuidedTour } from './components/GuidedTour'
import { FreeLab } from './components/FreeLab'
import './components/ContactStudy.css'
import './components/Rooms.css'

export default function App() {
  const [entered, setEntered] = useState(false)
  const [sample, setSample] = useState<number | null>(null)
  if (!entered) return <GuidedTour onExplore={() => setEntered(true)}/>
  return <div className="tour-advanced">
    <button className="tour-return" onClick={() => sample === null ? setEntered(false) : setSample(null)}>{sample === null ? '← 返回开场' : '← 返回实验结论'}</button>
    <div className="room-host" hidden={sample !== null}><ContactStudy onFree={setSample}/></div>
    {sample !== null && <FreeLab offset={sample}/>}
  </div>
}
