import { useEffect, useRef, useState } from 'react'
import { bins, wave } from '../audio/analysis'
import { signal } from '../state/config'
export function Analysis() {
  const element = useRef<HTMLCanvasElement>(null)
  const [, refresh] = useState(0)
  useEffect(() => {
    const ctx = element.current!.getContext('2d')!
    const timer = setInterval(() => {
      ctx.clearRect(0, 0, 560, 250)
      ctx.fillStyle = '#b39aff'
      for (let i = 0; i < 80; i++) {
        const a = Math.floor(2 ** (i / 8)),
          b = Math.ceil(2 ** ((i + 1) / 8))
        let peak = -100
        for (let k = a; k < b; k++) peak = Math.max(peak, bins[k])
        ctx.fillRect(i * 7, 110, 4, -Math.max(1, (peak + 95) * 1.1))
      }
      ctx.beginPath()
      for (let i = 0; i < wave.length; i += 2)
        ctx.lineTo((i * 560) / wave.length, 191 - wave[i] * 55)
      ctx.lineWidth = 2
      ctx.strokeStyle = '#8fdbfc'
      ctx.stroke()
      refresh((x) => x + 1)
    }, 50)
    return () => clearInterval(timer)
  }, [])
  return (
    <>
      <small>Frequency spectrum · waveform</small>
      <canvas ref={element} width="560" height="250" aria-label="Live spectrum and waveform" />
      {(['bass', 'mid', 'high', 'energy'] as const).map((key, i) => (
        <label className="row" key={key}>
          {['Bass', 'Midrange', 'Treble', 'Energy'][i]}
          <meter value={signal[key]} />
          {Math.round(signal[key] * 100)}%
        </label>
      ))}
      <p>Smoothed, normalized levels before volume control.</p>
      <div className="row">
        Estimated BPM <b>{signal.bpm || '—'}</b>
      </div>
      <div className="row">
        Mood estimate <b>{signal.mood || '—'}</b>
      </div>
      <p>
        Heuristic · {signal.status}. Based on energy, band balance and rhythm over five seconds.
      </p>
    </>
  )
}
