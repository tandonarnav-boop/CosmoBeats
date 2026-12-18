import { expect, it } from 'vitest'
import { estimate, sampleMood, clearMood } from '../src/audio/mood'
import { signal } from '../src/state/config'
it('estimates contrasting descriptors and flags ambiguous profiles', () => {
  expect(estimate({ energy: 0.76, brightness: 0.28, weight: 0.4, rhythm: 0.89 }).name).toBe(
    'Energetic',
  )
  expect(estimate({ energy: 0.08, brightness: 0.28, weight: 0.18, rhythm: 0.14 }).name).toBe('Calm')
  expect(estimate({ energy: 0.27, brightness: 0.2, weight: 0.23, rhythm: 0.33 }).ambiguous).toBe(
    true,
  )
})
it('waits for a complete window and clears after silence', () => {
  clearMood()
  signal.energy = 0.3
  sampleMood(2, false, true)
  expect(signal.mood).toBe('')
  sampleMood(3, false, true)
  expect(signal.mood).toBeTruthy()
  sampleMood(2, false, false)
  expect(signal.mood).toBe('')
})
