import { signal } from '../state/config'
export const moods = ['Happy', 'Sad', 'Romantic', 'Energetic', 'Calm', 'Dark'] as const
export type Mood = (typeof moods)[number]
type Features = { energy: number; brightness: number; weight: number; rhythm: number }
const profiles: Record<Mood, number[]> = {
  Happy: [0.47, 0.39, 0.29, 0.65],
  Sad: [0.2, 0.17, 0.19, 0.25],
  Romantic: [0.34, 0.22, 0.27, 0.41],
  Energetic: [0.74, 0.3, 0.43, 0.89],
  Calm: [0.11, 0.28, 0.21, 0.14],
  Dark: [0.33, 0.07, 0.61, 0.34],
}
// Hand-authored reference points, not learned parameters or calibrated probabilities.
export function estimate(x: Features) {
  const nearest = moods
    .map((name) => ({
      name,
      d: Math.hypot(
        ...profiles[name].map((v, i) => v - [x.energy, x.brightness, x.weight, x.rhythm][i]),
      ),
    }))
    .sort((a, b) => a.d - b.d)
  return {
    name: nearest[0].name,
    ambiguous: nearest[0].d > 0.38 || nearest[1].d - nearest[0].d < 0.075,
  }
}
let seconds = 0,
  level = 0,
  high = 0,
  bass = 0,
  total = 0,
  beats = 0,
  quiet = 0
export function clearMood() {
  seconds = level = high = bass = total = beats = quiet = 0
  signal.mood = ''
  signal.status = 'Waiting for audio'
}
export function sampleMood(dt: number, beat: boolean, active: boolean) {
  if (!active || signal.energy < 0.008) {
    quiet += dt
    if (quiet > 1.8) clearMood()
    return
  }
  quiet = 0
  if (!signal.mood) signal.status = 'Listening…'
  seconds += dt
  level += signal.energy * dt
  high += signal.high * dt
  bass += signal.bass * dt
  total += (signal.bass + signal.high + signal.mid) * dt
  if (beat) beats++
  if (seconds < 5) return
  const result = estimate({
    energy: level / seconds,
    brightness: high / (total || 1),
    weight: bass / (total || 1),
    rhythm: Math.min(1, signal.bpm ? signal.bpm / 165 : beats / seconds / 2.8),
  })
  signal.mood = result.name
  signal.status = result.ambiguous ? 'Uncertain match' : 'Distinct match'
  seconds = level = high = bass = total = beats = 0
}
