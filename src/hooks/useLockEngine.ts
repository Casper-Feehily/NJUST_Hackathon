import { useCallback, useEffect, useRef, useState } from 'react'
import {
  STAGE_CONFIGS,
  createLock,
  getQueue,
  selectPin as selectPinModel,
  setTolerance as setToleranceModel,
  setTorque as setTorqueModel,
  stepLock,
  toggleSpool as toggleSpoolModel,
  type LockEvent,
  type LockState,
} from '../core/lock'
import { soundEngine } from '../audio/SoundEngine'

interface UseLockEngineOptions {
  stage: number
  paused?: boolean
  onComplete?: (stage: number) => void
}

export interface PinLesson {
  type: 'set' | 'overset'
  pinId: number
}

const DEADLOCK_DISCOVERY_SECONDS = 1.5
const SET_LESSON_MS = 7000

export function useLockEngine({ stage, paused = false, onComplete }: UseLockEngineOptions) {
  const config = STAGE_CONFIGS[Math.max(1, stage) - 1]
  const [state, setState] = useState<LockState>(() => createLock(config))
  const [preparedStage, setPreparedStage] = useState(stage)
  const [probeActive, setProbeActive] = useState(false)
  const [deadlockDiscovered, setDeadlockDiscovered] = useState(false)
  const [pinLessons, setPinLessons] = useState<PinLesson[]>([])
  const seenLessons = useRef(new Set<PinLesson['type']>())
  const stateRef = useRef(state)
  const targetPressure = useRef(0)
  const pressure = useRef(0)
  const deadlockAttemptTime = useRef(0)
  const wasPressing = useRef(false)
  const completionRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const commit = useCallback((next: LockState) => {
    stateRef.current = next
    setState(next)
  }, [])

  const resetEngine = useCallback(() => {
    targetPressure.current = 0
    pressure.current = 0
    setProbeActive(false)
    deadlockAttemptTime.current = 0
    setDeadlockDiscovered(false)
    setPinLessons([])
    wasPressing.current = false
    completionRef.current = false
    commit(createLock(config))
  }, [config, commit])

  useEffect(() => {
    resetEngine()
    setPreparedStage(stage)
  }, [stage, resetEngine])

  const setLesson = pinLessons.find((lesson) => lesson.type === 'set')
  useEffect(() => {
    if (!setLesson || probeActive) return
    const timer = window.setTimeout(() => {
      setPinLessons((current) => current.filter((lesson) => lesson !== setLesson))
    }, SET_LESSON_MS)
    return () => window.clearTimeout(timer)
  }, [probeActive, setLesson])

  useEffect(() => {
    if (stage === 0) return
    if (paused) {
      targetPressure.current = 0
      pressure.current = 0
      wasPressing.current = false
      setProbeActive(false)
      return
    }

    let frame = 0
    let previous = performance.now()
    let running = true

    const loop = (now: number) => {
      if (!running) return
      const elapsed = Math.min(0.05, Math.max(0, (now - previous) / 1000))
      previous = now
      const target = targetPressure.current
      const response = target > 0 ? 16 : 22
      pressure.current += (target - pressure.current) * (1 - Math.exp(-elapsed * response))
      if (Math.abs(target - pressure.current) < 0.003) pressure.current = target

      if (wasPressing.current && pressure.current < 0.04 && target === 0) {
        soundEngine.springTick()
        wasPressing.current = false
      }
      if (pressure.current > 0.05) wasPressing.current = true

      const result = stepLock(stateRef.current, elapsed, pressure.current)
      stateRef.current = result.state
      setState(result.state)
      handleEvents(result.events)

      for (const { type, pinId } of result.events) {
        if (type === 'recover') {
          setPinLessons((current) => current.filter((lesson) => lesson.type !== 'overset' || lesson.pinId !== pinId))
        } else if ((type === 'set' || type === 'overset') && pinId !== undefined && !seenLessons.current.has(type)) {
          seenLessons.current.add(type)
          setPinLessons((current) => [...current, { type, pinId }])
        }
      }

      // The slight elastic movement still counts as a blocked attempt.
      if (
        stage === 1 &&
        deadlockAttemptTime.current < DEADLOCK_DISCOVERY_SECONDS &&
        target > 0 &&
        !document.hidden &&
        result.state.pins.every((pin) => pin.state === 'binding')
      ) {
        deadlockAttemptTime.current += elapsed
        if (deadlockAttemptTime.current >= DEADLOCK_DISCOVERY_SECONDS) {
          setDeadlockDiscovered(true)
        }
      }

      if (result.state.unlocked && !completionRef.current) {
        completionRef.current = true
        onCompleteRef.current?.(stage)
      }
      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    return () => {
      running = false
      cancelAnimationFrame(frame)
    }
  }, [stage, paused])

  const setTorque = useCallback(
    (value: number) => {
      const next = setTorqueModel(stateRef.current, value)
      if (value > 75 && stateRef.current.torque <= 75) soundEngine.overset()
      commit(next)
    },
    [commit],
  )

  const selectPin = useCallback(
    (id: number) => {
      if (id === stateRef.current.selectedPin) return
      commit(selectPinModel(stateRef.current, id))
      soundEngine.springTick()
    },
    [commit],
  )

  const setPressure = useCallback((value: number) => {
    setProbeActive(true)
    targetPressure.current = Math.min(1, Math.max(0, value))
  }, [])

  const release = useCallback(() => {
    targetPressure.current = 0
    setProbeActive(false)
  }, [])

  const setTolerance = useCallback(
    (value: number) => {
      setPinLessons([])
      commit(setToleranceModel(stateRef.current, value))
      soundEngine.init()
    },
    [commit],
  )

  const toggleSpool = useCallback(
    (enabled: boolean) => {
      setPinLessons([])
      commit(toggleSpoolModel(stateRef.current, enabled))
      soundEngine.falseSet()
    },
    [commit],
  )

  const reset = useCallback(() => {
    resetEngine()
    soundEngine.springTick()
  }, [resetEngine])

  return {
    state,
    stageReady: preparedStage === stage,
    probeActive,
    deadlockDiscovered,
    pinLessons,
    pressure: pressure.current,
    queue: getQueue(state),
    setTorque,
    selectPin,
    setPressure,
    release,
    setTolerance,
    toggleSpool,
    reset,
  }
}

function handleEvents(events: LockEvent[]) {
  for (const event of events) {
    switch (event.type) {
      case 'set':
        soundEngine.setClick()
        break
      case 'unlock':
        soundEngine.unlock()
        break
      case 'overset':
        soundEngine.overset()
        break
      case 'falseSet':
        soundEngine.falseSet()
        break
      case 'jam':
        soundEngine.friction(1)
        break
      case 'friction':
        soundEngine.friction(0.55)
        break
      default:
        break
    }
  }
}
