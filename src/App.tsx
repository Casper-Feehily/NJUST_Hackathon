import { useState } from 'react'
import { ContactStudy } from './components/ContactStudy'
import { GuidedTour } from './components/GuidedTour'
import { FreeLab } from './components/FreeLab'
import './components/ContactStudy.css'
import './components/Rooms.css'

export default function App() {
  const [entered, setEntered] = useState(false)
  const [sample, setSample] = useState<number | null>(null)
  const [freeLabOpen, setFreeLabOpen] = useState(false)

  function openFreeLab(offset: number) {
    setSample(offset)
    setFreeLabOpen(true)
  }

  function goBack() {
    if (freeLabOpen) {
      setFreeLabOpen(false)
    } else {
      setSample(null)
      setEntered(false)
    }
  }

  if (!entered) return <GuidedTour onExplore={() => setEntered(true)}/>
  return <div className="tour-advanced">
    <button type="button" className="tour-return" onClick={goBack}>{freeLabOpen ? '← 返回实验结论' : '← 返回开场'}</button>
    <div className="room-host" hidden={freeLabOpen}><ContactStudy onFree={openFreeLab}/></div>
    {sample !== null && <div className="room-host" hidden={!freeLabOpen}>
      <FreeLab key={sample} offset={sample} visible={freeLabOpen}/>
    </div>}
  </div>
}
