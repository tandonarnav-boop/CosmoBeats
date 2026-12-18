import { useEffect, useRef, useState } from 'react'
import { Settings2, Copy, Download, Trash2, Pencil, Upload } from 'lucide-react'
import { Icon } from './Player'
import { defaults, performanceInfo, type Config } from '../state/config'
import { choices, sliders, importPreset, type Preset } from '../state/presets'
type Props = {
  config: Config
  set: (c: Config) => void
  open: (p: string) => void
  notice: (m: string) => void
  presets: Preset[]
  save: (p: Preset[]) => void
}
export function Preferences({
  config: c,
  set,
  open,
  notice,
  presets,
  save,
  creator,
}: Props & { creator: boolean }) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (creator) return
    const timer = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [creator])
  const file = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const select = (key: 'sky' | 'mood' | 'quality', label: string) => (
    <label className="row">
      {label}
      <select value={c[key]} onChange={(e) => set({ ...c, [key]: e.target.value })}>
        {choices[key].map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </label>
  )
  const toggle = (key: 'reduced' | 'labels' | 'effects' | 'reactive', label: string) => (
    <label className="row">
      {label}
      <input
        type="checkbox"
        checked={c[key]}
        onChange={(e) => set({ ...c, [key]: e.target.checked })}
      />
    </label>
  )
  const quality = select('quality', 'Graphics quality')
  const reset = (
    <button
      className="secondary"
      onClick={() => {
        if (confirm('Reset visual settings to defaults? Saved presets will remain.'))
          set({ ...defaults, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches })
      }}
    >
      Reset to defaults
    </button>
  )
  const range = (key: keyof typeof sliders) => (
    <label className="range" key={key}>
      {sliders[key]}
      <span>{Math.round(c[key] * 100)}%</span>
      <input
        type="range"
        min="0"
        max="2"
        step=".05"
        value={c[key]}
        onChange={(e) => set({ ...c, [key]: +e.target.value })}
      />
    </label>
  )
  if (!creator)
    return (
      <>
        {quality}
        {toggle('reduced', 'Reduced motion')}
        {toggle('labels', 'Planet labels')}
        {toggle('reactive', 'Audio reactions')}
        {range('motion')}
        <p>Reduced motion stops idle movement, disables shockwaves and softens reactions.</p>
        <small>
          {performanceInfo.fps
            ? performanceInfo.quality +
              ' · ' +
              performanceInfo.fps +
              ' FPS · ' +
              performanceInfo.calls +
              ' draw calls · ' +
              performanceInfo.textures +
              ' textures'
            : 'Measuring renderer…'}
        </small>
        <hr />
        <button onClick={() => open('Universe Creator')}>
          <Settings2 />
          Universe Creator
        </button>
        <button onClick={() => open('About')}>About, shortcuts & credits</button>
        {reset}
      </>
    )
  function exportPreset(p: Preset) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }),
    )
    a.download = 'CosmoBeats-' + p.name.replace(/[^a-z0-9_-]/gi, '-') + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <>
      {select('mood', 'Mood theme')}
      {select('sky', 'Environment')}
      {quality}
      {toggle('effects', 'Orbit lines & shockwaves')}
      {toggle('labels', 'Planet labels')}
      {(Object.keys(sliders) as (keyof typeof sliders)[]).map(range)}
      {reset}
      <hr />
      <h3>My universes</h3>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) {
            save([...presets, { name: name.trim(), id: crypto.randomUUID(), config: c }])
            setName('')
          }
        }}
      >
        <input
          aria-label="Preset name"
          placeholder="Preset name"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="primary" disabled={!name.trim()}>
          Save
        </button>
      </form>
      {presets.map((p) => (
        <div className="row item" key={p.id}>
          <button
            title={'Load ' + p.name}
            onClick={() => {
              set(p.config)
              notice('Loaded ' + p.name)
            }}
          >
            <span>{p.name}</span>
          </button>
          <Icon
            title="Rename"
            click={() => {
              const next = prompt('Rename universe', p.name)?.trim().slice(0, 60)
              if (next) save(presets.map((v) => (v === p ? { ...v, name: next } : v)))
            }}
          >
            <Pencil />
          </Icon>
          <Icon
            title="Duplicate"
            click={() =>
              save([
                ...presets,
                { ...p, id: crypto.randomUUID(), name: p.name.slice(0, 55) + ' copy' },
              ])
            }
          >
            <Copy />
          </Icon>
          <Icon title="Export" click={() => exportPreset(p)}>
            <Download />
          </Icon>
          <Icon
            title="Delete"
            click={() => {
              if (confirm('Delete ' + p.name + '?')) save(presets.filter((v) => p !== v))
            }}
          >
            <Trash2 />
          </Icon>
        </div>
      ))}
      <button onClick={() => file.current?.click()}>
        <Upload />
        Import preset
      </button>
      <input
        hidden
        type="file"
        ref={file}
        accept=".json"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            if (f.size > 16000) throw Error()
            save([...presets, importPreset(await f.text())])
          } catch {
            notice('Invalid CosmoBeats preset. Choose an exported JSON file.')
          }
        }}
      />
    </>
  )
}
export function About() {
  return (
    <>
      <b>CosmoBeats 2.0</b>
      <p>Don’t just listen to music. Explore it.</p>
      <p>
        By Arnav Tandon. Inspired by his Full-Power Frontend Workshop project at SRM, October 2026.
      </p>
      <p>
        Drag to rotate, scroll or pinch to zoom, and right-drag or use two fingers to pan. Select
        any planet to follow it.
      </p>
      <p>
        Space plays or pauses. ← / → seek five seconds. M mutes, L opens the library, A opens
        analysis, H hides controls, F toggles fullscreen and 0 returns home. Escape restores
        controls or closes a panel.
      </p>
      <p>
        Sizes, distances and orbital speeds are artistically adjusted. Imported audio stays in this browser. Mood
        is a local heuristic estimate.
      </p>
      <small>
        Original procedural art and synthesis. Coastlines made with Natural Earth. Built with React,
        Three.js, Lucide, Manrope and Space Grotesk.
      </small>
    </>
  )
}
