import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Song } from '../api'
import { useAuth } from '../auth'
import { usePlayer } from '../player'
import Cover from './Cover'

interface Props {
  songs: Song[]
  actions?: (s: Song) => ReactNode
  showLikes?: boolean
  empty?: string
}

export default function SongTable({ songs, actions, showLikes, empty = 'No songs yet.' }: Props) {
  const player = usePlayer()
  const { user } = useAuth()
  const canVisit = user?.role === 'user' || user?.role === 'admin' // artist pages are for listeners/admins
  if (songs.length === 0) return <p className="muted">{empty}</p>
  return (
    <div className="card table-wrap">
      <table>
        <thead>
          <tr><th className="play-col"></th><th>Title</th><th>Artist</th><th>Genre</th>{showLikes && <th>Likes</th>}{actions && <th></th>}</tr>
        </thead>
        <tbody>
          {songs.map((s, i) => {
            const current = player.song?.id === s.id
            return (
              <tr key={s.id} className={current ? 'now' : ''} onDoubleClick={() => player.playQueue(songs, i)}>
                <td className="play-col">
                  <button
                    className="rowplay"
                    aria-label={current && player.playing ? `Pause ${s.name}` : `Play ${s.name}`}
                    onClick={() => (current ? player.toggle() : player.playQueue(songs, i))}
                  >{current && player.playing ? '⏸' : '▶'}</button>
                </td>
                <td>
                  <div className="title-cell">
                    <Cover src={s.cover} size={42} />
                    <div><div>{s.name}</div>{s.album && <div className="muted small">{s.album}</div>}</div>
                  </div>
                </td>
                <td>{canVisit && s.artistId ? <Link className="plain" to={`/artists/${s.artistId}`}>{s.artist}</Link> : s.artist}</td>
                <td className="muted">{s.genre ?? '—'}</td>
                {showLikes && <td>♥ {s.likes}</td>}
                {actions && <td><div className="row-actions">{actions(s)}</div></td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
