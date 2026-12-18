import { Vector3 } from 'three'
import type { Mood } from '../audio/mood'
// Sky, dust and rim light, relative motion, illumination, transient strength.
export const themes: Record<Mood | 'Auto', [Vector3, Vector3, number, number, number]> = {
  Auto: [new Vector3(1, 1, 1), new Vector3(1, 1, 1), 1, 1, 1],
  Happy: [new Vector3(1.52, 1.31, 0.62), new Vector3(1.42, 1.22, 0.68), 1.19, 1.15, 1.1],
  Sad: [new Vector3(0.45, 0.87, 1.31), new Vector3(0.56, 0.81, 1.36), 0.62, 0.78, 0.48],
  Romantic: [new Vector3(1.49, 0.96, 1.07), new Vector3(1.5, 0.76, 1.16), 0.76, 0.98, 0.7],
  Energetic: [new Vector3(1.29, 0.83, 1.51), new Vector3(1.3, 0.95, 1.67), 1.55, 1.22, 1.38],
  Calm: [new Vector3(0.34, 1.65, 1.21), new Vector3(0.48, 1.56, 1.37), 0.51, 0.92, 0.48],
  Dark: [new Vector3(0.71, 0.36, 0.85), new Vector3(0.9, 0.45, 1.2), 0.86, 0.64, 0.91],
}
