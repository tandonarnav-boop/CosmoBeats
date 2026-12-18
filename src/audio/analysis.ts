import { clearMood, sampleMood } from './mood'
import { signal } from '../state/config'

export class BeatTracker {
  private mean = 0
  private last = -Infinity
  private intervals: number[] = []
  bpm = 0
  // Adaptive spectral flux threshold and a refractory interval reject sustained notes.
  push(flux: number, level: number, now: number) {
    const gap = now - this.last
    const beat = level > 0.003 && gap > 0.265 && flux > Math.max(0.003, this.mean * 2.6)
    this.mean += 0.09 * (flux - this.mean)
    if (gap > 2) {
      this.intervals = []
      this.bpm = 0
    }
    if (beat) {
      if (gap < 1.15) {
        this.intervals.push(gap)
        if (this.intervals.length > 16) this.intervals.shift()
        const sorted = this.intervals.slice().sort((a, b) => a - b)
        const median = sorted[Math.floor(sorted.length / 2)]
        const stable = sorted.filter((x) => Math.abs(x - median) < 0.065)
        this.bpm =
          stable.length >= 4 && stable.length >= sorted.length * 0.53
            ? Math.round((60 * stable.length) / stable.reduce((a, b) => a + b, 0))
            : 0
      }
      this.last = now
    }
    return beat
  }
}
export function rms(values: Float32Array) {
  let power = 0
  for (const sample of values) power += sample * sample
  return Math.sqrt(power / values.length)
}
export function band(spectrum: Float32Array, hz: number, from: number, to: number) {
  let sum = 0
  for (let i = Math.ceil(from / hz); i < Math.min(spectrum.length, Math.ceil(to / hz)); i++)
    sum += 10 ** (spectrum[i] / 10)
  return Math.sqrt(sum)
}
export const wave = new Float32Array(2048),
  bins = new Float32Array(1024).fill(-Infinity)
let tracker = new BeatTracker(),
  previous = new Float32Array(1024)
export function resetAnalysis() {
  tracker = new BeatTracker()
  clearMood()
  previous.fill(0)
  signal.bpm = 0
}
export function analyse(analyser: AnalyserNode | null, now: number, dt: number) {
  if (analyser) {
    analyser.getFloatTimeDomainData(wave)
    analyser.getFloatFrequencyData(bins)
  } else {
    wave.fill(0)
    bins.fill(-Infinity)
  }
  const hz = (analyser?.context.sampleRate ?? 48000) / wave.length
  const rmsValue = rms(wave)
  let flux = 0
  for (let i = 1; i < bins.length; i++) {
    const v = 10 ** (bins[i] / 20),
      delta = Math.max(0, v - previous[i])
    flux += delta * delta * (i * hz < 170 ? 3 : 1)
    previous[i] = v
  }
  const beat = tracker.push(Math.sqrt(flux), rmsValue, now)
  if (beat) signal.beats++
  signal.pulse = beat ? 1 : signal.pulse * Math.exp(-dt * 6)
  signal.bpm = tracker.bpm
  // Normalized display envelopes. Raw RMS and FFT magnitudes remain linear above.
  function envelope(key: 'bass' | 'mid' | 'high' | 'energy', value: number) {
    const next = Math.min(1, value)
    signal[key] += (next - signal[key]) * (1 - Math.exp(-dt * (next > signal[key] ? 21 : 7)))
  }
  envelope('bass', band(bins, hz, 20, 180) * 4.6)
  envelope('mid', band(bins, hz, 180, 2200) * 6)
  envelope('high', band(bins, hz, 2200, 16000) * 12)
  envelope('energy', rmsValue * 3.2)
  sampleMood(dt, beat, !!analyser)
  return beat
}
