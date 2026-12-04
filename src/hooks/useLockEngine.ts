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
  onComplete?: (stage: number) => void
}

export function useLockEngine({ stage, onComplete }: UseLockEngineOptions) {
  const [state, setState] = useState<LockState>(() => createLock(STAGE_CONFIGS[stage - 1]))
  const stateRef = useRef(state)
  const targetPressure = useRef(0)
  const pressure = useRef(0)
  const wasPressing = useRef(false)
  const completionRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const commit = useCallback((next: LockState) => {
    stateRef.current = next
    setState(next)
  }, [])

  useEffect(() => {
    const next = createLock(STAGE_CONFIGS[stage - 1])
    targetPressure.current = 0
    pressure.current = 0
    wasPressing.current = false
    completionRef.current = false
    commit(next)
  }, [stage, commit])

  useEffect(() => {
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
  }, [stage])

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
    targetPressure.current = Math.min(1, Math.max(0, value))
  }, [])

  const release = useCallback(() => {
    targetPressure.current = 0
  }, [])

  const setTolerance = useCallback(
    (value: number) => {
      commit(setToleranceModel(stateRef.current, value))
      soundEngine.init()
    },
    [commit],
  )

  const toggleSpool = useCallback(
    (enabled: boolean) => {
      commit(toggleSpoolModel(stateRef.current, enabled))
      soundEngine.falseSet()
    },
    [commit],
  )

  const reset = useCallback(() => {
    const fresh = createLock(STAGE_CONFIGS[stage - 1])
    targetPressure.current = 0
    pressure.current = 0
    completionRef.current = false
    commit(fresh)
    soundEngine.springTick()
  }, [commit, stage])

  return {
    state,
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
