import { it, expect } from 'vitest'
import { rms, band, BeatTracker, analyse } from '../src/audio/analysis'
import { signal } from '../src/state/config'
it('computes sine RMS and separates the bass band', () => {
  const samples = Float32Array.from({ length: 4800 }, (_, i) => Math.sin((i * Math.PI) / 240))
  expect(rms(samples)).toBeCloseTo(Math.SQRT1_2)
  const bins = new Float32Array(1024).fill(-Infinity)
  bins[4] = -20
  expect(band(bins, 24, 20, 180)).toBeCloseTo(0.1)
  expect(band(bins, 24, 180, 2200)).toBe(0)
})
it('tracks a 120 bpm pulse train and rejects secondary onsets', () => {
  const tracker = new BeatTracker()
  let beats = 0
  for (let i = 0; i < 480; i++)
    if (tracker.push(i % 30 === 0 || i % 30 === 4 ? 0.2 : 0, 0.1, i / 60)) beats++
  expect(beats).toBe(16)
  expect(tracker.bpm).toBe(120)
  expect(tracker.push(0, 0, 12)).toBe(false)
  expect(tracker.bpm).toBe(0)
})
it('releases to silence with no phantom pulses', () => {
  signal.energy = 1
  for (let i = 0; i < 120; i++) expect(analyse(null, i / 60, 1 / 60)).toBe(false)
  expect(signal.energy).toBeLessThan(0.00001)
})
