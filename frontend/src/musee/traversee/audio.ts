import type { RouteId } from '../data/traversee/scenes'

/**
 * Sons de La Traversée, synthétisés (aucun fichier audio) et coupés par défaut.
 * Le contexte audio n'est créé qu'après un geste du passager.
 *   - roulement : bruit brun filtré dont le volume et le grave suivent la vitesse
 *   - Porte     : cloche claire, partiels dorés
 *   - passé     : triade descendante, douce et chaude
 *   - futur     : arpège montant, cristallin, avec un écho
 *   - scène     : souffle bref au passage d'une lumière du tunnel
 *   - arrivée   : accord qui se pose
 */
class TraverseeAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private rumbleGain: GainNode | null = null
  private rumbleFilter: BiquadFilterNode | null = null
  private enabled = false

  get isEnabled() {
    return this.enabled
  }

  setEnabled(on: boolean) {
    this.enabled = on
    if (on) this.ensure()
    if (this.ctx && this.master) {
      if (on) void this.ctx.resume()
      this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.15)
    }
  }

  private ensure() {
    if (this.ctx) return
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.master = master

    // Roulement : bruit brun en boucle
    const length = ctx.sampleRate * 3
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      data[i] = last * 3.2
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 120
    const gain = ctx.createGain()
    gain.gain.value = 0
    noise.connect(filter).connect(gain).connect(master)
    noise.start()
    this.rumbleFilter = filter
    this.rumbleGain = gain
  }

  /** Appelé quelques fois par seconde : le roulement suit la vitesse du train. */
  setSpeed(speed: number) {
    if (!this.ctx || !this.rumbleGain || !this.rumbleFilter) return
    const k = Math.min(1, speed / 36)
    const now = this.ctx.currentTime
    this.rumbleGain.gain.setTargetAtTime(0.05 + k * 0.28, now, 0.4)
    this.rumbleFilter.frequency.setTargetAtTime(90 + k * 420, now, 0.4)
  }

  private tone(freq: number, at: number, dur: number, type: OscillatorType, level: number, filterHz = 6000, echo = false) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master || !this.enabled) return
    const t0 = ctx.currentTime + at
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = freq
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = filterHz
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(level, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(f).connect(g).connect(master)
    if (echo) {
      const d = ctx.createDelay(1)
      d.delayTime.value = 0.22
      const fb = ctx.createGain()
      fb.gain.value = 0.35
      g.connect(d)
      d.connect(fb).connect(d)
      d.connect(master)
      window.setTimeout(() => {
        d.disconnect()
        fb.disconnect()
      }, (at + dur + 2) * 1000)
    }
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  }

  private whoosh(at: number, dur: number, from: number, to: number, level: number) {
    const ctx = this.ctx
    const master = this.master
    if (!ctx || !master || !this.enabled) return
    const t0 = ctx.currentTime + at
    const len = Math.floor(ctx.sampleRate * dur)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 0.8
    f.frequency.setValueAtTime(from, t0)
    f.frequency.exponentialRampToValueAtTime(to, t0 + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(level, t0 + dur * 0.45)
    g.gain.linearRampToValueAtTime(0, t0 + dur)
    src.connect(f).connect(g).connect(master)
    src.start(t0)
  }

  portal() {
    ;[523.25, 784, 1046.5, 1568].forEach((f, i) => this.tone(f, i * 0.04, 2.6 - i * 0.3, 'sine', 0.12 / (i + 1)))
    this.whoosh(0, 1.4, 300, 3200, 0.22)
  }

  route(route: RouteId) {
    if (route === 'passe') {
      // Descendante, chaude : la mémoire
      ;[392, 329.63, 261.63].forEach((f, i) => this.tone(f, i * 0.32, 2.2, 'triangle', 0.12, 1400))
      this.whoosh(0, 1.6, 1800, 260, 0.14)
    } else {
      // Montante, cristalline : l'avenir
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.12, 1.4, 'sine', 0.09, 8000, true))
      this.whoosh(0, 1.2, 400, 4200, 0.14)
    }
  }

  scene(route: RouteId) {
    this.whoosh(0, 0.9, route === 'passe' ? 900 : 2400, route === 'passe' ? 380 : 900, 0.08)
  }

  arrival() {
    ;[261.63, 329.63, 392, 523.25].forEach((f) => this.tone(f, 0, 3.2, 'sine', 0.06, 2400))
  }

  /** Coupe tout et remet le roulement au silence (rejouer, quitter). */
  reset() {
    this.setSpeed(0)
  }
}

export const traverseeAudio = new TraverseeAudio()
