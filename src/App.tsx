import { useCallback, useEffect, useState } from 'react'
import { soundEngine } from './audio/SoundEngine'
import { CompletionOverlay } from './components/CompletionOverlay'
import { ControlPanel } from './components/ControlPanel'
import { MicroscopeView } from './components/MicroscopeView'
import { PrincipleModal } from './components/PrincipleModal'
import { TopBar } from './components/TopBar'
import { XrayView } from './components/XrayView'
import { STAGES } from './data/stages'
import { useLockEngine } from './hooks/useLockEngine'

export default function App() {
  const [stage, setStage] = useState(1)
  const [blind, setBlind] = useState(false)
  const [muted, setMuted] = useState(false)
  const [completed, setCompleted] = useState<Set<number>>(() => new Set())
  const [principleOpen, setPrincipleOpen] = useState(false)
  const [completionOpen, setCompletionOpen] = useState(false)

  const handleComplete = useCallback((finishedStage: number) => {
    setCompleted((current) => {
      const next = new Set(current)
      next.add(finishedStage)
      return next
    })
    setCompletionOpen(true)
  }, [])

  const engine = useLockEngine({ stage, onComplete: handleComplete })

  useEffect(() => {
    soundEngine.setMuted(muted)
  }, [muted])

  useEffect(() => {
    setBlind(stage === 4)
    setPrincipleOpen(false)
    setCompletionOpen(false)
  }, [stage])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (principleOpen || completionOpen) return
      const target = event.target
      if (target instanceof Element && target.matches('input:not([type="range"]), textarea, select')) return

      if (event.code === 'Space') {
        event.preventDefault()
        if (!event.repeat) engine.setPressure(0.82)
        return
      }
      const digit = Number(event.key)
      if (digit >= 1 && digit <= 5) {
        engine.selectPin(digit)
      }
      if (event.key.toLowerCase() === 'm') {
        setMuted((current) => !current)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') engine.release()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [engine, principleOpen, completionOpen])

  useEffect(() => {
    const wakeAudio = () => {
      void soundEngine.init()
    }
    window.addEventListener('pointerdown', wakeAudio, { once: true })
    return () => window.removeEventListener('pointerdown', wakeAudio)
  }, [])

  const changeStage = (nextStage: number) => {
    void soundEngine.init()
    setStage(nextStage)
  }

  const finishPrinciple = () => {
    setCompleted((current) => {
      const next = new Set(current)
      next.add(1)
      return next
    })
    setPrincipleOpen(false)
    changeStage(2)
  }

  const nextStage = () => {
    setCompletionOpen(false)
    if (stage < 4) changeStage(stage + 1)
  }

  const stageMeta = STAGES[stage - 1]
  const isBlind = stage === 4 && blind

  return (
    <div className="app-shell" data-stage={stage} style={{ '--accent': stageMeta.color } as React.CSSProperties}>
      <div className="ambient-glow glow-a" />
      <div className="ambient-glow glow-b" />
      <div className="noise-layer" />

      <TopBar
        stage={stage}
        state={engine.state}
        completed={completed}
        muted={muted}
        onStage={changeStage}
        onToggleMute={() => setMuted((current) => !current)}
      />

      <main className="workspace">
        <div className="left-stack">
          <MicroscopeView state={engine.state} blind={isBlind} />
          <XrayView
            state={engine.state}
            pressure={engine.pressure}
            blind={isBlind}
            onSelectPin={engine.selectPin}
            onPressure={engine.setPressure}
            onRelease={engine.release}
          />
        </div>
        <ControlPanel
          state={engine.state}
          pressure={engine.pressure}
          queue={engine.queue}
          stage={stage}
          blind={isBlind}
          onTorque={engine.setTorque}
          onSelectPin={engine.selectPin}
          onPressure={engine.setPressure}
          onRelease={engine.release}
          onTolerance={engine.setTolerance}
          onSpool={engine.toggleSpool}
          onToggleBlind={() => setBlind((current) => !current)}
          onReset={engine.reset}
          onExplain={() => setPrincipleOpen(true)}
        />
      </main>

      {principleOpen && (
        <PrincipleModal
          onClose={() => setPrincipleOpen(false)}
          onNext={finishPrinciple}
        />
      )}

      {completionOpen && (
        <CompletionOverlay
          stage={stage}
          state={engine.state}
          onNext={nextStage}
          onClose={() => setCompletionOpen(false)}
        />
      )}
    </div>
  )
}
