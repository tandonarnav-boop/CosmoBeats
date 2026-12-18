import readerUrl from 'jsmediatags/dist/jsmediatags.min.js?url'
import type { Track } from './player'
export type Playlist = { id: string; name: string; ids: string[] }
export type Details = {
  title?: string
  artist?: string
  album?: string
  liked?: boolean
  plays?: number
  last?: number
  mood?: string
  energy?: number
}
export type Snapshot = {
  queue: string[]
  original?: string[]
  current?: string
  list: string
  lists: Playlist[]
  volume: number
  muted: boolean
  repeat: number
  shuffle: boolean
}
let db: IDBDatabase
export function restore() {
  return new Promise<{ songs: Track[]; state?: Snapshot; details: Record<string, Details> }>(
    (resolve, reject) => {
      const request = indexedDB.open('cosmobeats-music', 1)
      request.onupgradeneeded = () => {
        for (const name of ['songs', 'settings', 'details']) request.result.createObjectStore(name)
      }
      request.onerror = () => reject(request.error)
      request.onblocked = () => reject(Error('Blocked'))
      request.onsuccess = () => {
        db = request.result
        db.onversionchange = () => db.close()
        const tx = db.transaction(['songs', 'settings', 'details'])
        const files = tx.objectStore('songs').getAll(),
          settings = tx.objectStore('settings').get('player'),
          meta = tx.objectStore('details').getAll(),
          keys = tx.objectStore('details').getAllKeys()
        tx.oncomplete = () =>
          resolve({
            songs: files.result,
            state: settings.result,
            details: Object.fromEntries(keys.result.map((k, i) => [k, meta.result[i]])),
          })
        tx.onabort = () => reject(tx.error)
      }
    },
  )
}
export function write(store: string, id: string, value?: unknown) {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(value === undefined ? ['songs', 'details'] : [store], 'readwrite')
    if (value === undefined) {
      tx.objectStore('songs').delete(id)
      tx.objectStore('details').delete(id)
    } else if (store === 'songs') tx.objectStore(store).add(value, id)
    else tx.objectStore(store).put(value, id)
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
export const failure = (e: unknown) =>
  (e as Error)?.name === 'QuotaExceededError'
    ? 'Browser storage full. Free space and retry.'
    : 'Local storage unavailable. Changes may not persist.'
type Tags = {
  artist?: string
  album?: string
  title?: string
  picture?: { format: string; data: number[] }
}
type Reader = {
  read: (f: File, opts: { onSuccess: (x: { tags: Tags }) => void; onError: () => void }) => void
}
let loading: Promise<void> | undefined
async function readTags(f: File): Promise<Tags> {
  loading ??= new Promise<void>((ok, fail) => {
    const script = document.createElement('script')
    script.src = readerUrl
    script.onload = () => ok()
    script.onerror = fail
    document.head.append(script)
  })
  await loading
  return new Promise((resolve) => {
    const done = (tags: Tags = {}) => {
      clearTimeout(timeout)
      resolve(tags)
    }
    const timeout = setTimeout(done, 4000)
    ;(window as unknown as { jsmediatags: Reader }).jsmediatags.read(f, {
      onSuccess: (r) => done(r.tags),
      onError: () => done(),
    })
  })
}
async function artwork(pic: Tags['picture']) {
  if (!pic || !pic.data?.length || pic.data.length > 10000000) return
  const url = URL.createObjectURL(new Blob([new Uint8Array(pic.data)], { type: 'image/jpeg' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const s = Math.min(image.width, image.height)
    canvas
      .getContext('2d')!
      .drawImage(image, (image.width - s) / 2, (image.height - s) / 2, s, s, 0, 0, 256, 256)
    return canvas.toDataURL('image/jpeg', 0.86)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export async function identify(file: File) {
  const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('')
}
export async function inspect(file: File, id: string): Promise<Track> {
  const probe = new Audio(),
    url = URL.createObjectURL(file)
  try {
    const duration = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('timeout')), 12000)
      probe.onloadedmetadata = () => {
        clearTimeout(timer)
        resolve(probe.duration)
      }
      probe.onerror = () => {
        clearTimeout(timer)
        reject(Error('decode'))
      }
      probe.preload = 'metadata'
      probe.src = url
    })
    if (!Number.isFinite(duration) || duration <= 0) throw Error('duration')
    const tags: Tags = await readTags(file).catch(() => ({}))
    const text = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 300) : '')
    return {
      id,
      file,
      title: text(tags.title) || file.name.replace(/\.[^.]+$/, '') || file.name,
      artist: text(tags.artist),
      album: text(tags.album),
      cover: await artwork(tags.picture).catch(() => undefined),
      duration,
      added: Date.now(),
      source: 'Local file',
    }
  } finally {
    probe.removeAttribute('src')
    probe.load()
    URL.revokeObjectURL(url)
  }
}
export function shuffled<T>(items: T[]) {
  const order = items.slice()
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
