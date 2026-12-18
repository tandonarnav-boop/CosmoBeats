import { loadConfig, loadPresets } from './state/presets'
import { Preferences, About } from './ui/Settings'
import { story } from './ui/classic'
import { signal, type Mode } from './state/config'
import { EyeOff, Eye, Pause, Play } from 'lucide-react'
import { moods } from './audio/mood'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Sparkles,
  Orbit,
  Clapperboard,
  Smile,
  Settings,
  Maximize,
  Plus,
  ChartNoAxesColumn,
  X,
  AudioLines,
  SlidersHorizontal,
  House,
} from 'lucide-react'
import '@fontsource-variable/manrope/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import './style.css'
import { universe } from './scene/universe'
import { bodies } from './scene/bodies'

import { player, audio } from './audio/player'
import { Library } from './ui/Library'
import { Player, Icon } from './ui/Player'
import { Analysis } from './ui/Analysis'

function App() {
  const host = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null)
  const [selected, select] = useState(-1),
    [panel, setPanel] = useState(''),
    [message, notice] = useState('')
  const [config, setConfig] = useState(loadConfig),
    [, refresh] = useState(0)
  const [presets, save] = useState(loadPresets),
    [mode, setMode] = useState<Mode>('Explore')
  const [paused, pause] = useState(false),
    [hidden, hide] = useState(false),
    [fallback, setFallback] = useState(false)
  const engine = useRef<ReturnType<typeof universe>>(null),
    current = useRef(config)
  current.current = config
  const open = (title: string) => setPanel((p) => (p === title ? '' : title))
  const add = () => input.current?.click()
  function manual() {
    if (engine.current?.journey.active) {
      engine.current.journey.active = false
      setMode('Explore')
      pause(false)
    }
  }
  function visit(i: number) {
    manual()
    select(i)
    setPanel(i < 0 ? '' : 'Planet')
    engine.current?.select(i)
  }
  function changeMode(next: Mode) {
    const scene = engine.current
    if (!scene && next === 'Journey') {
      notice('Journey needs WebGL 2.')
      return
    }
    if (next === 'Journey' && (config.reduced || !config.camera || !config.motion)) {
      notice('Enable motion and camera movement to start a journey.')
      return
    }
    visit(-1)
    scene?.classic(next === 'Classic')
    if (next === 'Journey') scene?.journey.begin()
    setMode(next)
  }
  useEffect(() => {
    if (mode === 'Journey' && (config.reduced || !config.motion || !config.camera))
      changeMode('Explore')
    try {
      localStorage.setItem('cb.settings', JSON.stringify(config))
    } catch {
      notice('Preferences are only available for this session.')
    }
  }, [config])
  useEffect(() => {
    try {
      localStorage.setItem('cb.presets', JSON.stringify(presets))
    } catch {
      notice('Cannot save presets in this browser. Use Export.')
    }
  }, [presets])
  useEffect(() => engine.current?.hide(hidden), [hidden])
  useEffect(() => {
    player.repaint = () => refresh((n) => n + 1)
    player.update = () => {
      player.persist()
      player.repaint()
    }
    player.notice = notice
    const stop = player.start()
    try {
      engine.current = universe(host.current!, () => current.current, visit, manual)
    } catch {
      engine.current = null
    }
    setFallback(!engine.current)
    const demo = new Worker(new URL('./audio/demo.worker.ts', import.meta.url), { type: 'module' })
    const demos: import('./audio/player').Track[] = []
    demo.onmessage = ({ data }) => {
      demos.push(data)
      if (demos.length === 2) void player.init(demos)
    }
    demo.onerror = () => {
      notice('Demo unavailable.')
      void player.init(demos)
    }
    function drop(e: DragEvent) {
      e.preventDefault()
      if (e.dataTransfer) player.add(e.dataTransfer.files)
    }
    function drag(e: DragEvent) {
      e.preventDefault()
    }
    window.addEventListener('dragover', drag)
    window.addEventListener('drop', drop)
    return () => {
      demo.terminate()
      engine.current?.dispose()
      stop()
      window.removeEventListener('dragover', drag)
      window.removeEventListener('drop', drop)
    }
  }, [])
  useEffect(() => {
    if (!message) return
    const timeout = setTimeout(() => notice(''), 4600)
    return () => clearTimeout(timeout)
  }, [message])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && panel && panel !== 'Planet' && !hidden) {
        setPanel('')
        return
      }
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        /INPUT|SELECT|TEXTAREA/.test((e.target as Element).tagName)
      )
        return
      if (e.code === 'Space' && (e.target as Element).tagName === 'BUTTON') return
      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault()
          void player.toggle()
          break
        case 'arrowleft':
          player.seek(audio.currentTime - 5)
          break
        case 'arrowright':
          player.seek(audio.currentTime + 5)
          break
        case 'm':
          player.mute()
          break
        case 'l':
          open('Music library')
          break
        case 'a':
          open('Audio analysis')
          break
        case 'h':
          hide((v) => !v)
          break
        case 'f':
          fullscreen()
          break
        case 'escape':
          if (hidden) hide(false)
          else if (panel && panel !== 'Planet') setPanel('')
          else visit(-1)
          break
        case '0':
          visit(-1)
          break
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel, hidden])
  function fullscreen() {
    if (!document.fullscreenEnabled) {
      notice('Fullscreen is unsupported.')
      return
    }
    void (
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
    ).catch(() => notice('Fullscreen is unavailable in this browser.'))
  }
  return (
    <>
      <div id="universe" ref={host} />
      <input
        hidden
        type="file"
        ref={input}
        accept="audio/*"
        multiple
        onChange={(e) => {
          if (e.target.files) player.add(e.target.files)
          e.target.value = ''
        }}
      />
      {fallback && (
        <div className="fallback glass">
          <h2>Audio view</h2>
          <p>
            WebGL 2 is unavailable. Enable hardware acceleration for 3D. Music and analysis still
            work here.
          </p>
          <Analysis />
        </div>
      )}
      {hidden ? (
        <div className="reveal">
          <Icon title="Show interface" click={() => hide(false)}>
            <Eye />
          </Icon>
        </div>
      ) : (
        <>
          <header>
            <div className="brand">
              <img src="./mark.svg" alt="" />
              CosmoBeats<small>2.0</small>
            </div>
            {!fallback && (
              <nav className="glass">
                <button
                  className={mode === 'Explore' ? 'active' : ''}
                  onClick={() => changeMode('Explore')}
                >
                  <Orbit />
                  Explore
                </button>
                <button
                  className={mode === 'Journey' ? 'active' : ''}
                  onClick={() => changeMode('Journey')}
                >
                  <Clapperboard />
                  Journey
                </button>
                <button
                  className={mode === 'Classic' ? 'active' : ''}
                  onClick={() => changeMode('Classic')}
                >
                  <Smile />
                  Classic
                </button>
              </nav>
            )}
            <div className="actions">
              <button className="glass" onClick={add} aria-label="Add music">
                <Plus />
                <span>Add music</span>
              </button>
              <Icon
                title={fallback ? 'About' : 'Settings'}
                click={() => open(fallback ? 'About' : 'Settings')}
              >
                <Settings />
              </Icon>
              <Icon title="Fullscreen" click={fullscreen}>
                <Maximize />
              </Icon>
            </div>
          </header>
          {!fallback && (
            <div className="dock glass">
              <Icon
                title="Audio reactive"
                active={config.reactive}
                click={() => setConfig({ ...config, reactive: !config.reactive })}
              >
                <AudioLines />
              </Icon>
              <Icon
                title="Audio analysis"
                active={panel === 'Audio analysis'}
                click={() => open('Audio analysis')}
              >
                <ChartNoAxesColumn />
              </Icon>
              <Icon
                title="Mood theme"
                active={panel === 'Mood theme'}
                click={() => open('Mood theme')}
              >
                <Sparkles />
              </Icon>
              <Icon
                title="Universe Creator"
                active={panel === 'Universe Creator'}
                click={() => open('Universe Creator')}
              >
                <SlidersHorizontal />
              </Icon>
              <Icon title="System view" click={() => visit(-1)}>
                <House />
              </Icon>
            </div>
          )}
          {mode === 'Journey' && (
            <div className="journey glass">
              <button
                onClick={() => {
                  engine.current!.journey.paused = !paused
                  pause(!paused)
                }}
              >
                {paused ? <Play /> : <Pause />}
                {paused ? 'Resume' : 'Pause'} journey
              </button>
              <Icon title="Hide interface" click={() => hide(true)}>
                <EyeOff />
              </Icon>
            </div>
          )}
          {selected >= 0 && panel !== 'Planet' && (
            <button className="journey glass" onClick={() => visit(-1)}>
              Return to system
            </button>
          )}
          <Player library={() => open('Music library')} />
          {panel && (
            <aside
              className={
                'glass sheet ' +
                (panel === 'Planet' ? 'info' : panel === 'Music library' ? 'library' : '')
              }
              aria-label={panel}
            >
              <div className="row heading">
                <h2>{panel === 'Planet' ? bodies[selected][0] : panel}</h2>
                <Icon title="Close panel" click={() => setPanel('')}>
                  <X />
                </Icon>
              </div>
              {panel === 'Planet' && (
                <>
                  <p>
                    {mode === 'Classic'
                      ? story(selected, config.mood === 'Auto' ? signal.mood : config.mood)
                      : bodies[selected][5]}
                  </p>
                  <button className="primary" onClick={() => visit(-1)}>
                    Return to system
                  </button>
                </>
              )}
              {panel === 'About' && <About />}
              {(panel === 'Settings' || panel === 'Universe Creator') && (
                <Preferences
                  key={panel}
                  config={config}
                  set={setConfig}
                  open={open}
                  save={save}
                  presets={presets}
                  notice={notice}
                  creator={panel === 'Universe Creator'}
                />
              )}
              {panel === 'Music library' && <Library add={add} />}
              {panel === 'Audio analysis' && <Analysis />}
              {panel === 'Mood theme' && (
                <>
                  <p>
                    Auto follows the local mood estimate when audio reactions are on. Choose a theme
                    to override it.
                  </p>
                  {['Auto', ...moods].map((m) => (
                    <button
                      key={m}
                      className={config.mood === m ? 'active' : ''}
                      onClick={() => setConfig({ ...config, mood: m })}
                    >
                      {m}
                    </button>
                  ))}
                </>
              )}
            </aside>
          )}
        </>
      )}
      {message && (
        <div role="status" className="toast glass">
          {message}
        </div>
      )}
    </>
  )
}
createRoot(document.querySelector('#root')!).render(<App />)
