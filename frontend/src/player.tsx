import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Song } from './api'
import { useAuth } from './auth'

export type Repeat = 'off' | 'all' | 'one'

interface PlayerState {
  song: Song | null
  queue: Song[]
  index: number
  playing: boolean
  current: number
  duration: number
  volume: number
  shuffle: boolean
  repeat: Repeat
  hasPrev: boolean
  hasNext: boolean
  error: string
  playQueue: (songs: Song[], index: number) => void
  /** True when the queue is exactly this list (so a Play button should pause/resume instead of restarting). */
  isQueue: (songs: Song[]) => boolean
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (t: number) => void
  setVolume: (v: number) => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  jumpTo: (i: number) => void
  playNext: (s: Song) => void
  addToQueue: (s: Song) => void
  removeFromQueue: (i: number) => void
  clearUpcoming: () => void
}

const Ctx = createContext<PlayerState | null>(null)
const MAX_SAVED_QUEUE = 100

interface Saved { queue: Song[]; index: number; position: number; shuffle: boolean; repeat: Repeat }
const saveKey = (userId: number) => `tunehub.player.${userId}`

function readSaved(userId: number): Saved | null {
  try {
    const raw = localStorage.getItem(saveKey(userId))
    if (!raw) return null
    const s = JSON.parse(raw) as Saved
    if (!Array.isArray(s.queue) || s.queue.length === 0 || !s.queue[s.index]) return null
    return s
  } catch { return null }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const audio = useRef<HTMLAudioElement>(null)
  const [queue, setQueue] = useState<Song[]>([])
  const [index, setIndex] = useState(-1)
  const [nonce, setNonce] = useState(0) // bumped to (re)load the audio even when the index is unchanged
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState('')
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState<Repeat>('off')
  const [volume, setVol] = useState(() => {
    const v = parseFloat(localStorage.getItem('tunehub.volume') ?? '')
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8
  })

  const history = useRef<number[]>([])     // indices played before the current one (for Previous in shuffle)
  const played = useRef<Set<number>>(new Set()) // indices already played in this shuffle round
  const resume = useRef<number | null>(null)    // position to restore on the next load, without autoplay
  const lastSave = useRef(0)
  const restoredFor = useRef<number | null>(null)

  const song = index >= 0 ? queue[index] ?? null : null

  // load (+ play) whenever a song is selected
  useEffect(() => {
    const a = audio.current
    if (!a) return
    if (!song) { a.pause(); a.removeAttribute('src'); a.load(); return }
    setError('')
    a.src = song.src
    if (resume.current !== null) return // restored session: wait for the user to press play
    a.play().catch(() => setPlaying(false))
  }, [nonce]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (audio.current) audio.current.volume = volume
    localStorage.setItem('tunehub.volume', String(volume))
  }, [volume])

  // restore the last session for this user, once
  useEffect(() => {
    if (!user) {
      restoredFor.current = null
      setQueue([]); setIndex(-1); setPlaying(false); setCurrent(0); setDuration(0)
      history.current = []; played.current = new Set(); resume.current = null
      return
    }
    if (restoredFor.current === user.id) return
    restoredFor.current = user.id
    const s = readSaved(user.id)
    if (!s) return
    setQueue(s.queue); setIndex(s.index); setShuffle(!!s.shuffle); setRepeat(s.repeat ?? 'off')
    played.current = new Set([s.index])
    resume.current = Math.max(0, s.position || 0)
    setCurrent(resume.current)
    setNonce((n) => n + 1)
  }, [user])

  const persist = useCallback(() => {
    if (!user || index < 0 || queue.length === 0) return
    const start = Math.max(0, Math.min(index - 20, queue.length - MAX_SAVED_QUEUE))
    const slice = queue.slice(start, start + MAX_SAVED_QUEUE)
    const data: Saved = {
      queue: slice, index: index - start, position: audio.current?.currentTime ?? 0, shuffle, repeat,
    }
    try { localStorage.setItem(saveKey(user.id), JSON.stringify(data)) } catch { /* storage full: not critical */ }
  }, [user, index, queue, shuffle, repeat])
  useEffect(() => { persist() }, [persist])
  useEffect(() => {
    window.addEventListener('pagehide', persist)
    return () => window.removeEventListener('pagehide', persist)
  }, [persist])

  /** Start/continue the loaded song; a restored session first jumps to its saved position. */
  const resumePlayback = useCallback(() => {
    const a = audio.current
    if (!a) return
    if (resume.current === null) { a.play().catch(() => undefined); return }
    const pos = resume.current
    resume.current = null
    const start = () => { a.currentTime = pos; a.play().catch(() => undefined) }
    if (a.readyState >= 1) start(); else a.addEventListener('loadedmetadata', start, { once: true })
  }, [])

  /** Select queue position i and start it. */
  const goTo = useCallback((i: number, from?: number) => {
    resume.current = null
    if (from !== undefined && from >= 0) history.current.push(from)
    played.current.add(i)
    setIndex(i)
    setNonce((n) => n + 1)
  }, [])

  const playQueue = useCallback((songs: Song[], i: number) => {
    if (!songs[i]) return
    if (song && songs[i].id === song.id && queue.length === songs.length && queue.every((q, k) => q.id === songs[k].id)) {
      if (audio.current?.paused) resumePlayback() // same song in the same list: just resume
      return
    }
    history.current = []
    played.current = new Set()
    setQueue(songs)
    goTo(i)
  }, [song, queue, goTo, resumePlayback])

  const isQueue = useCallback(
    (songs: Song[]) => songs.length > 0 && songs.length === queue.length && queue.every((q, k) => q.id === songs[k].id),
    [queue])

  const pickNext = useCallback((auto: boolean): number | null => {
    if (queue.length === 0) return null
    if (shuffle) {
      if (queue.length === 1) return repeat === 'all' || !auto ? 0 : null
      let pool = queue.map((_, i) => i).filter((i) => !played.current.has(i))
      if (pool.length === 0) {
        if (auto && repeat === 'off') return null
        played.current = new Set([index])
        pool = queue.map((_, i) => i).filter((i) => i !== index)
      }
      return pool[Math.floor(Math.random() * pool.length)]
    }
    if (index + 1 < queue.length) return index + 1
    if (repeat === 'all') return 0
    return null
  }, [queue, index, shuffle, repeat])

  const startOver = () => {
    const a = audio.current
    if (!a) return
    a.currentTime = 0
    a.play().catch(() => undefined)
  }

  const next = useCallback(() => {
    const n = pickNext(false)
    if (n === null) return
    if (n === index) startOver(); else goTo(n, index)
  }, [pickNext, index, goTo])

  const prev = useCallback(() => {
    const a = audio.current
    if (a && a.currentTime > 3) { a.currentTime = 0; return }
    if (shuffle) {
      const h = history.current.pop()
      if (h !== undefined && queue[h]) goTo(h)
      else if (a) a.currentTime = 0
      return
    }
    if (index > 0) goTo(index - 1)
    else if (repeat === 'all' && queue.length > 1) goTo(queue.length - 1)
    else if (a) a.currentTime = 0
  }, [shuffle, index, queue, repeat, goTo])

  const onEnded = () => {
    if (repeat === 'one') { startOver(); return }
    const n = pickNext(true)
    if (n === null) { setPlaying(false); return }
    if (n === index) startOver(); else goTo(n, index)
  }

  const toggle = useCallback(() => {
    const a = audio.current
    if (!a || !song) return
    if (a.paused) resumePlayback(); else a.pause()
  }, [song, resumePlayback])

  const seek = useCallback((t: number) => {
    if (resume.current !== null) resume.current = t
    if (audio.current && audio.current.readyState >= 1) audio.current.currentTime = t
    setCurrent(t)
  }, [])

  const toggleShuffle = useCallback(() => {
    setShuffle((s) => !s)
    played.current = new Set(index >= 0 ? [index] : [])
  }, [index])
  const cycleRepeat = useCallback(() => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')), [])

  const jumpTo = useCallback((i: number) => { if (queue[i]) goTo(i, index) }, [queue, index, goTo])

  const playNext = useCallback((s: Song) => {
    if (index < 0) { playQueue([s], 0); return }
    setQueue((q) => { const c = q.slice(); c.splice(index + 1, 0, s); return c })
    // history/played store indices: anything after the insertion point shifts by one
    history.current = history.current.map((h) => (h > index ? h + 1 : h))
    played.current = new Set([...played.current].map((h) => (h > index ? h + 1 : h)))
  }, [index, playQueue])

  const addToQueue = useCallback((s: Song) => {
    if (index < 0) { playQueue([s], 0); return }
    setQueue((q) => [...q, s])
  }, [index, playQueue])

  const removeFromQueue = useCallback((i: number) => {
    if (i === index || !queue[i]) return
    setQueue((q) => q.filter((_, k) => k !== i))
    const shift = (h: number) => (h > i ? h - 1 : h)
    history.current = history.current.filter((h) => h !== i).map(shift)
    played.current = new Set([...played.current].filter((h) => h !== i).map(shift))
    if (i < index) setIndex((x) => x - 1)
  }, [index, queue])

  const clearUpcoming = useCallback(() => {
    if (index < 0) return
    setQueue((q) => q.slice(0, index + 1))
    history.current = history.current.filter((h) => h <= index)
    played.current = new Set([...played.current].filter((h) => h <= index))
  }, [index])

  const hasNext = index >= 0 && (shuffle ? queue.length > 1 : index + 1 < queue.length || (repeat === 'all' && queue.length > 1))
  const hasPrev = index > 0 || shuffle || (repeat === 'all' && queue.length > 1)

  // media keys / lock-screen controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    if (!song) { ms.metadata = null; return }
    ms.metadata = new MediaMetadata({
      title: song.name, artist: song.artist, album: song.album ?? '',
      artwork: song.cover ? [{ src: song.cover }] : [],
    })
  }, [song])
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.setActionHandler('play', toggle)
    ms.setActionHandler('pause', toggle)
    ms.setActionHandler('nexttrack', hasNext ? next : null)
    ms.setActionHandler('previoustrack', prev)
    return () => { for (const k of ['play', 'pause', 'nexttrack', 'previoustrack'] as const) ms.setActionHandler(k, null) }
  }, [toggle, next, prev, hasNext])

  // keyboard shortcuts: Space play/pause, ←/→ seek 5s, Shift+←/→ prev/next, M mute
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!song || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      const typing = !!t && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'
        || (t.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'range'))
      if (typing) return
      if (e.key === ' ' && t?.tagName === 'BUTTON') return // let the focused button handle Space itself
      const a = audio.current
      if (e.key === ' ') { e.preventDefault(); toggle() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) next(); else if (a) seek(Math.min(a.duration || 0, a.currentTime + 5)) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) prev(); else if (a) seek(Math.max(0, a.currentTime - 5)) }
      else if (e.key === 'm' || e.key === 'M') setVol((v) => (v > 0 ? 0 : 0.8))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [song, toggle, next, prev, seek])

  const value = useMemo<PlayerState>(() => ({
    song, queue, index, playing, current, duration, volume, error, shuffle, repeat, hasPrev, hasNext,
    playQueue, isQueue, toggle, next, prev, seek, setVolume: setVol, toggleShuffle, cycleRepeat,
    jumpTo, playNext, addToQueue, removeFromQueue, clearUpcoming,
  }), [song, queue, index, playing, current, duration, volume, error, shuffle, repeat, hasPrev, hasNext,
    playQueue, isQueue, toggle, next, prev, seek, toggleShuffle, cycleRepeat, jumpTo, playNext, addToQueue, removeFromQueue, clearUpcoming])

  return (
    <Ctx.Provider value={value}>
      {children}
      <audio
        ref={audio}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => { setPlaying(false); persist() }}
        onTimeUpdate={(e) => {
          setCurrent(e.currentTarget.currentTime)
          const now = Date.now()
          if (now - lastSave.current > 5000) { lastSave.current = now; persist() }
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={onEnded}
        onError={() => { setPlaying(false); setError('Could not play this song') }}
      />
    </Ctx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayer(): PlayerState {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePlayer outside PlayerProvider')
  return v
}
