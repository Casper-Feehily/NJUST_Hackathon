export type PinState = 'loose' | 'binding' | 'set' | 'overset' | 'falseSet' | 'jammed'

export interface LockConfig {
  tolerance: number
  offsets: number[]
  torque?: number
  spoolEnabled?: boolean
}

export interface PinModel {
  id: number
  offset: number
  keyPinLength: number
  lift: number
  isSpool: boolean
  state: PinState
}

export interface LockState {
  pins: PinModel[]
  offsets: number[]
  baseOffsets: number[]
  referenceTolerance: number
  tolerance: number
  torque: number
  spoolEnabled: boolean
  selectedPin: number
  coreAngle: number
  counterRotation: number
  falseSetActive: boolean
  oversetId: number | null
  unlocked: boolean
  time: number
}

export type LockEventType =
  | 'set'
  | 'unlock'
  | 'overset'
  | 'falseSet'
  | 'jam'
  | 'recover'
  | 'friction'

export interface LockEvent {
  type: LockEventType
  pinId?: number
}

export interface TickResult {
  state: LockState
  events: LockEvent[]
}

export const TORQUE_FLOOR = 10
export const TORQUE_CEILING = 75
export const FALSE_SET_RELEASE_TORQUE = 28
export const FALSE_SET_LIFT = 0.64
export const SET_LIFT = 0.985
export const OVERSET_LIFT = 1.12

const KEY_PIN_LENGTHS = [4.18, 4.46, 4.31, 4.58, 4.24]
const BASE_REST_GAP = [0.56, 0.72, 0.64, 0.81, 0.6]

/**
 * Offsets are intentionally arranged so the real-tolerance queue is 3 → 1 → 5 → 2 → 4.
 * Zero-tolerance mode uses the same pins with every offset collapsed to 0 μm.
 */
export const STAGE_CONFIGS: LockConfig[] = [
  {
    tolerance: 0,
    offsets: [0, 0, 0, 0, 0],
    torque: 36,
  },
  {
    tolerance: 30,
    offsets: [29, -12, 38, 7, -24],
    torque: 36,
  },
  {
    tolerance: 30,
    offsets: [26, -10, 34, 6, -22],
    torque: 36,
  },
  {
    tolerance: 30,
    offsets: [29, -12, 38, 7, -24],
    torque: 36,
  },
]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function cloneState(state: LockState): LockState {
  return {
    ...state,
    pins: state.pins.map((pin) => ({ ...pin })),
    offsets: [...state.offsets],
    baseOffsets: [...state.baseOffsets],
  }
}

export function createLock(config: LockConfig): LockState {
  const tolerance = clamp(config.tolerance, 0, 80)
  const torque = clamp(config.torque ?? 36, 0, 100)
  const pins = config.offsets.slice(0, 5).map((offset, index) => ({
    id: index + 1,
    offset,
    keyPinLength: KEY_PIN_LENGTHS[index],
    lift: 0,
    isSpool: Boolean(config.spoolEnabled) && index === 2,
    state: 'loose' as PinState,
  }))

  const state: LockState = {
    pins,
    offsets: pins.map((pin) => pin.offset),
    baseOffsets: [...config.offsets],
    referenceTolerance: Math.max(tolerance, 1),
    tolerance,
    torque,
    spoolEnabled: Boolean(config.spoolEnabled),
    selectedPin: 1,
    coreAngle: 0,
    counterRotation: 0,
    falseSetActive: false,
    oversetId: null,
    unlocked: false,
    time: 0,
  }
  return syncStates(state)
}

function normalPinsUnsolved(state: LockState): PinModel[] {
  return state.pins.filter((pin) => !pin.isSpool && pin.state !== 'set' && pin.state !== 'overset')
}

/**
 * Only one pin can be load-bearing when the manufacturing tolerance is non-zero.
 * In the ideal lock every unsolved pin is load-bearing at the same time.
 */
export function getBindingIds(state: LockState): number[] {
  if (state.unlocked || state.torque < TORQUE_FLOOR) return []
  if (state.oversetId !== null) return []

  const unsolved = state.pins.filter(
    (pin) => pin.state !== 'set' && pin.state !== 'overset' && pin.state !== 'falseSet',
  )
  if (unsolved.length === 0) return []

  if (state.tolerance <= 0) {
    return unsolved.map((pin) => pin.id)
  }

  const normals = normalPinsUnsolved(state)
  if (normals.length > 0) {
    const loadBearing = normals.reduce((best, pin) => {
      const pinMag = Math.abs(pin.offset)
      const bestMag = Math.abs(best.offset)
      return pinMag > bestMag || (pinMag === bestMag && pin.id < best.id) ? pin : best
    })
    return [loadBearing.id]
  }

  const spool = state.pins.find((pin) => pin.isSpool && pin.state !== 'set' && pin.state !== 'overset')
  return spool ? [spool.id] : []
}

function syncStates(input: LockState): LockState {
  const state = cloneState(input)
  const binding = new Set(getBindingIds(state))
  const overTorque = state.torque > TORQUE_CEILING

  for (const pin of state.pins) {
    if (pin.state === 'set' || pin.state === 'overset' || pin.state === 'falseSet') continue
    if (binding.has(pin.id)) {
      pin.state = overTorque ? 'jammed' : 'binding'
    } else {
      pin.state = 'loose'
    }
  }

  if (!state.unlocked) {
    if (state.falseSetActive) {
      state.coreAngle = 4 - state.counterRotation * 2.4
    } else if (state.torque < TORQUE_FLOOR) {
      state.coreAngle = 0
    } else {
      const setCount = state.pins.filter((pin) => pin.state === 'set').length
      state.coreAngle = Math.min(2.4, setCount * 0.4)
    }
  }
  return state
}

export function setTorque(input: LockState, torque: number): LockState {
  const state = cloneState(input)
  state.torque = clamp(torque, 0, 100)
  if (state.torque < TORQUE_FLOOR) {
    state.counterRotation = 0
  }
  return syncStates(state)
}

export function selectPin(input: LockState, pinId: number): LockState {
  const state = cloneState(input)
  state.selectedPin = clamp(Math.round(pinId), 1, 5)
  return state
}

function resetAttempt(input: LockState): LockState {
  const state = cloneState(input)
  state.pins = state.pins.map((pin) => ({ ...pin, lift: 0, state: 'loose' }))
  state.oversetId = null
  state.falseSetActive = false
  state.counterRotation = 0
  state.coreAngle = 0
  state.unlocked = false
  return syncStates(state)
}

export function setTolerance(input: LockState, tolerance: number): LockState {
  const state = cloneState(input)
  state.tolerance = clamp(Math.round(tolerance), 0, 80)
  const ratio = state.referenceTolerance > 0 ? state.tolerance / state.referenceTolerance : 0
  state.offsets = state.baseOffsets.map((offset) => clamp(Math.round(offset * ratio), -80, 80))
  state.pins = state.pins.map((pin, index) => ({ ...pin, offset: state.offsets[index] ?? 0 }))
  return resetAttempt(state)
}

export function toggleSpool(input: LockState, enabled: boolean): LockState {
  const state = cloneState(input)
  state.spoolEnabled = enabled
  state.pins = state.pins.map((pin, index) => ({ ...pin, isSpool: enabled && index === 2 }))
  return resetAttempt(state)
}

/**
 * Deterministic fixed-step physics. There is deliberately no rigid-body solver:
 * pin lift, friction windows and core rotation are directly authored and testable.
 */
export function stepLock(input: LockState, dt: number, pressure: number): TickResult {
  const state = cloneState(input)
  const delta = clamp(dt, 0, 1 / 20)
  const push = clamp(pressure, 0, 1)
  const events: LockEvent[] = []
  state.time += delta

  const sync = () => {
    const synced = syncStates(state)
    state.pins = synced.pins
    state.coreAngle = synced.coreAngle
  }

  if (state.unlocked) {
    state.coreAngle = 90
    return { state, events }
  }

  if (state.torque < TORQUE_FLOOR && state.falseSetActive) {
    state.falseSetActive = false
    state.counterRotation = 0
  }

  if (state.torque < TORQUE_FLOOR) {
    for (const pin of state.pins) {
      if (pin.state === 'falseSet') {
        pin.state = 'loose'
      }
      if (pin.state === 'set') {
        // With no torque there is no ledge to hold a set pin.
        pin.state = 'loose'
        pin.lift = Math.max(0, pin.lift - 3.4 * delta)
      }
      if (pin.state === 'overset') {
        pin.state = 'loose'
        state.oversetId = null
        events.push({ type: 'recover', pinId: pin.id })
      }
    }
  }

  sync()
  const binding = new Set(getBindingIds(state))
  const zeroDeadlock = state.tolerance <= 0 && state.torque >= TORQUE_FLOOR
  const blockedByOverset = state.oversetId !== null

  for (const pin of state.pins) {
    if (pin.state === 'set') {
      pin.lift = 1
      continue
    }

    if (pin.state === 'overset') {
      if (state.torque < TORQUE_FLOOR) {
        pin.lift = Math.max(0, pin.lift - 3.4 * delta)
        if (pin.lift <= 0.002) {
          pin.lift = 0
          pin.state = 'loose'
        }
      }
      continue
    }

    if (pin.state === 'falseSet') {
      if (push > 0.12) {
        state.counterRotation = Math.min(1, state.counterRotation + delta * 2.6)
        // The plug pushes back, but the operator must actually back off torque.
        // Holding the pick alone cannot drain the torque setting.
        if (state.torque <= FALSE_SET_RELEASE_TORQUE) {
          pin.lift = Math.min(OVERSET_LIFT, pin.lift + delta * 0.3 * push)
        }
      } else {
        state.counterRotation = Math.max(0, state.counterRotation - delta * 3)
      }
      continue
    }

    const isSelected = pin.id === state.selectedPin
    if (isSelected && push > 0) {
      if (pin.state === 'jammed' || blockedByOverset) {
        // The probe meets a static wall. No positional change on this tick.
      } else if (zeroDeadlock) {
        pin.lift = Math.min(0.12, pin.lift + delta * 0.18 * push)
      } else if (binding.has(pin.id)) {
        pin.lift = Math.min(OVERSET_LIFT, pin.lift + delta * 0.26 * push)
        events.push({ type: 'friction', pinId: pin.id })
      } else {
        pin.lift = Math.min(OVERSET_LIFT, pin.lift + delta * 0.7 * push)
      }
    } else {
      pin.lift = Math.max(0, pin.lift - delta * 2.5)
      if (pin.lift <= 0.002) pin.lift = 0
    }
  }

  if (state.torque < TORQUE_FLOOR) {
    state.falseSetActive = false
    state.counterRotation = 0
    state.oversetId = null
  }

  if (blockedByOverset && state.torque >= TORQUE_FLOOR) {
    sync()
    const oversetPin = state.pins.find((pin) => pin.state === 'overset')
    if (oversetPin) state.oversetId = oversetPin.id
    return { state, events }
  }

  const hasOverset = state.pins.some((pin) => pin.state === 'overset')
  if (!hasOverset && state.torque >= TORQUE_FLOOR && state.torque <= TORQUE_CEILING) {
    const spool = state.pins.find((pin) => pin.isSpool)
    const normalsSet = state.pins.filter((pin) => !pin.isSpool).every((pin) => pin.state === 'set')

    if (spool && normalsSet && spool.state === 'binding' && !state.falseSetActive) {
      if (spool.lift >= FALSE_SET_LIFT) {
        spool.state = 'falseSet'
        spool.lift = FALSE_SET_LIFT
        state.falseSetActive = true
        state.coreAngle = Math.max(4, state.coreAngle)
        events.push({ type: 'falseSet', pinId: spool.id })
      }
    }

    for (const pin of state.pins) {
      if (pin.state === 'set' || pin.state === 'overset') continue

      if (pin.state === 'falseSet') {
        if (state.torque <= FALSE_SET_RELEASE_TORQUE && pin.lift >= SET_LIFT) {
          pin.state = 'set'
          pin.lift = 1
          state.falseSetActive = false
          state.counterRotation = 0
          state.coreAngle = 2.4
          events.push({ type: 'set', pinId: pin.id })
        }
        continue
      }

      if (binding.has(pin.id) && !zeroDeadlock && pin.lift >= SET_LIFT) {
        pin.state = 'set'
        pin.lift = 1
        state.coreAngle = Math.min(2.4, state.coreAngle + 0.4)
        events.push({ type: 'set', pinId: pin.id })
        continue
      }

      if (!binding.has(pin.id) && pin.lift >= OVERSET_LIFT - 1e-6 && state.torque >= TORQUE_FLOOR) {
        pin.state = 'overset'
        pin.lift = OVERSET_LIFT
        state.oversetId = pin.id
        events.push({ type: 'overset', pinId: pin.id })
      }
    }
  }

  if (state.torque > TORQUE_CEILING && binding.size > 0) {
    const jammed = state.pins.find((pin) => binding.has(pin.id))
    if (jammed && jammed.state === 'jammed') {
      events.push({ type: 'jam', pinId: jammed.id })
    }
  }

  sync()

  if (!state.unlocked && state.pins.length === 5 && state.pins.every((pin) => pin.state === 'set')) {
    state.unlocked = true
    state.coreAngle = 90
    state.falseSetActive = false
    state.counterRotation = 0
    events.push({ type: 'unlock' })
  }

  return { state, events }
}

export function getQueue(state: LockState): number[] {
  const ids: number[] = []
  const virtual = cloneState(state)
  virtual.oversetId = null

  for (let i = 0; i < 5; i += 1) {
    const binding = getBindingIds(virtual)
    const next = binding.find((id) => !ids.includes(id))
    if (next === undefined) break
    ids.push(next)
    const pin = virtual.pins[next - 1]
    pin.state = 'set'
    virtual.pins = virtual.pins.map((item) => (item.id === next ? { ...item, state: 'set' } : item))
  }
  return ids
}

export function restGapForPin(pin: PinModel): number {
  return BASE_REST_GAP[pin.id - 1]
}
