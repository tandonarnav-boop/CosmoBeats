// Two original arrangements rendered off the main thread as stereo PCM.
const rate = 24000,
  tau = Math.PI * 2
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
function compose(variant: number) {
  const beat = 60 / (variant ? 120 : 96),
    bar = beat * 4,
    n = Math.round(rate * bar * 24)
  const chords = variant
    ? [
        [38, 53, 57, 60, 64],
        [34, 53, 57, 60, 62],
        [41, 53, 57, 60, 65],
        [36, 52, 55, 60, 64],
      ]
    : [
        [33, 52, 55, 60, 64],
        [29, 52, 57, 60, 65],
        [36, 52, 55, 59, 62],
        [31, 50, 55, 59, 62],
      ]
  const data = new ArrayBuffer(44 + n * 4),
    dv = new DataView(data)
  function tag(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) dv.setUint8(offset + i, text.charCodeAt(i))
  }
  function int(idx: number, v: number) {
    dv.setUint32(idx, v, true)
  }
  tag(0, 'RIFF')
  int(4, 36 + n * 4)
  tag(8, 'WAVEfmt ')
  int(16, 16)
  int(20, 131073)
  int(24, rate)
  int(28, rate * 4)
  int(32, 1048580)
  tag(36, 'data')
  int(40, n * 4)
  const out = new Int16Array(data, 44)
  let seed = 855,
    last = 0,
    snare = 0
  const notes = chords.map((chord) => chord.map(hz))
  const arp = variant ? [1, 4, 2, 3, 1, 2, 4, 2] : [2, 3, 4, 3, 2, 1, 2, 4]
  const peaks = new Float32Array(144)
  for (let i = 0; i < n; i++) {
    const t = i / rate,
      b = Math.floor(t / bar),
      freq = notes[b % 4],
      x = t % beat,
      y = t % bar,
      z = t % (beat * 0.5)
    const noise = (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1
    const hat = (noise - last) * Math.exp(-z * 49) * 0.062
    last = noise
    snare = 0.46 * snare + 0.54 * noise
    const clap = Math.floor(t / beat) % 2 ? snare * Math.exp(-x * 16) * 0.34 : 0
    const kick =
      Math.sin(tau * (49 * x + 2.65 * (1 - Math.exp(-x * 50)))) * Math.exp(-x * 10) * 0.57
    const bass = Math.sin(tau * freq[0] * y) * 0.26 * Math.min(1, x * 13, (beat - x) * 36)
    let pad = 0
    for (let j = 1; j <= 4; j++)
      pad += Math.sin(tau * freq[j] * y) + Math.sin(tau * (freq[j] + 0.77) * y)
    pad *= 0.026 * Math.min(1, y * 4, (bar - y) * 4)
    const lead = tau * freq[arp[Math.floor((y * 2) / beat)]] * z * (b % 8 >= 4 ? 2 : 1)
    const pluck =
      (Math.sin(lead) + 0.24 * Math.sin(lead * 2) + 0.12 * Math.sin(lead * 3)) *
      0.147 *
      Math.exp(-z * 11) *
      Math.min(1, z * 250, (beat * 0.5 - z) * 90)
    const drums = b === 11 || b === 19 ? 0 : kick + hat + (b > 0 ? clap : 0)
    const fade = Math.min(1, (n - i) / rate / 1.8)
    const dry = drums + bass + pad + pluck
    for (let ch = 0; ch < 2; ch++) {
      const j = i * 2 + ch,
        k = j - Math.floor(rate * beat * (ch ? 0.75 : 1.5)) * 2
      const sample = Math.tanh(dry + (k >= 0 ? (out[k] / 32768) * 0.235 : 0)) * fade
      out[j] = sample * 30000
      const index = Math.floor((i / n) * 144)
      peaks[index] = Math.max(peaks[index], Math.abs(sample))
    }
  }
  const max = Math.max(...peaks)
  postMessage({
    file: new Blob([data], { type: 'audio/wav' }),
    peaks: Array.from(peaks, (v) => v / max),
    id: 'demo' + variant,
    title: variant ? 'Lunar Bloom' : 'Stellar Drift',
    source: 'CosmoBeats · Demo',
    demo: true,
  })
}
compose(0)
compose(1)
close()
