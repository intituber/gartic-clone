let ctx: AudioContext | null = null
let muted = typeof localStorage !== 'undefined' && localStorage.getItem('gartic-muted') === '1'

export const isMuted = () => muted

export function setMuted(value: boolean) {
  muted = value
  localStorage.setItem('gartic-muted', value ? '1' : '0')
}

function tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.15, delay = 0) {
  if (muted) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const start = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + duration + 0.05)
  } catch {
    // audio is optional
  }
}

export const sounds = {
  tick: () => tone(880, 0.09, 'square', 0.07),
  buzzer: () => tone(150, 0.7, 'sawtooth', 0.18),
  join: () => {
    tone(660, 0.1)
    tone(990, 0.15, 'sine', 0.15, 0.1)
  },
  start: () => {
    tone(523, 0.12, 'triangle')
    tone(659, 0.12, 'triangle', 0.15, 0.12)
    tone(784, 0.25, 'triangle', 0.15, 0.24)
  },
  vote: () => tone(740, 0.12, 'triangle'),
  fanfare: () => {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, i * 0.15))
  },
}
