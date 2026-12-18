import {shuffled} from '../audio/library'
import {
  Shuffle,
  Repeat,
  Repeat1,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ListMusic,
  AudioLines,
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus,
} from 'lucide-react'
import { audio, player as p } from '../audio/player'
import type { ReactNode } from 'react'
export function Icon({
  title,
  click,
  active,
  children,
  disabled = false,
}: {
  title: string
  click: () => void
  active?: boolean
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={active}
      className={active ? 'active' : ''}
      title={title}
      aria-label={title}
      onClick={click}
    >
      {children}
    </button>
  )
}
const stamp = (t: number) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
export function Player({ library }: { library: () => void }) {
  const track = p.current,
    pct = p.duration ? (audio.currentTime / p.duration) * 100 : 0
  return (
    <footer className="glass">
      <button className="track" onClick={library} title="Music library">
        <img src={track?.cover||"./drift.jpg"} alt="" />
        <span>
          <strong>{track?.title ?? 'Add music'}</strong>
          <small>{track?.artist || track?.source || 'Local library'}</small>
        </span>
      </button>
      <div className="transport">
        <div className="controls">
          <Icon
            title="Shuffle"
            active={p.shuffle}
            click={() => {
              p.shuffle = !p.shuffle
              if(p.current){
              const rest=p.tracks.filter(t=>t!==p.current)
              p.tracks=p.shuffle?[p.current,...shuffled(rest)]:p.lookup(p.lists.find(l=>l.id===p.list)?.ids||p.songs.map(t=>t.id)).filter(t=>p.tracks.includes(t)).concat(p.tracks.filter(t=>p.list&&!p.lists.find(l=>l.id===p.list)?.ids.includes(t.id)))
              }
              p.update()
            }}
          >
            <Shuffle />
          </Icon>
          <Icon disabled={!track} title="Previous track" click={() => p.step(-1)}>
            <SkipBack fill="currentColor" />
          </Icon>
          <Icon disabled={!track} title={p.playing ? 'Pause' : 'Play'} click={p.toggle}>
            {p.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </Icon>
          <Icon disabled={!track} title="Next track" click={() => p.step(1)}>
            <SkipForward fill="currentColor" />
          </Icon>
          <Icon
            title={'Repeat: ' + ['off', 'all', 'one'][p.repeat]}
            active={!!p.repeat}
            click={() => {
              p.repeat = (p.repeat + 1) % 3
              p.update()
            }}
          >
            {p.repeat === 2 ? <Repeat1 /> : <Repeat />}
          </Icon>
        </div>
        <div className="seek">
          <time>{stamp(audio.currentTime)}</time>
          <div className="rail">
            {track?.peaks?.map((v, i) => (
              <i
                key={i}
                style={{
                  height: Math.max(2, v * 17),
                  background: i / 1.44 < pct ? '#cfafff' : '#aaa3c978',
                }}
              />
            ))}
            <input
              disabled={!p.duration}
              aria-label="Seek"
              type="range"
              min="0"
              step=".01"
              max={p.duration || 1}
              value={audio.currentTime}
              onChange={(e) => p.seek(+e.target.value)}
              style={{ opacity: track?.peaks?.length ? 0 : 1 }}
            />
          </div>
          <time>{stamp(p.duration)}</time>
        </div>
      </div>
      <div className="volume">
        <Icon title={p.muted ? 'Unmute' : 'Mute'} click={p.mute}>
          {p.muted ? <VolumeX /> : <Volume2 />}
        </Icon>
        <input
          aria-label="Volume"
          type="range"
          min="0"
          max="1"
          step=".01"
          value={p.muted ? 0 : p.volume}
          onChange={(e) => p.setVolume(+e.target.value)}
        />
        <Icon title="Music library" click={library}>
          <ListMusic />
        </Icon>
      </div>
    </footer>
  )
}
