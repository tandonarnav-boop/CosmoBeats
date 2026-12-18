import { it, expect } from 'vitest'
import { defaults } from '../src/state/config'
import { importPreset, validated } from '../src/state/presets'
it('round trips complete settings with a fresh identity', () => {
  const p = importPreset(JSON.stringify({ name: ' A ', id: 'old', config: defaults }))
  expect(p.name).toBe('A')
  expect(p.id).not.toBe('old')
  expect(p.config).toEqual(defaults)
})
it('rejects invalid, incomplete and unbounded settings', () => {
  for (const change of [
    { glow: NaN },
    { quality: 'Ultra' },
    { density: -1 },
    { motion: 3 },
    { reactive: 1 },
    { mood: 'Unknown' },
  ])
    expect(() => validated({ ...defaults, ...change })).toThrow()
  expect(() => importPreset('{}')).toThrow()
})
