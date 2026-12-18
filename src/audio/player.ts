import {
  restore,
  write,
  identify,
  inspect,
  failure,
  shuffled,
  type Playlist,
  type Snapshot,
  type Details,
} from './library'
import { signal } from '../state/config'
import { analyse, resetAnalysis } from './analysis'

export interface Track extends Details {
  duration: number
  added?: number
  cover?: string
  id: string
  title: string
  source: string
  file: Blob
  peaks?: number[]
  demo?: boolean
}
export const audio = new Audio()
let context: AudioContext | undefined,
  analyser: AnalyserNode,
  gain: GainNode,
  src = '',
  frame = 0,
  last = 0
let token = 0,
  counted = -1,
  ready = false,
  resume = 0,
  previous = '',
  lastPosition = 0,
  energy = 0,
  samples = 0
let resolveReady: () => void
const initialized = new Promise<void>((r) => (resolveReady = r))
function savePosition() {
  if (!ready || !player.current || !audio.readyState) return
  try {
    localStorage.setItem(
      'cb.cursor',
      JSON.stringify([player.current.id, audio.ended ? 0 : audio.currentTime]),
    )
  } catch {}
}
function fail(e: unknown) {
  player.notice(failure(e))
}
function updateSession() {
  const t = player.current
  if (!('mediaSession' in navigator)) return
  try {
    navigator.mediaSession.metadata = t
      ? new MediaMetadata({
          title: t.title,
          artist: t.artist || t.source,
          album: t.album,
          artwork: [{ src: t.cover || new URL('./drift.jpg', location.href).href }],
        })
      : null
  } catch {}
}

export const player = {
  tracks: [] as Track[],
  current: null as Track | null,
  playing: false,
  volume: 0.7,
  muted: false,
  repeat: 0,
  shuffle: false,
  original: [] as string[],
  message: '',
  repaint: () => {},
  update: () => {},
  notice: (_text: string) => {},
  get duration() {
    return Number.isFinite(audio.duration) ? audio.duration : 0
  },
  setVolume(value: number) {
    player.volume = value
    player.muted = value === 0
    applyVolume()
  },
  mute() {
    player.muted = !player.muted
    if (!player.muted && !player.volume) player.volume = 0.7
    applyVolume()
  },
  seek(time: number) {
    if (!player.duration) return
    audio.currentTime = Math.min(player.duration, Math.max(0, time))
    resetAnalysis()
    player.update()
  },
  async toggle() {
    if (!audio.paused) {
      audio.pause()
      return
    }
    if (!player.current) {
      player.notice('Add a playable audio track first.')
      return
    }
    try {
      if (!context) {
        context = new AudioContext()
        analyser = context.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.28
        gain = context.createGain()
        context
          .createMediaElementSource(audio)
          .connect(analyser)
          .connect(gain)
          .connect(context.destination)
        applyVolume()
      }
      if (context.state === 'suspended') await context.resume()
      await audio.play()
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        player.notice('Playback failed. Try a different audio file.')
    }
  },
  load(track: Track, play = true) {
    audio.pause()
    token++
    samples = energy = 0
    if (ready) resume = 0
    if (src) URL.revokeObjectURL(src)
    resetAnalysis()
    player.current = track
    updateSession()
    audio.src = src = URL.createObjectURL(track.file)
    player.update()
    if (play) void player.toggle()
  },
  songs: [] as Track[],
  lists: [] as Playlist[],
  list: '',
  busy: '',
  available: false,
  lookup(ids: string[]) {
    const byId = new Map(player.songs.map((t) => [t.id, t]))
    return ids.map((id) => byId.get(id)).filter((t): t is Track => !!t)
  },
  async init(demos: Track[]) {
    for (const t of demos) t.duration = t.id === 'demo0' ? 60 : 48
    let state: Snapshot | undefined
    try {
      const data = await restore()
      state = data.state
      player.available = true
      player.songs = [...demos, ...data.songs]
      for (const t of player.songs) Object.assign(t, data.details[t.id])
    } catch (e) {
      fail(e)
      player.songs = demos
    }
    if (state) {
      const { volume, muted, repeat, shuffle, list, lists } = state
      Object.assign(player, { volume, muted, repeat, shuffle, list, lists })
      for (const pl of lists) pl.ids = player.lookup(pl.ids).map((t) => t.id)
    }
    player.original = state?.original || []
    player.tracks = state ? player.lookup(state.queue) : demos.slice()
    const current = player.tracks.find((t) => t.id === state?.current) || player.tracks[0]
    if (current) {
      try {
        const [id, time] = JSON.parse(localStorage.getItem('cb.cursor') || '[]')
        if (id === current.id && Number.isFinite(time)) resume = time
      } catch {}
      player.load(current, false)
    }
    ready = true
    resolveReady()
    player.update()
  },
  persist() {
    if (!ready || !player.available) return
    const { tracks, current, list, lists, volume, muted, repeat, shuffle } = player
    const data: Snapshot = {
      original: player.original,
      queue: tracks.map((t) => t.id),
      current: current?.id,
      list,
      lists,
      volume,
      muted,
      repeat,
      shuffle,
    }
    const json = JSON.stringify(data)
    if (json === previous) return
    previous = json
    write('settings', 'player', data).catch((e) => {
      previous = ''
      fail(e)
    })
  },
  edit(t: Track, patch: Details) {
    Object.assign(t, patch)
    const { title, artist, album, liked, plays, last, mood, energy } = t
    if (player.available)
      write('details', t.id, { title, artist, album, liked, plays, last, mood, energy }).catch(fail)
    if (t === player.current) updateSession()
    player.update()
  },
  async add(files: FileList | File[]) {
    const batch = Array.from(files)
    await initialized
    if (player.busy) {
      player.notice('Wait for the current import to finish.')
      return
    }
    if (!player.available) {
      player.notice('Enable browser storage to import music.')
      return
    }
    let added = 0,
      duplicates = 0,
      bad = 0,
      problem = ''
    for (const file of batch) {
      player.busy = 'Importing ' + (added + duplicates + bad + 1) + ' / ' + batch.length
      player.update()
      if (
        !file.size ||
        (!file.type.startsWith('audio/') &&
          !/\.(wav|ogg|opus|flac|aac|mp3|m4a|webm)$/i.test(file.name))
      ) {
        bad++
        continue
      }
      let t: Track
      try {
        const id = await identify(file)
        if (player.songs.some((t) => t.id === id)) {
          duplicates++
          continue
        }
        t = await inspect(file, id)
      } catch {
        bad++
        continue
      }
      try {
        await write('songs', t.id, t)
      } catch (e) {
        problem = failure(e)
        break
      }
      player.songs.push(t)
      player.tracks.push(t)
      if (!added && !player.playing) {
        player.list = ''
        player.load(t)
      }
      added++
    }
    player.busy = ''
    player.update()
    player.notice(
      [
        problem,
        added ? added + ' saved locally' : '',
        duplicates ? duplicates + ' duplicate(s) skipped' : '',
        bad ? 'Skipped unsupported or invalid files (' + bad + '). Audio cannot be decoded.' : '',
      ]
        .filter(Boolean)
        .join(' · '),
    )
  },
  async erase(t: Track) {
    if (
      t.demo ||
      !confirm(
        'Permanently delete “' +
          t.title +
          '” from browser storage, history, queue and every playlist? Your original file stays on disk.',
      )
    )
      return
    try {
      await write('songs', t.id)
    } catch (e) {
      fail(e)
      return
    }
    player.original = player.original.filter((id) => id !== t.id)
    player.songs = player.songs.filter((v) => v !== t)
    for (const pl of player.lists) pl.ids = pl.ids.filter((id) => id !== t.id)
    if (player.tracks.includes(t)) player.remove(t)
    player.update()
  },
  enqueue(t: Track, next = false) {
    if (t === player.current) return
    if (!player.current) {
      player.tracks = [t]
      player.load(t, false)
      return
    }
    const q = player.tracks.filter((v) => v !== t)
    q.splice(next ? q.indexOf(player.current) + 1 : q.length, 0, t)
    player.tracks = q
    player.update()
    player.notice(next ? 'Playing next' : 'Added to queue')
  },
  playList(tracks: Track[], id = '', shuffle = false) {
    if (!tracks.length) return
    player.list = id
    player.shuffle = shuffle
    player.original = shuffle ? tracks.map((t) => t.id) : []
    player.tracks = shuffle ? shuffled(tracks) : tracks.slice()
    player.load(player.tracks[0])
  },
  toggleShuffle() {
    if (!player.current) return
    const queued = player.tracks
    if (!player.shuffle) {
      player.original = queued.map((t) => t.id)
      player.tracks = [player.current, ...shuffled(queued.filter((t) => t !== player.current))]
    } else {
      const present = new Set(queued)
      const restored = player.lookup(player.original).filter((t) => present.has(t))
      const ordered = new Set(restored)
      player.tracks = [...restored, ...queued.filter((t) => !ordered.has(t))]
      player.original = []
    }
    player.shuffle = !player.shuffle
    player.update()
  },
  step(direction: number, auto = false) {
    const list = player.tracks,
      n = list.length
    if (!n) return
    const i = list.indexOf(player.current!)
    if (auto && player.repeat === 2) {
      player.seek(0)
      void player.toggle()
      return
    }
    if (auto && !player.repeat && i === n - 1) return
    const delta = direction
    player.load(list[(i + delta + n) % n])
  },
  move(i: number, d: number) {
    const items = player.tracks
    if (i + d >= 0 && i + d < items.length) [items[i], items[i + d]] = [items[i + d], items[i]]
    player.update()
  },
  remove(track: Track) {
    const i = player.tracks.indexOf(track)
    player.tracks.splice(i, 1)
    if (track === player.current) {
      const next = player.tracks[i] ?? player.tracks[0]
      if (next) player.load(next, player.playing)
      else {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
        URL.revokeObjectURL(src)
        player.current = null
        updateSession()
        token++
        resetAnalysis()
      }
    }
    player.update()
  },
  start() {
    window.addEventListener('pagehide', savePosition)
    if ('mediaSession' in navigator) {
      const actions: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
        play: () => {
          if (audio.paused) void player.toggle()
        },
        pause: () => audio.pause(),
        nexttrack: () => player.step(1),
        previoustrack: () => player.step(-1),
        seekto: (d) => player.seek(d.seekTime ?? 0),
        seekforward: (d) => player.seek(audio.currentTime + (d.seekOffset ?? 10)),
        seekbackward: (d) => player.seek(audio.currentTime - (d.seekOffset ?? 10)),
      }
      for (const [name, handler] of Object.entries(actions))
        try {
          navigator.mediaSession.setActionHandler(name as MediaSessionAction, handler)
        } catch {}
    }
    function tick(ms: number) {
      const dt = Math.min(0.1, (ms - last) / 1000)
      last = ms
      analyse(player.playing ? analyser : null, ms / 1000, dt)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('pagehide', savePosition)
      cancelAnimationFrame(frame)
      audio.pause()
      if (src) URL.revokeObjectURL(src)
      if ('mediaSession' in navigator) {
        for (const a of [
          'play',
          'pause',
          'nexttrack',
          'previoustrack',
          'seekto',
          'seekforward',
          'seekbackward',
        ] as MediaSessionAction[])
          try {
            navigator.mediaSession.setActionHandler(a, null)
          } catch {}
        navigator.mediaSession.metadata = null
      }
      void context?.close()
    }
  },
}
function applyVolume() {
  if (context)
    gain.gain.setTargetAtTime(player.muted ? 0 : player.volume, context.currentTime, 0.015)
  player.update()
}
async function peaks(track: Track, key: number) {
  // A bounded, optional low-rate decode gives a seek overview. Playback uses the native stream.
  try {
    const data = await track.file.arrayBuffer()
    if (key !== token) return
    const decoded = await new OfflineAudioContext(1, 1, 11025).decodeAudioData(data)
    if (key !== token) return
    const samples = decoded.getChannelData(0)
    const output = Array.from({ length: 144 }, (_, i) => {
      let peak = 0
      for (
        let j = Math.floor((i * samples.length) / 144);
        j < ((i + 1) * samples.length) / 144;
        j += 3
      )
        peak = Math.max(peak, Math.abs(samples[j]))
      return peak
    })
    const max = Math.max(0.001, ...output)
    track.peaks = output.map((x) => x / max)
    player.update()
  } catch {
    /* Native seeking is still available when offline decoding fails. */
  }
}
audio.onloadedmetadata = () => {
  const track = player.current
  if (resume) {
    audio.currentTime = Math.min(resume, player.duration)
    resume = 0
  }
  if (track && !track.peaks && track.file.size < 20e6 && player.duration < 900)
    void peaks(track, token)
}
audio.onplaying = () => {
  player.playing = true
  const t = player.current
  if (t && counted !== token) {
    counted = token
    player.edit(t, { plays: (t.plays || 0) + 1, last: Date.now() })
  }
  player.update()
}
audio.onpause = () => {
  player.playing = false
  player.update()
}
audio.onended = () => player.step(1, true)
audio.ondurationchange = () => player.update()
audio.ontimeupdate = () => {
  const t = player.current
  if (t && player.playing && !audio.paused) {
    energy += signal.energy
    samples++
    if (samples % 24 === 0)
      player.edit(t, { energy: energy / samples, mood: signal.mood || t.mood })
  }
  if (performance.now() - lastPosition > 900) {
    savePosition()
    lastPosition = performance.now()
  }
  player.repaint()
}
audio.addEventListener('pause', savePosition)
audio.addEventListener('seeked', savePosition)
audio.onerror = () => {
  player.playing = false
  player.notice('This track cannot be decoded. Try MP3, WAV or another browser-supported format.')
  player.update()
}
