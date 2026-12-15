import { useMemo, useRef, useState } from 'react'
import { usePlayer } from '../player'
import Cover from './Cover'
import Icon from './Icon'

const fmt = (t: number) => {
  if (!Number.isFinite(t) || t < 0) return '00:00'
  return `${Math.floor(t / 60).toString().padStart(2, '0')}:${Math.floor(t % 60).toString().padStart(2, '0')}`
}

const BARS = 88

/** A stable, song-specific bar pattern (the app does not analyse the audio, so this is decorative but unique per song). */
function barHeights(seed: number): number[] {
  let a = (seed * 2654435761) >>> 0
  const rand = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const p1 = rand() * 6, p2 = rand() * 6
  return Array.from({ length: BARS }, (_, i) => {
    const swell = 0.5 + 0.5 * Math.sin(i * 0.13 + p1) * Math.sin(i * 0.05 + p2)
    return Math.round((0.16 + 0.84 * Math.pow(0.55 * swell + 0.45 * rand(), 0.85)) * 100)
  })
}

function Wave({ seed, pct, duration, current, onSeek }: { seed: number; pct: number; duration: number; current: number; onSeek: (t: number) => void }) {
  const bars = useMemo(() => barHeights(seed), [seed])
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const seekAt = (x: number) => {
    const el = ref.current
    if (!el || !(duration > 0)) return
    const r = el.getBoundingClientRect()
    onSeek(Math.min(1, Math.max(0, (x - r.left) / r.width)) * duration)
  }
  const row = (
    <div className="wave-bars">{bars.map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
  )
  return (
    <div
      ref={ref} className="wave" role="slider" tabIndex={0} aria-label="Seek"
      aria-valuemin={0} aria-valuemax={Math.round(duration) || 0} aria-valuenow={Math.round(current)}
      onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); seekAt(e.clientX) }}
      onPointerMove={(e) => { if (dragging.current) seekAt(e.clientX) }}
      onPointerUp={() => { dragging.current = false }}
      onPointerCancel={() => { dragging.current = false }}
    >
      {row}
      <div className="wave-played" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>{row}</div>
    </div>
  )
}

export default function PlayerBar() {
  const p = usePlayer()
  const [open, setOpen] = useState(false)
  if (!p.song) return null
  const pct = p.duration > 0 ? Math.min(100, (p.current / p.duration) * 100) : 0
  const vol = p.volume === 0 ? 'volumeOff' : p.volume < 0.5 ? 'volumeLow' : 'volume'
  return (
    <footer className="player">
      <div className="player-song">
        <Cover src={p.song.cover} size={56} />
        <div className="player-meta">
          <span className="muted">{p.error || p.song.artist}</span>
          <strong title={p.song.name}>{p.song.name}</strong>
        </div>
      </div>

      <div className="player-buttons">
        <button className="ctl" onClick={p.prev} disabled={!p.hasPrev && p.current <= 3} aria-label="Previous"><Icon name="prev" size={18} /></button>
        <button className="ctl play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}><Icon name={p.playing ? 'pause' : 'play'} size={20} /></button>
        <button className="ctl" onClick={p.next} disabled={!p.hasNext} aria-label="Next"><Icon name="next" size={18} /></button>
      </div>

      <div className="wave-wrap">
        <Wave seed={p.song.id} pct={pct} duration={p.duration} current={p.current} onSeek={p.seek} />
        <span className="time" title={`Length ${fmt(p.duration)}`}>{fmt(p.current)}<small> / {fmt(p.duration)}</small></span>
      </div>

      <div className="player-right">
        <button className={`ctl toggle${p.shuffle ? ' on' : ''}`} onClick={p.toggleShuffle} aria-pressed={p.shuffle} aria-label="Shuffle" title={`Shuffle ${p.shuffle ? 'on' : 'off'}`}><Icon name="shuffle" /></button>
        <button className={`ctl toggle${p.repeat !== 'off' ? ' on' : ''}`} onClick={p.cycleRepeat} aria-label={`Repeat ${p.repeat}`} title={`Repeat ${p.repeat}`}>
          <Icon name={p.repeat === 'one' ? 'repeat1' : 'repeat'} />
        </button>
        <button className={`ctl toggle${open ? ' on' : ''}`} onClick={() => setOpen((o) => !o)} aria-pressed={open} aria-label="Queue" title="Up next"><Icon name="queue" /></button>
        <div className="vol-wrap">
          <button className="ctl" onClick={() => p.setVolume(p.volume > 0 ? 0 : 0.8)} aria-label="Mute" title="Mute"><Icon name={vol} /></button>
          <div className="vol-pop">
            <input
              type="range" className="slider vol" min={0} max={1} step={0.01}
              value={p.volume} style={{ ['--fill' as string]: `${p.volume * 100}%` }}
              onChange={(e) => p.setVolume(Number(e.target.value))}
              aria-label="Volume"
            />
          </div>
        </div>
      </div>

      {open && (
        <aside className="queue-panel" aria-label="Up next">
          <div className="queue-head">
            <strong>Up next</strong>
            <span>
              {p.queue.length > p.index + 1 && <button className="linkbtn" onClick={p.clearUpcoming}>Clear upcoming</button>}
              <button className="linkbtn" onClick={() => setOpen(false)} aria-label="Close queue">✕</button>
            </span>
          </div>
          <ol className="queue-list">
            {p.queue.map((s, i) => (
              <li key={`${s.id}-${i}`} className={i === p.index ? 'now' : ''}>
                <button className="queue-item" onClick={() => p.jumpTo(i)} title="Play this">
                  <Cover src={s.cover} size={34} />
                  <span className="queue-text"><strong>{s.name}</strong><span className="muted small">{s.artist}</span></span>
                </button>
                {i === p.index
                  ? <span className="muted small">{p.playing ? 'Playing' : 'Paused'}</span>
                  : <button className="linkbtn" onClick={() => p.removeFromQueue(i)} aria-label={`Remove ${s.name} from queue`}>✕</button>}
              </li>
            ))}
          </ol>
        </aside>
      )}
    </footer>
  )
}
