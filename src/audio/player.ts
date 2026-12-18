import { analyse, resetAnalysis } from './analysis'

export interface Track {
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
let token = 0
export const player = {
  tracks: [] as Track[],
  current: null as Track | null,
  playing: false,
  volume: 0.7,
  muted: false,
  repeat: 0,
  shuffle: false,
  message: '',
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
    if (src) URL.revokeObjectURL(src)
    resetAnalysis()
    player.current = track
    audio.src = src = URL.createObjectURL(track.file)
    player.update()
    if (play) void player.toggle()
  },
  add(files: FileList | File[]) {
    const fresh: Track[] = []
    for (const file of files) {
      if (
        !file.size ||
        (!file.type.startsWith('audio/') &&
          !/\.(wav|ogg|opus|flac|aac|mp3|m4a|webm)$/i.test(file.name))
      ) {
        player.notice('Skipped unsupported or empty file. Choose an audio file.')
        continue
      }
      fresh.push({
        title: file.name.replace(/\.[^.]+$/, ''),
        file,
        id: crypto.randomUUID(),
        source: 'Local file',
      })
    }
    player.tracks.push(...fresh)
    if (fresh.length) player.load(fresh[0])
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
    if (auto && !player.repeat && !player.shuffle && i === n - 1) return
    const delta = player.shuffle && n > 1 ? 1 + Math.floor(Math.random() * (n - 1)) : direction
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
        token++
        resetAnalysis()
      }
    }
    player.update()
  },
  start() {
    function tick(ms: number) {
      const dt = Math.min(0.1, (ms - last) / 1000)
      last = ms
      analyse(player.playing ? analyser : null, ms / 1000, dt)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      audio.pause()
      if (src) URL.revokeObjectURL(src)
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
  if (track && !track.peaks && track.file.size < 20e6 && player.duration < 900)
    void peaks(track, token)
}
audio.onplaying = () => {
  player.playing = true
  player.update()
}
audio.onpause = () => {
  player.playing = false
  player.update()
}
audio.onended = () => player.step(1, true)
audio.ontimeupdate = audio.ondurationchange = () => player.update()
audio.onerror = () => {
  player.playing = false
  player.notice('This track cannot be decoded. Try MP3, WAV or another browser-supported format.')
  player.update()
}
