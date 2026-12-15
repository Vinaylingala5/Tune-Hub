import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { usePlayer } from '../player'
import Cover from './Cover'

/** Right-hand panel: big cover for the current song and what comes next. */
export default function NowPlaying() {
  const p = usePlayer()
  const { user } = useAuth()
  if (!p.song) return null
  const s = p.song
  const canVisit = user?.role === 'user' || user?.role === 'admin'
  const upcoming = p.queue.slice(p.index + 1, p.index + 5)
  return (
    <aside className="now-panel" aria-label="Now playing">
      <h2>Now playing</h2>
      <div className="now-cover"><Cover src={s.cover} size={320} /></div>
      <strong className="now-title" title={s.name}>{s.name}</strong>
      <span className="muted">
        {canVisit && s.artistId ? <Link className="plain" to={`/artists/${s.artistId}`}>{s.artist}</Link> : s.artist}
        {s.album && canVisit && s.albumId ? <> · <Link className="plain" to={`/albums/${s.albumId}`}>{s.album}</Link></> : null}
      </span>
      {upcoming.length > 0 && (
        <>
          <h2 className="now-next">Up next</h2>
          <ol className="queue-list">
            {upcoming.map((n, i) => (
              <li key={`${n.id}-${i}`}>
                <button className="queue-item" onClick={() => p.jumpTo(p.index + 1 + i)}>
                  <Cover src={n.cover} size={38} />
                  <span className="queue-text"><strong>{n.name}</strong><span className="muted small">{n.artist}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </aside>
  )
}
