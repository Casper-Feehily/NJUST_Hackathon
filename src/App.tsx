import { useCallback, useEffect, useRef, useState } from 'react'
import { soundEngine } from './audio/SoundEngine'
import { CompletionOverlay } from './components/CompletionOverlay'
import { ControlPanel, type BlindSound } from './components/ControlPanel'
import { KeyDemo } from './components/KeyDemo'
import { ContactStudy } from './components/ContactStudy'
import { GuidedTour } from './components/GuidedTour'
import { LearningPrompt } from './components/LearningPrompt'
import { MicroscopeView } from './components/MicroscopeView'
import { PrincipleModal } from './components/PrincipleModal'
import { TopBar } from './components/TopBar'
import { XrayView } from './components/XrayView'
import type { LearningGuide } from './data/learningGuides'
import { STAGES } from './data/stages'
import { useLockEngine } from './hooks/useLockEngine'

const COMPLETION_REVEAL_MS = 350

export default function App() {
  const [advanced, setAdvanced] = useState(false)
  const [freeStage, setFreeStage] = useState<number | null>(null)
  return advanced ? (
    <div className="tour-advanced">
      <button className="tour-return" type="button" onClick={() => freeStage === null ? setAdvanced(false) : setFreeStage(null)}>
        {freeStage === null ? '← 返回开场' : '← 返回我的验证结果'}
      </button>
      <div className="study-host" hidden={freeStage !== null}><ContactStudy onFree={setFreeStage} /></div>
      {freeStage !== null && <LabApp initialStage={freeStage} />}
    </div>
  ) : <GuidedTour onExplore={() => setAdvanced(true)} />
}

function LabApp({ initialStage }: { initialStage: number }) {
  const [stage, setStage] = useState(initialStage)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [offsetAnswer, setOffsetAnswer] = useState<boolean | null>(null)
  const [soundSamples, setSoundSamples] = useState<Set<BlindSound>>(() => new Set())
  const [reference, setReference] = useState<{ pin: number; tolerance: number; offset: number } | null>(null)
  const [foundColumn, setFoundColumn] = useState(false)
  const [showMicroscope, setShowMicroscope] = useState(initialStage === 2 || initialStage === 3)
  const [blind, setBlind] = useState(initialStage === 4)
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
  useEffect(() => {
    if (stage === 1 && engine.stageReady && engine.state.selectedPin === 2) setFoundColumn(true)
  }, [stage, engine.stageReady, engine.state.selectedPin])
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
    setFoundColumn(false)
    setReviewOpen(false)
    setOffsetAnswer(null)
    setSoundSamples(new Set())
    setShowMicroscope(nextStage === 2 || nextStage === 3)
    setReference(null)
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
    setSoundSamples(previous => new Set(previous).add(sound))
  }

  const finishPrinciple = () => {
    markCompleted(1)
    changeStage(2)
  }

  const nextStage = () => {
    setCompletionOpen(false)
    if (stage < 4) changeStage(stage + 1)
  }

  const finishObservation = () => {
    markCompleted(stage)
    if (stage < 4) changeStage(stage + 1)
    else setReviewOpen(true)
  }
  const questions = [
    '', '孔位完全整齐时，有哪一列先碰到孔壁吗？',
    '孔位稍有偏差，还会五列同时接触吗？',
    '改变加工公差，同一个孔的位置会怎样变？',
    '遮住图像，还能从什么线索发现状态变了？',
  ]
  function observationHint() {
    if (stage === 1) {
      if (observedDeadlock) return '五列一起卡住了。你已经观察到了孔位整齐时的结果。点「查看对照图」，比较孔位稍有偏差时的情形。'
      if (foundColumn) return 'P-02 是你要观察的样本。按住控制台的「按住上顶」约两秒再松手，同时观察侧视图：接缝能到蓝线吗？松手后看看有几列同时受力。'
      return '先观察第一把模型锁：五个孔都在设计的位置（偏差为零）。在侧视图点第二列，或按数字键 2。选它作样本，看看单独推动一列时会发生什么。'
    }
    if (stage === 2) {
      if (offsetAnswer === true) return '对。两个孔的偏移方向相反，五列与孔壁之间的空隙也有了差别。在这个模型里，一列先接触，其余随后接触。下一关可以自己改变偏差大小。'
      if (offsetAnswer === false) return '再看显微镜里 01 和 02 旁的数字。正号表示向右偏，负号表示向左偏。它们朝同一边吗？'
      return '上一关的五个孔都没有偏移。这次看显微镜中 01、02 旁的数字：正号表示向右偏，负号表示向左偏。两个孔朝同一边偏了吗？'
    }
    if (stage === 3) {
      if (reference) {
        const current = engine.state.offsets[reference.pin - 1]
        return `追踪第 ${reference.pin} 列。记录时，公差档位 ${reference.tolerance} μm，孔心偏移 ${reference.offset} μm；当前档位 ${engine.state.tolerance} μm，同一孔心偏移 ${current} μm。比较两次读数离零的距离，判断孔心是靠近还是远离了设计位置。`
      }
      return '前面只移动一个孔。这里用「机床公差」同时改变五个孔的偏移量。先在侧视图选一列，记下它的孔位，再到控制台「工程师沙盒」改变档位，检查同一个孔发生了什么。显微镜中的正负号表示偏移方向。'

    }
    if (reviewOpen) return '实验小结：孔位整齐时，五列同时接触孔壁；孔位稍有偏差，接触就有先后。显微镜显示孔偏在哪里，声音与阻力提示零件的状态何时改变。'
    if (soundSamples.size >= 2) return '你已经比较了两种状态的示例。每个声音按钮下面都写着对应的阻力变化。点「完成观察」回顾这次实验的发现。'
    return soundSamples.size === 1 ? '再选一个不同的声音，对照两个按钮下的阻力说明：哪一种更轻，哪一种变化更明显？' : '前面用眼睛看接触状态。这次到控制台「声音与阻力图鉴」试听两种不同的声音，比较按钮下的阻力说明。'
  }

  const stageMeta = STAGES[stage]

  return (
    <div className="app-shell" data-stage={stage} style={{ '--accent': stageMeta.color } as React.CSSProperties}>
      <div className="ambient-glow glow-a" />
      <div className="ambient-glow glow-b" />
      <div className="noise-layer" />

      <TopBar
        blind={isBlind}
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
        <main key={stage} className="workspace has-experiment-task">
          <section className="lab-hint" style={{ gridColumn: '1 / -1' }} aria-label="本关观察指引">
            <div aria-live="polite">
              <strong>{questions[stage]}</strong>
              <p>{observationHint()}</p>
            </div>
            <div className="lab-hint-actions">
              {observedDeadlock && <button type="button" onClick={openComparison}>查看对照图 →</button>}
              {stage === 2 && offsetAnswer !== true && <>
                <button type="button" onClick={() => setOffsetAnswer(false)}>朝同一边</button>
                <button type="button" onClick={() => setOffsetAnswer(true)}>朝相反方向</button>
              </>}
              {stage === 2 && offsetAnswer === true && <button type="button" onClick={finishObservation}>第 3 关 · 自己改变偏差 →</button>}
              {stage === 3 && <button type="button" onClick={() => setReference({ pin: engine.state.selectedPin, tolerance: engine.state.tolerance, offset: engine.state.offsets[engine.state.selectedPin - 1] })}>记下当前第 {engine.state.selectedPin} 列的孔位</button>}
              {stage === 4 && soundSamples.size >= 2 && !reviewOpen && <button type="button" onClick={finishObservation}>完成观察 · 看实验小结</button>}
              {!isBlind && <button type="button" aria-expanded={showMicroscope} onClick={() => setShowMicroscope(current => !current)}>{showMicroscope ? '收起显微镜' : '展开显微镜（俯视图）'}</button>}
            </div>
          </section>
          <div className={showMicroscope && !isBlind ? 'left-stack' : 'left-stack single-view'}>
            {showMicroscope && !isBlind && <MicroscopeView state={engine.state} blind={false} />}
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
            onReset={() => { setReference(null); setFoundColumn(false); setReviewOpen(false); setOffsetAnswer(null); setSoundSamples(new Set()); engine.reset() }}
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
          onDiscover={() => { setCompletionOpen(false); openPrinciple('handbook') }}
          onClose={() => setCompletionOpen(false)}
        />
      )}
    </div>
  )
}
