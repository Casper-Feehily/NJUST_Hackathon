import { describe, expect, it } from 'vitest'
import {
  STAGE_CONFIGS,
  createLock,
  getBindingIds,
  selectPin,
  setTolerance,
  setTorque,
  stepLock,
  toggleSpool,
  type LockState,
  type TickResult,
} from './lock'

const DT = 1 / 60

function step(state: LockState, pressure = 0, dt = DT): LockState {
  return stepLock(state, dt, pressure).state
}

function pressUntilSet(state: LockState, pinId: number, maxSeconds = 8): { state: LockState; ticks: TickResult[] } {
  let current = selectPin(state, pinId)
  const ticks: TickResult[] = []
  const steps = Math.ceil(maxSeconds / DT)
  for (let i = 0; i < steps; i += 1) {
    const result = stepLock(current, DT, 1)
    current = result.state
    ticks.push(result)
    if (current.pins[pinId - 1].state === 'set') break
  }
  return { state: current, ticks }
}

function pressSeconds(state: LockState, seconds: number, pressure = 1): LockState {
  let current = state
  for (let i = 0; i < Math.ceil(seconds / DT); i += 1) {
    current = step(current, pressure)
  }
  return current
}

describe('finite tolerance lock model', () => {
  it('keeps every pin loose below 10% torque', () => {
    let state = createLock(STAGE_CONFIGS[1])
    state = setTorque(state, 5)
    expect(state.pins.every((pin) => pin.state === 'loose')).toBe(true)
    state = pressSeconds(selectPin(state, 3), 2)
    state = pressSeconds(state, 0.6, 0)
    expect(state.pins[2].state).not.toBe('set')
    expect(state.pins[2].lift).toBeLessThan(0.05)
  })

  it('collapses the five-pin problem into the documented 3-1-5-2-4 queue', () => {
    const state = setTorque(createLock(STAGE_CONFIGS[1]), 35)
    expect(state.offsets.map((_, index) => index + 1)).toEqual([1, 2, 3, 4, 5])
    expect(getBindingIds(state)).toEqual([3])
    expect(state.pins[2].state).toBe('binding')
    expect(state.pins.filter((pin) => pin.state === 'binding')).toHaveLength(1)

    let current = state
    const order: number[] = []
    for (let i = 0; i < 5; i += 1) {
      const binding = getBindingIds(current)[0]
      order.push(binding)
      current = pressUntilSet(current, binding).state
      expect(current.pins[binding - 1].state).toBe('set')
    }
    expect(order).toEqual([3, 1, 5, 2, 4])
  })

  it('caps 80 μm offsets while preserving the sandbox binding order', () => {
    let state = setTorque(setTolerance(createLock(STAGE_CONFIGS[2]), 80), 35)
    expect(state.offsets).toEqual([69, -27, 80, 16, -59])

    for (const id of [3, 1, 5, 2, 4]) {
      expect(getBindingIds(state)).toEqual([id])
      state = pressUntilSet(state, id).state
    }
    expect(state.unlocked).toBe(true)
  })

  it('deadlocks all pins at zero manufacturing tolerance', () => {
    let state = setTorque(createLock(STAGE_CONFIGS[0]), 38)
    expect(getBindingIds(state)).toEqual([1, 2, 3, 4, 5])
    expect(state.pins.every((pin) => pin.state === 'binding')).toBe(true)
    state = pressSeconds(selectPin(state, 2), 4)
    expect(state.pins[1].state).not.toBe('set')
    expect(state.pins[1].lift).toBeLessThan(0.14)
    expect(state.unlocked).toBe(false)
  })

  it('jams the load-bearing pin above 75% torque', () => {
    let state = setTorque(createLock(STAGE_CONFIGS[1]), 82)
    expect(getBindingIds(state)).toEqual([3])
    expect(state.pins[2].state).toBe('jammed')
    const before = state.pins[2].lift
    state = pressSeconds(state, 2)
    expect(state.pins[2].lift).toBeCloseTo(before, 5)
  })

  it('marks a mis-pushed loose pin overset and recovers only below 10% torque', () => {
    let state = setTorque(createLock(STAGE_CONFIGS[1]), 35)
    state = selectPin(state, 4)
    state = pressSeconds(state, 3)
    expect(state.pins[3].state).toBe('overset')
    expect(state.coreAngle).toBeLessThanOrEqual(2.4)

    state = setTorque(state, 8)
    state = pressSeconds(state, 2, 0)
    expect(state.pins[3].state).toBe('loose')
    expect(state.pins[3].lift).toBeLessThan(0.02)
  })

  it('drops already-set pins when torque falls below 10%', () => {
    let state = setTorque(createLock(STAGE_CONFIGS[1]), 35)
    state = pressUntilSet(state, 3).state
    expect(state.pins[2].state).toBe('set')

    state = setTorque(state, 9)
    state = pressSeconds(state, 1, 0)
    expect(state.pins.every((pin) => pin.state === 'loose')).toBe(true)
    expect(state.pins.every((pin) => pin.lift === 0)).toBe(true)
    expect(state.coreAngle).toBe(0)
  })

  it('does not unlock an empty or incomplete pin set', () => {
    const empty = createLock({ tolerance: 0, offsets: [] })
    expect(step(empty, 0)).toMatchObject({ unlocked: false, coreAngle: 0 })

    const three = createLock({ tolerance: 10, offsets: [1, 2, 3] })
    expect(step(three, 0).unlocked).toBe(false)
  })

  it('creates a false set and counter-rotation with a spool pin', () => {
    let state = toggleSpool(setTorque(createLock(STAGE_CONFIGS[2]), 35), true)
    const normals = [3, 1, 5, 2, 4].filter((id) => id !== 3)
    for (const pinId of normals) {
      state = pressUntilSet(state, pinId).state
    }
    expect(state.pins[2].state).toBe('binding')
    state = selectPin(state, 3)
    state = pressSeconds(state, 2.8)
    expect(state.pins[2].state).toBe('falseSet')
    expect(state.falseSetActive).toBe(true)
    expect(state.torque).toBe(35)

    state = pressSeconds(state, 0.6, 0)
    expect(state.coreAngle).toBeCloseTo(4, 5)

    state = pressSeconds(state, 3)
    expect(state.pins[2].state).toBe('falseSet')
    expect(state.counterRotation).toBeGreaterThan(0.5)
    expect(state.coreAngle).toBeLessThan(4)

    state = setTorque(state, 27)
    state = pressUntilSet(state, 3).state
    expect(state.pins[2].state).toBe('set')
    expect(state.unlocked).toBe(true)
  })

  it('unlocks only after all five pins are set', () => {
    let state = setTorque(createLock(STAGE_CONFIGS[1]), 35)
    for (const pinId of [3, 1, 5, 2, 4]) {
      state = pressUntilSet(state, pinId).state
    }
    expect(state.pins.every((pin) => pin.state === 'set')).toBe(true)
    expect(state.unlocked).toBe(true)
    expect(state.coreAngle).toBe(90)
    expect(pressSeconds(state, 1, 0).time).toBe(state.time)

    state = setTolerance(state, 12)
    expect(state.unlocked).toBe(false)
    expect(state.pins.every((pin) => pin.lift === 0)).toBe(true)
    expect(state.pins.filter((pin) => pin.state === 'binding')).toHaveLength(1)
  })
})
