import { useEffect, useRef, useState } from 'react'
import {
  Heart,
  MoreHorizontal,
  ChevronUp,
  ChevronDown,
  X,
  FolderPlus,
  Upload,
  ListPlus,
  HardDrive,
} from 'lucide-react'
import { player as p, type Track } from '../audio/player'
import type { Playlist } from '../audio/library'
import { Icon } from './Player'
import './library.css'

const lengthOf = (tracks: Track[]) => tracks.reduce((a, t) => a + t.duration, 0)
const time = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
const bytes = (n: number) => (n > 1e9 ? (n / 1e9).toFixed(2) + ' GB' : (n / 1e6).toFixed(2) + ' MB')
const views = [
  'All Songs',
  'Liked Songs',
  'Recently Played',
  'Most Played',
  'Recently Added',
  'Estimated mood',
  'Energy',
]
const sorts = ['Title', 'Artist', 'Album', 'Duration', 'Newest']
const energy = (t: Track) =>
  t.energy === undefined
    ? 'Unmeasured'
    : t.energy > 0.55
      ? 'High'
      : t.energy > 0.25
        ? 'Medium'
        : 'Low'
function Storage() {
  const [estimate, set] = useState<StorageEstimate>({}),
    [persisted, status] = useState<boolean>()
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then(set)
      .catch(() => {})
    navigator.storage
      ?.persisted?.()
      .then(status)
      .catch(() => {})
  }, [p.songs.length])
  return (
    <div>
      <b>{bytes(p.songs.reduce((n, t) => n + (t.demo ? 0 : t.file.size), 0))} saved audio</b>
      <p>
        {estimate.quota && estimate.usage !== undefined
          ? bytes(estimate.usage) +
            ' used by this site · about ' +
            bytes(Math.max(0, estimate.quota - estimate.usage)) +
            ' remaining'
          : 'Browser estimate unavailable'}
      </p>
      <p>
        Imports stay in this browser profile and site. Other browsers, domains, ports and Safari
        Dock apps may have separate libraries. Clearing site data or eviction can erase music and
        history. Keep original files.
      </p>
      {persisted ? (
        <small>Persistent storage granted</small>
      ) : (
        navigator.storage?.persist && (
          <button
            className="primary"
            onClick={async () => {
              try {
                const ok = await navigator.storage.persist()
                status(ok)
                if (!ok) p.notice('Browser declined persistent storage. Keep backups.')
              } catch {
                p.notice('Persistence request unavailable.')
              }
            }}
          >
            Request persistent storage
          </button>
        )
      )}
    </div>
  )
}
function exportList(list: Playlist) {
  const link = document.createElement('a')
  const tracks = p
    .lookup(list.ids)
    .map(({ id, title, artist, album }) => ({ id, title, artist, album }))
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, name: list.name, tracks }, null, 2)], {
      type: 'application/json',
    }),
  )
  link.download = 'CosmoBeats-playlist.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
function Actions({
  t,
  close,
  create,
}: {
  t: Track
  close: () => void
  create: (t?: Track) => void
}) {
  const [editing, edit] = useState(false)
  if (editing)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const field = (name: string) => String(data.get(name) || '').trim()
          p.edit(t, {
            title: field('title') || t.title,
            artist: field('artist'),
            album: field('album'),
          })
          close()
        }}
      >
        {(['title', 'artist', 'album'] as const).map((k) => (
          <label key={k}>
            {k}
            <input name={k} defaultValue={t[k]} maxLength={300} />
          </label>
        ))}
        <button className="primary">Save details</button>
      </form>
    )
  return (
    <div className="cbmenu">
      {p.current !== t && (
        <>
          <button
            onClick={() => {
              p.enqueue(t, true)
              close()
            }}
          >
            Play Next
          </button>
          <button
            onClick={() => {
              p.enqueue(t)
              close()
            }}
          >
            Add to Queue
          </button>
        </>
      )}
      <button onClick={() => edit(true)}>Edit details</button>
      <select
        aria-label="Add to playlist"
        value=""
        onChange={(e) => {
          const list = p.lists.find((l) => l.id === e.target.value)
          if (list) {
            list.ids.push(t.id)
            p.update()
            p.notice('Added to ' + list.name)
          } else create(t)
          close()
        }}
      >
        <option value="" disabled>
          Add to playlist
        </option>
        <option value="new">New playlist…</option>
        {p.lists.map((l) => (
          <option key={l.id} disabled={l.ids.includes(t.id)} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
      {!t.demo && (
        <button className="danger" onClick={() => void p.erase(t)}>
          Delete song
        </button>
      )}
    </div>
  )
}
export function Library({ add }: { add: () => void }) {
  const [view, setView] = useState('Queue'),
    [query, search] = useState(''),
    [sort, order] = useState('Title'),
    [action, more] = useState(''),
    [filter, group] = useState('')
  const [limit, setLimit] = useState(60)
  useEffect(() => setLimit(60), [view, query, sort, filter])
  const folder = useRef<HTMLInputElement>(null),
    json = useRef<HTMLInputElement>(null)
  function go(v: string) {
    setView(v)
    search('')
    more('')
    group('')
  }
  const list = p.lists.find((l) => l.id === view),
    q = query.trim().toLowerCase()
  function create(track?: Track) {
    const name = prompt('Playlist name')?.trim().slice(0, 100)
    if (!name) return
    const id = crypto.randomUUID()
    p.lists.push({ id, name, ids: track ? [track.id] : [] })
    p.update()
    go(id)
  }
  async function importList(file: File) {
    try {
      if (file.size > 5000000) throw Error()
      const data = JSON.parse(await file.text())
      if (
        data.version !== 1 ||
        typeof data.name !== 'string' ||
        !data.name.trim() ||
        !Array.isArray(data.tracks) ||
        !data.tracks.every((t: { id: string }) => typeof t?.id === 'string')
      )
        throw Error()
      const ids = Array.from(
        new Set(p.lookup(data.tracks.map((t: Track) => t.id)).map((t) => t.id)),
      )
      const id = crypto.randomUUID()
      p.lists.push({ id, name: data.name.trim().slice(0, 100), ids })
      p.update()
      go(id)
      p.notice(
        ids.length +
          ' matched · ' +
          (data.tracks.length - ids.length) +
          ' missing or repeated. Import original files first.',
      )
    } catch {
      p.notice('Invalid playlist JSON.')
    }
  }
  const queue = view === 'Queue',
    now = view === 'Now Playing',
    all = view === 'All Songs',
    cards = view === 'My Playlists'
  const currentList = p.lists.find((l) => l.id === p.list)
  const full = list
    ? p.lookup(list.ids)
    : queue
      ? p.tracks
      : now
        ? p.current
          ? [p.current]
          : []
        : p.songs
  let rows = full.filter((t) => [t.title, t.artist, t.album].join(' ').toLowerCase().includes(q))
  const grouped = view === 'Energy' || view === 'Estimated mood'
  const category = (t: Track) => (view === 'Energy' ? energy(t) : t.mood || 'Unmeasured')
  const groups = Array.from(new Set(rows.map(category)))
  if (grouped && filter) rows = rows.filter((t) => category(t) === filter)
  if (view === 'Liked Songs') rows = rows.filter((t) => t.liked)
  if (view === 'Recently Played' || view === 'Most Played') {
    const key = view === 'Most Played' ? 'plays' : 'last'
    rows = rows.filter((t) => t[key]).sort((a, b) => b[key]! - a[key]!)
  } else if (view === 'Recently Added')
    rows = rows.filter((t) => t.added).sort((a, b) => b.added! - a.added!)
  else if (!list && !queue && !now)
    rows.sort((a, b) =>
      sort === 'Duration'
        ? a.duration - b.duration
        : sort === 'Newest'
          ? (b.added || 0) - (a.added || 0)
          : String(a[sort.toLowerCase() as keyof Track] || '').localeCompare(
              String(b[sort.toLowerCase() as keyof Track] || ''),
            ),
    )
  function move(i: number, d: number) {
    if (!list) return p.move(i, d)
    const a = list.ids
    ;[a[i], a[i + d]] = [a[i + d], a[i]]
    p.update()
  }
  return (
    <>
      <div className="cbtools">
        <button className="primary" onClick={add}>
          <Upload />
          Upload Music
        </button>
        {'webkitdirectory' in document.createElement('input') && (
          <Icon title="Import folder" click={() => folder.current?.click()}>
            <FolderPlus />
          </Icon>
        )}
        <Icon title="Create Playlist" click={() => create()}>
          <ListPlus />
        </Icon>
        <Icon title="Storage" click={() => go('Storage')}>
          <HardDrive />
        </Icon>
      </div>
      <input
        hidden
        type="file"
        multiple
        ref={folder}
        {...{ webkitdirectory: '' }}
        onChange={(e) => {
          if (e.target.files) void p.add(e.target.files)
          e.target.value = ''
        }}
      />
      <input
        hidden
        type="file"
        ref={json}
        accept="application/json"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void importList(f)
          e.target.value = ''
        }}
      />
      <small>
        {p.busy ||
          (p.available
            ? 'Imports saved in this browser · Keep your original files'
            : 'Waiting for browser storage')}
      </small>
      <div className="cbtabs">
        {['Songs', 'My Playlists', 'Queue', 'Now Playing'].map((v) => (
          <button
            key={v}
            className={
              (v === 'Songs' ? views.includes(view) : v === view || (v === 'My Playlists' && list))
                ? 'active'
                : ''
            }
            onClick={() => go(v === 'Songs' ? 'All Songs' : v)}
          >
            {v}
          </button>
        ))}
      </div>
      {view === 'Storage' ? (
        <Storage />
      ) : (
        <>
          {!now && (
            <input
              type="search"
              aria-label="Search library"
              placeholder={cards ? 'Search playlists' : 'Search title, artist or album'}
              value={query}
              onChange={(e) => {
                search(e.target.value)
                group('')
              }}
            />
          )}
          {views.includes(view) && (
            <div className="cbtools">
              <select
                aria-label="Library section"
                value={view}
                onChange={(e) => go(e.target.value)}
              >
                {views.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              {(all || view === 'Liked Songs' || grouped) && (
                <select
                  aria-label="Sort songs"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  {sorts.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              )}
            </div>
          )}
          {grouped && (
            <>
              <select aria-label="Group" value={filter} onChange={(e) => group(e.target.value)}>
                <option value="">All groups</option>
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <p>
                Based on playback samples. Mood is a heuristic estimate. Energy is the average
                normalized level.
              </p>
            </>
          )}
          {cards ? (
            <>
              <div className="cbtools">
                <button onClick={() => create()}>Create Playlist</button>
                <button onClick={() => json.current?.click()}>Import JSON</button>
              </div>
              <small>
                Playlist files contain metadata only. Import matching music before restoring a list.
              </small>
              <div className="cbcards">
                {p.lists
                  .filter((l) => l.name.toLowerCase().includes(q))
                  .map((l) => (
                    <button key={l.id} onClick={() => go(l.id)}>
                      <img
                        src="./drift.jpg"
                        alt=""
                        style={{
                          filter: 'hue-rotate(' + (parseInt(l.id.slice(0, 4), 16) % 360) + 'deg)',
                        }}
                      />
                      <strong>{l.name}</strong>
                      <small>
                        {l.ids.length} tracks · {time(lengthOf(p.lookup(l.ids)))}
                      </small>
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <>
              {list && (
                <>
                  <h3>{list.name}</h3>
                  <div className="cbmenu">
                    <button
                      onClick={() => {
                        list.name =
                          prompt('Playlist name', list.name)?.trim().slice(0, 100) || list.name
                        p.update()
                      }}
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => {
                        p.lists.push({
                          id: crypto.randomUUID(),
                          name: list.name + ' copy',
                          ids: list.ids.slice(),
                        })
                        p.update()
                        go('My Playlists')
                      }}
                    >
                      Duplicate
                    </button>
                    <button onClick={() => exportList(list)}>Export JSON</button>
                    <button
                      className="danger"
                      onClick={() => {
                        if (
                          confirm(
                            'Delete playlist “' + list.name + '”? Songs will stay in your library.',
                          )
                        ) {
                          p.lists = p.lists.filter((l) => l !== list)
                          if (p.list === list.id) p.list = ''
                          p.update()
                          go('My Playlists')
                        }
                      }}
                    >
                      Delete playlist
                    </button>
                  </div>
                  <select
                    aria-label="Add song"
                    value=""
                    onChange={(e) => {
                      list.ids.push(e.target.value)
                      p.update()
                    }}
                  >
                    <option disabled value="">
                      + Add song
                    </option>
                    {p.songs
                      .filter((t) => !list.ids.includes(t.id))
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} · {t.artist || t.source}
                        </option>
                      ))}
                  </select>
                </>
              )}
              {(now || queue) && currentList && (
                <button onClick={() => go(currentList.id)}>From {currentList.name}</button>
              )}
              {!now && (
                <div className="cbtools">
                  <small>
                    {rows.length} tracks · {time(lengthOf(rows))}
                  </small>
                  {!queue && rows.length > 0 && (
                    <>
                      <button onClick={() => p.playList(rows, list?.id)}>Play all</button>
                      <button onClick={() => p.playList(rows, list?.id, true)}>Shuffle play</button>
                    </>
                  )}
                </div>
              )}
              {!rows.length && (
                <p>
                  {list && !q ? 'Add a song above to start this playlist.' : 'No tracks here yet.'}
                </p>
              )}
              {rows.slice(0, limit).map((t) => {
                const i = full.indexOf(t)
                return (
                  <div key={t.id} className="cbentry">
                    {now && <img className="cbhero" alt="" src={t.cover || './drift.jpg'} />}
                    <div className="item cbtrack">
                      <button
                        title={'Play ' + t.title}
                        className={p.current === t ? 'chosen' : ''}
                        onClick={() => {
                          if (t === p.current) void p.toggle()
                          else if (queue) p.load(t)
                          else {
                            p.playList([t, ...rows.filter((v) => v !== t)], list?.id)
                          }
                        }}
                      >
                        {!now && <img src={t.cover || './drift.jpg'} alt="" />}
                        <span>
                          {t.title}
                          <small>
                            {t.artist || t.source}
                            {t.album ? ' · ' + t.album : ''}
                          </small>
                        </span>
                      </button>
                      <small>{time(t.duration)}</small>
                      {(queue || list) && (
                        <>
                          <Icon title="Move up" disabled={!i} click={() => move(i, -1)}>
                            <ChevronUp />
                          </Icon>
                          <Icon
                            title="Move down"
                            disabled={i === full.length - 1}
                            click={() => move(i, 1)}
                          >
                            <ChevronDown />
                          </Icon>
                          <Icon
                            title="Remove track"
                            click={() => {
                              if (list) {
                                list.ids.splice(i, 1)
                                p.update()
                              } else p.remove(t)
                            }}
                          >
                            <X />
                          </Icon>
                        </>
                      )}
                      <Icon
                        title={t.liked ? 'Unlike' : 'Like'}
                        active={!!t.liked}
                        click={() => p.edit(t, { liked: !t.liked })}
                      >
                        <Heart fill={t.liked ? 'currentColor' : 'none'} />
                      </Icon>
                      <Icon title="Track actions" click={() => more(action === t.id ? '' : t.id)}>
                        <MoreHorizontal />
                      </Icon>
                    </div>
                    {(now || grouped || view === 'Most Played') && (
                      <small>
                        {t.plays || 0} plays · {t.mood || 'Unknown'} mood estimate · {energy(t)}{' '}
                        energy
                      </small>
                    )}
                    {action === t.id && <Actions t={t} close={() => more('')} create={create} />}
                  </div>
                )
              })}
              {rows.length > limit && (
                <button onClick={() => setLimit(limit + 60)}>Show more songs</button>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
