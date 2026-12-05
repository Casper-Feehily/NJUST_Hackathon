import { useCallback, useEffect, useRef, useState } from 'react'
import { soundEngine } from './audio/SoundEngine'
import { CompletionOverlay } from './components/CompletionOverlay'
import { ControlPanel, type BlindSound } from './components/ControlPanel'
import { KeyDemo } from './components/KeyDemo'
import { LearningPrompt } from './components/LearningPrompt'
import { MicroscopeView } from './components/MicroscopeView'
import { PrincipleModal } from './components/PrincipleModal'
import { TopBar } from './components/TopBar'
import { XrayView } from './components/XrayView'
import type { LearningGuide } from './data/learningGuides'
import { STAGES } from './data/stages'
import { useLockEngine } from './hooks/useLockEngine'

const COMPLETION_REVEAL_MS = 350

export default function App({ initialStage = 0 }: { initialStage?: 0 | 1 }) {
  const [stage, setStage] = useState<number>(initialStage)
  const [blind, setBlind] = useState(false)
  const [showStructure, setShowStructure] = useState(true)
  const [muted, setMuted] = useState(false)
  const [completed, setCompleted] = useState<Set<number>>(() => new Set())
  const [principle, setPrinciple] = useState<'handbook' | 'experiment' | null>(null)
  const [completionOpen, setCompletionOpen] = useState(false)
  const [guidance, setGuidance] = useState<LearningGuide | null>(null)
  const shownGuides = useRef(new Set<LearningGuide>())

  const markCompleted = useCallback((finishedStage: number) => {
    setCompleted((current) => {
      if (current.has(finishedStage)) return current
      const next = new Set(current)
      next.add(finishedStage)
      return next
    })
  }, [])

  const completeDemo = useCallback(() => markCompleted(0), [markCompleted])

  const engine = useLockEngine({ stage, onComplete: markCompleted })
  const { setPressure, release, selectPin } = engine
  const unlocked = engine.state.unlocked
  const isBlind = stage === 4 && blind
  const canShowGuide = engine.stageReady && !engine.probeActive && engine.pressure < 0.04 &&
    !isBlind && !unlocked && !principle && !completionOpen && !guidance
  const observedDeadlock = stage === 1 && engine.deadlockDiscovered
  const hasOversetLesson = engine.pinLessons.some((lesson) => lesson.type === 'overset')
  const hasSetLesson = engine.pinLessons.some((lesson) => lesson.type === 'set')
  const falseSet = engine.state.falseSetActive

  useEffect(() => {
    if (!canShowGuide) return
    const candidates: [LearningGuide, boolean][] = [
      ['deadlock', observedDeadlock],
      ['overset', hasOversetLesson],
      ['falseSet', falseSet],
      ['set', hasSetLesson],
    ]
    const next = candidates.find(([guide, enabled]) => enabled && !shownGuides.current.has(guide))
    if (!next) return
    shownGuides.current.add(next[0])
    setGuidance(next[0])
  }, [canShowGuide, observedDeadlock, hasOversetLesson, falseSet, hasSetLesson])

  useEffect(() => {
    if (stage === 0 || !unlocked) return
    const timer = window.setTimeout(() => setCompletionOpen(true), COMPLETION_REVEAL_MS)
    return () => window.clearTimeout(timer)
  }, [stage, unlocked])

  useEffect(() => {
    soundEngine.setMuted(muted)
  }, [muted])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (principle || completionOpen || guidance) return
      const target = event.target
      if (target instanceof Element && target.matches('input:not([type="range"]), textarea, select')) return

      if (event.key.toLowerCase() === 'm' && !event.repeat) {
        setMuted((current) => !current)
      }
      if (stage === 0) return

      if (event.code === 'Space') {
        if (target instanceof Element && target.closest('button:focus-visible:not(.push-button), button[aria-haspopup="dialog"]')) return
        event.preventDefault()
        if (!event.repeat) setPressure(0.82)
        return
      }
      const digit = Number(event.key)
      if (digit >= 1 && digit <= 5) {
        selectPin(digit)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') release()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
    }
  }, [stage, principle, completionOpen, guidance, setPressure, selectPin, release])

  useEffect(() => {
    const wakeAudio = () => {
      void soundEngine.init()
    }
    window.addEventListener('pointerdown', wakeAudio, { once: true })
    return () => window.removeEventListener('pointerdown', wakeAudio)
  }, [])

  const changeStage = (nextStage: number) => {
    if (nextStage === stage) return
    void soundEngine.init()
    release()
    setBlind(nextStage === 4)
    setPrinciple(null)
    setCompletionOpen(false)
    setGuidance(null)
    setStage(nextStage)
  }

  const openPrinciple = (source: 'handbook' | 'experiment') => {
    release()
    if (source === 'experiment') shownGuides.current.add('deadlock')
    setGuidance(null)
    setPrinciple(source)
  }

  const openComparison = () => openPrinciple('experiment')

  const playBlindSound = (sound: BlindSound) => {
    if (muted) {
      soundEngine.setMuted(false)
      setMuted(false)
    }
    soundEngine[sound]()
  }

  const finishPrinciple = () => {
    markCompleted(1)
    changeStage(2)
  }

  const nextStage = () => {
    setCompletionOpen(false)
    if (stage < 4) changeStage(stage + 1)
  }

  const stageMeta = STAGES[stage]

  return (
    <div className="app-shell" data-stage={stage} style={{ '--accent': stageMeta.color } as React.CSSProperties}>
      <div className="ambient-glow glow-a" />
      <div className="ambient-glow glow-b" />
      <div className="noise-layer" />

      <TopBar
        stage={stage}
        state={stage === 0 ? undefined : engine.state}
        completed={completed}
        muted={muted}
        onStage={changeStage}
        onOpenPrinciple={() => openPrinciple('handbook')}
        onToggleMute={() => setMuted((current) => !current)}
      />

      {stage === 0 ? (
        <KeyDemo onStartExperiment={() => changeStage(1)} onComplete={completeDemo} />
      ) : (
        <main className={`workspace ${stage === 1 ? 'has-experiment-task' : ''}`}>
          {stage === 1 && (
            <div className="experiment-task">
              <strong>实验任务</strong>
              <p>试着向上拖动任意弹子，看看在 0 μm 完美精度下会发生什么。观察到弹子卡住也算完成实验。</p>
            </div>
          )}
          <div className="left-stack">
            <MicroscopeView state={engine.state} blind={isBlind} />
            <XrayView
              state={engine.state}
              pressure={engine.pressure}
              blind={isBlind}
              showStructure={showStructure}
              onToggleStructure={() => setShowStructure((current) => !current)}
              onSelectPin={engine.selectPin}
              onPressure={engine.setPressure}
              onRelease={engine.release}
              pinLessons={engine.pinLessons}
              onExplainDeadlock={engine.deadlockDiscovered ? openComparison : undefined}
            />
          </div>
          <ControlPanel
            state={engine.state}
            pressure={engine.pressure}
            queue={engine.queue}
            stage={stage}
            blind={isBlind}
            muted={muted}
            onTorque={engine.setTorque}
            onSelectPin={engine.selectPin}
            onPressure={engine.setPressure}
            onRelease={engine.release}
            onTolerance={engine.setTolerance}
            onSpool={engine.toggleSpool}
            onToggleBlind={() => setBlind((current) => !current)}
            onPreviewSound={playBlindSound}
            onReset={engine.reset}
            onExplain={openComparison}
            highlightExplanation={engine.deadlockDiscovered}
          />
        </main>
      )}

      {guidance && (
        <LearningPrompt
          guide={guidance}
          onClose={() => setGuidance(null)}
          onComparison={openComparison}
        />
      )}

      {principle && (
        <PrincipleModal
          onClose={() => setPrinciple(null)}
          onNext={principle === 'experiment' ? finishPrinciple : undefined}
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
