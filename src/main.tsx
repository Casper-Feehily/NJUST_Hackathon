import React, { useState } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { GuidedTour } from './components/GuidedTour'
import './index.css'

function Project() {
  const [entered, setEntered] = useState(false)
  return entered ? <App initialStage={1} /> : <GuidedTour onExplore={() => setEntered(true)} />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Project />
  </React.StrictMode>,
)
