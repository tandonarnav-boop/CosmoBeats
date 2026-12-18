export const defaults = {
  motion: 1,
  speed: 1,
  reaction: 1,
  density: 1,
  light: 1,
  glow: 1,
  camera: 1,
  sky: 'Nebula',
  mood: 'Auto',
  quality: 'Auto',
  effects: true,
  labels: true,
  reduced: false,
  reactive: true,
}
export type Config = typeof defaults
export type Mode = 'Explore' | 'Journey' | 'Classic'
export const signal = {
  bass: 0,
  mid: 0,
  high: 0,
  energy: 0,
  pulse: 0,
  beats: 0,
  mood: '',
  status: 'Waiting for audio',
  bpm: 0,
}
export const performanceInfo = { fps: 0, calls: 0, textures: 0, geometries: 0, quality: '' }
