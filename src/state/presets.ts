import { defaults, type Config } from './config'
import { moods } from '../audio/mood'
export type Preset = { id: string; name: string; config: Config }
export const choices: Record<string, readonly string[]> = {
  sky: ['Nebula', 'Stardust', 'Void'],
  quality: ['Auto', 'Low', 'Medium', 'High'],
  mood: ['Auto', ...moods],
}
export const sliders = {
  motion: 'Animation intensity',
  speed: 'Orbital speed',
  reaction: 'Audio response',
  density: 'Particle density',
  light: 'Lighting',
  glow: 'Planet glow',
  camera: 'Camera movement',
}
export function validated(value: unknown): Config {
  if (typeof value !== 'object' || !value) throw Error('Invalid settings')
  const result = { ...defaults }
  for (const key of Object.keys(defaults) as (keyof Config)[]) {
    const v = (value as Record<string, unknown>)[key]
    if (
      typeof v !== typeof defaults[key] ||
      (typeof v === 'number' && (!Number.isFinite(v) || v < 0 || v > 2)) ||
      (typeof v === 'string' && !choices[key].includes(v))
    )
      throw Error('Invalid ' + key)
    Object.assign(result, { [key]: v })
  }
  return result
}
export function importPreset(input: string): Preset {
  const { name, config } = JSON.parse(input)
  if (typeof name !== 'string' || !name.trim() || name.length > 60)
    throw Error('Invalid preset name')
  return { name: name.trim(), config: validated(config), id: crypto.randomUUID() }
}
export function loadConfig() {
  try {
    return validated(JSON.parse(localStorage.getItem('cb.settings') || ''))
  } catch {
    return { ...defaults, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }
  }
}
export function loadPresets(): Preset[] {
  try {
    const saved = JSON.parse(localStorage.getItem('cb.presets') || '[]')
    return saved.map((p: Preset) => importPreset(JSON.stringify(p)))
  } catch {
    return []
  }
}
