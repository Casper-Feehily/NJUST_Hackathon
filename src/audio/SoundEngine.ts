/**
 * Tiny procedural sound engine for the lock lab.
 *
 * Everything is synthesized with the Web Audio API: oscillators, a shared
 * white-noise buffer, biquad filters and gain envelopes. No audio assets and
 * no third-party libraries are involved.
 *
 * The AudioContext is created lazily (on `init()` or the first effect) because
 * browsers only allow audio to start after a user gesture. Every public play
 * method is synchronous and swallows audio errors so a missing/suspended
 * context can never break the UI.
 */

const SILENCE = 0.0001
const DEFAULT_VOLUME = 0.85
/** Minimum gap between friction grains, to avoid one voice per animation frame. */
const FRICTION_MIN_INTERVAL_MS = 80

type FilterSpec = {
  type: BiquadFilterType
  frequency: number
  endFrequency?: number
  q?: number
}

type OscSpec = {
  type: OscillatorType
  frequency: number
  endFrequency?: number
  duration: number
  gain: number
  /** Absolute AudioContext time at which the voice starts. */
  when: number
  attack?: number
  filter?: FilterSpec
}

type NoiseSpec = {
  filter: BiquadFilterType
  frequency: number
  endFrequency?: number
  q?: number
  duration: number
  gain: number
  /** Absolute AudioContext time at which the voice starts. */
  when: number
  attack?: number
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

export class SoundEngine {
  private ac: AudioContext | null = null
  private bus: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private muted = false
  private readonly volume = DEFAULT_VOLUME
  private lastFrictionAt = Number.NEGATIVE_INFINITY

  constructor() {
    // Deliberately does nothing: creating or resuming an AudioContext before a
    // user gesture would be blocked or produce silence.
  }

  /** Lazily create the AudioContext and resume it if the browser suspended it. */
  async init(): Promise<void> {
    const ac = this.ensureContext()
    if (!ac) return
    if (ac.state === 'suspended') {
      try {
        await ac.resume()
      } catch {
        // Autoplay policy can still reject this; the next gesture retries.
      }
    }
  }

  /** Mute/unmute without tearing down the context. */
  setMuted(muted: boolean): void {
    this.muted = muted
    const ac = this.ac
    const bus = this.bus
    if (!ac || !bus) return
    try {
      bus.gain.cancelScheduledValues(ac.currentTime)
      bus.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        ac.currentTime,
        0.015,
      )
    } catch {
      // The context may have been closed; ignore.
    }
  }

  /** A loose tumbler: a crisp double "tick-tick" of a spring. */
  springTick(): void {
    this.run((ac, out) => {
      const t = ac.currentTime + 0.004

      for (let hit = 0; hit < 2; hit += 1) {
        const when = t + hit * 0.055
        const bend = hit === 0 ? 1 : 0.82

        this.playNoise(ac, out, {
          filter: 'bandpass',
          frequency: 4200 * bend,
          q: 1.8,
          duration: 0.028,
          gain: 0.075,
          when,
        })
        this.playOsc(ac, out, {
          type: 'square',
          frequency: 3100 * bend,
          endFrequency: 1300 * bend,
          duration: 0.034,
          gain: 0.045,
          when,
          filter: { type: 'highpass', frequency: 900, q: 0.6 },
        })
        this.playOsc(ac, out, {
          type: 'sine',
          frequency: 4900 * bend,
          endFrequency: 3800 * bend,
          duration: 0.018,
          gain: 0.028,
          when,
        })
      }
    })
  }

  /**
   * Low, fine-grained friction while a pin is under load.
   * Throttled so a per-frame caller cannot stack hundreds of voices.
   */
  friction(intensity = 0.5): void {
    if (this.muted) return

    const stamp =
      typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (stamp - this.lastFrictionAt < FRICTION_MIN_INTERVAL_MS) return
    this.lastFrictionAt = stamp

    const level = Number.isFinite(intensity) ? clamp(intensity, 0, 1) : 0.5

    this.run((ac, out) => {
      const t = ac.currentTime + 0.004
      const duration = 0.16 + level * 0.1

      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 300 + level * 260,
        endFrequency: 150 + level * 90,
        q: 0.9,
        duration,
        gain: 0.035 + level * 0.05,
        when: t,
        attack: 0.012,
      })
      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 68 + level * 22,
        endFrequency: 46,
        duration: duration * 0.9,
        gain: 0.02 + level * 0.028,
        when: t,
        attack: 0.02,
      })
      this.playOsc(ac, out, {
        type: 'triangle',
        frequency: 120 + level * 40,
        endFrequency: 70,
        duration: 0.1,
        gain: 0.012 + level * 0.012,
        when: t + 0.01,
        attack: 0.01,
      })
    })
  }

  /** A pin seating perfectly: a very short, bright metallic click. */
  setClick(): void {
    this.run((ac, out) => {
      const t = ac.currentTime + 0.003

      this.playNoise(ac, out, {
        filter: 'highpass',
        frequency: 5200,
        q: 0.8,
        duration: 0.018,
        gain: 0.09,
        when: t,
      })
      this.playOsc(ac, out, {
        type: 'square',
        frequency: 4700,
        endFrequency: 3600,
        duration: 0.014,
        gain: 0.045,
        when: t,
        filter: { type: 'highpass', frequency: 2400 },
      })
      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 7100,
        endFrequency: 6000,
        duration: 0.024,
        gain: 0.032,
        when: t,
      })
      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 560,
        endFrequency: 430,
        duration: 0.03,
        gain: 0.025,
        when: t,
      })
    })
  }

  /** A false set: a dull jam followed by a short backward/anti-rotation grind. */
  falseSet(): void {
    this.run((ac, out) => {
      const t = ac.currentTime + 0.004

      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 520,
        endFrequency: 150,
        q: 0.8,
        duration: 0.24,
        gain: 0.09,
        when: t,
        attack: 0.008,
      })
      this.playOsc(ac, out, {
        type: 'sawtooth',
        frequency: 150,
        endFrequency: 78,
        duration: 0.2,
        gain: 0.06,
        when: t,
        filter: {
          type: 'lowpass',
          frequency: 700,
          endFrequency: 260,
          q: 1.1,
        },
      })
      this.playOsc(ac, out, {
        type: 'square',
        frequency: 96,
        endFrequency: 70,
        duration: 0.07,
        gain: 0.05,
        when: t + 0.09,
        filter: { type: 'lowpass', frequency: 420 },
      })
      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 380,
        duration: 0.07,
        gain: 0.05,
        when: t + 0.09,
      })
      // Reverse kick: the cylinder springs back a little.
      this.playOsc(ac, out, {
        type: 'triangle',
        frequency: 110,
        endFrequency: 175,
        duration: 0.14,
        gain: 0.03,
        when: t + 0.15,
        filter: { type: 'lowpass', frequency: 500 },
      })
    })
  }

  /** Overset: a heavy, muffled warning thud (two low hits). */
  overset(): void {
    this.run((ac, out) => {
      const t = ac.currentTime + 0.004

      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 110,
        endFrequency: 40,
        duration: 0.42,
        gain: 0.24,
        when: t,
        attack: 0.004,
      })
      this.playOsc(ac, out, {
        type: 'triangle',
        frequency: 190,
        endFrequency: 85,
        duration: 0.2,
        gain: 0.06,
        when: t,
      })
      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 240,
        endFrequency: 70,
        q: 0.7,
        duration: 0.3,
        gain: 0.14,
        when: t,
        attack: 0.006,
      })
      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 82,
        endFrequency: 55,
        duration: 0.22,
        gain: 0.09,
        when: t + 0.13,
        attack: 0.004,
      })
      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 180,
        duration: 0.18,
        gain: 0.08,
        when: t + 0.13,
      })
    })
  }

  /** Full unlock: a bright, ascending mechanical release with a little air. */
  unlock(): void {
    this.run((ac, out) => {
      const t = ac.currentTime + 0.004

      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 190,
        endFrequency: 70,
        duration: 0.18,
        gain: 0.075,
        when: t,
        attack: 0.005,
      })
      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 900,
        endFrequency: 300,
        q: 0.8,
        duration: 0.12,
        gain: 0.05,
        when: t,
      })

      const partials = [2300, 3000, 3900, 5200]
      partials.forEach((frequency, index) => {
        const when = t + 0.035 + index * 0.038
        this.playOsc(ac, out, {
          type: 'square',
          frequency,
          endFrequency: frequency * 0.86,
          duration: 0.02,
          gain: 0.05,
          when,
          filter: { type: 'highpass', frequency: 1500 },
        })
        this.playNoise(ac, out, {
          filter: 'bandpass',
          frequency: frequency * 1.1,
          q: 2,
          duration: 0.018,
          gain: 0.045,
          when,
        })
      })

      this.playNoise(ac, out, {
        filter: 'highpass',
        frequency: 3000,
        endFrequency: 9000,
        q: 0.7,
        duration: 0.26,
        gain: 0.035,
        when: t + 0.02,
        attack: 0.04,
      })
      this.playOsc(ac, out, {
        type: 'sine',
        frequency: 6600,
        endFrequency: 7200,
        duration: 0.06,
        gain: 0.03,
        when: t + 0.19,
      })
    })
  }

  /** Optional UI error buzz: two short descending square tones. */
  error(): void {
    this.run((ac, out) => {
      const t = ac.currentTime + 0.004

      this.playOsc(ac, out, {
        type: 'square',
        frequency: 360,
        endFrequency: 300,
        duration: 0.07,
        gain: 0.04,
        when: t,
        filter: { type: 'lowpass', frequency: 1100, q: 0.7 },
      })
      this.playOsc(ac, out, {
        type: 'square',
        frequency: 260,
        endFrequency: 200,
        duration: 0.09,
        gain: 0.04,
        when: t + 0.09,
        filter: { type: 'lowpass', frequency: 900, q: 0.7 },
      })
      this.playNoise(ac, out, {
        filter: 'lowpass',
        frequency: 320,
        duration: 0.12,
        gain: 0.035,
        when: t,
        attack: 0.01,
      })
    })
  }

  /** Stop all scheduled sound and release the audio device. */
  dispose(): void {
    const ac = this.ac
    this.ac = null
    this.bus = null
    this.noiseBuffer = null
    if (!ac || ac.state === 'closed') return
    void ac.close().catch(() => undefined)
  }

  private ensureContext(): AudioContext | null {
    if (this.ac) return this.ac

    try {
      if (typeof window === 'undefined') return null
      const Ctor = window.AudioContext
      if (typeof Ctor !== 'function') return null

      const ac = new Ctor({ latencyHint: 'interactive' })
      const master = ac.createGain()
      master.gain.value = this.muted ? 0 : this.volume

      const compressor = ac.createDynamicsCompressor()
      compressor.threshold.value = -16
      compressor.knee.value = 12
      compressor.ratio.value = 6
      compressor.attack.value = 0.003
      compressor.release.value = 0.18

      master.connect(compressor)
      compressor.connect(ac.destination)

      this.ac = ac
      this.bus = master
      this.noiseBuffer = this.buildNoiseBuffer(ac)
      this.resumeIfNeeded(ac)
      return ac
    } catch {
      return null
    }
  }

  private buildNoiseBuffer(ac: AudioContext): AudioBuffer {
    const frames = Math.max(1, Math.floor(ac.sampleRate))
    const buffer = ac.createBuffer(1, frames, ac.sampleRate)
    const data = buffer.getChannelData(0)

    let previous = 0
    for (let i = 0; i < frames; i += 1) {
      const white = Math.random() * 2 - 1
      // A gentle one-pole low-pass keeps the buffer from sounding harsh.
      previous = previous * 0.15 + white * 0.85
      data[i] = previous
    }
    return buffer
  }

  private resumeIfNeeded(ac: AudioContext): void {
    if (ac.state !== 'suspended') return
    void ac.resume().catch(() => undefined)
  }

  /** Runs a synthesis callback, guaranteeing that audio failures never throw. */
  private run(play: (ac: AudioContext, out: AudioNode) => void): void {
    if (this.muted) return

    try {
      const ac = this.ensureContext()
      const out = this.bus
      if (!ac || !out) return
      this.resumeIfNeeded(ac)
      play(ac, out)
    } catch {
      // Audio is cosmetic; never let it take the UI down.
    }
  }

  private playOsc(ac: AudioContext, out: AudioNode, spec: OscSpec): void {
    const duration = Math.max(0.01, spec.duration)
    const attack = clamp(spec.attack ?? 0.003, 0.0005, duration * 0.8)
    const start = spec.when

    const gain = ac.createGain()
    gain.gain.setValueAtTime(SILENCE, start)
    gain.gain.exponentialRampToValueAtTime(
      Math.max(spec.gain, SILENCE),
      start + attack,
    )
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration)
    gain.gain.setValueAtTime(0, start + duration + 0.005)

    const osc = ac.createOscillator()
    osc.type = spec.type
    osc.frequency.setValueAtTime(Math.max(20, spec.frequency), start)
    if (spec.endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, spec.endFrequency),
        start + duration,
      )
    }

    let tail: AudioNode = osc
    if (spec.filter) {
      const filter = ac.createBiquadFilter()
      filter.type = spec.filter.type
      filter.frequency.setValueAtTime(
        Math.max(20, spec.filter.frequency),
        start,
      )
      if (spec.filter.endFrequency !== undefined) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(20, spec.filter.endFrequency),
          start + duration,
        )
      }
      filter.Q.value = spec.filter.q ?? 0.7
      tail.connect(filter)
      tail = filter
    }

    tail.connect(gain)
    gain.connect(out)
    osc.start(start)
    osc.stop(start + duration + 0.01)
  }

  private playNoise(ac: AudioContext, out: AudioNode, spec: NoiseSpec): void {
    const buffer = this.noiseBuffer
    if (!buffer) return

    const duration = Math.max(0.01, Math.min(spec.duration, buffer.duration))
    const attack = clamp(spec.attack ?? 0.003, 0.0005, duration * 0.8)
    const start = spec.when
    const offset = Math.random() * Math.max(0, buffer.duration - duration - 0.01)

    const source = ac.createBufferSource()
    source.buffer = buffer

    const filter = ac.createBiquadFilter()
    filter.type = spec.filter
    filter.frequency.setValueAtTime(Math.max(20, spec.frequency), start)
    if (spec.endFrequency !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(20, spec.endFrequency),
        start + duration,
      )
    }
    filter.Q.value = spec.q ?? 0.7

    const gain = ac.createGain()
    gain.gain.setValueAtTime(SILENCE, start)
    gain.gain.exponentialRampToValueAtTime(
      Math.max(spec.gain, SILENCE),
      start + attack,
    )
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration)
    gain.gain.setValueAtTime(0, start + duration + 0.005)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(out)
    source.start(start, offset, duration)
  }
}

/** Shared engine; safe to import from any component. */
export const soundEngine = new SoundEngine()
