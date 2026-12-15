import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError, type ArtistProfile, type Playlist, type Song } from '../api'
import { useAuth } from '../auth'
import Cover from '../components/Cover'
import RowActions from '../components/RowActions'
import SongTable from '../components/SongTable'
import Upsell from '../components/Upsell'
import { usePlayer } from '../player'

/** An artist's public page: follow, play everything, albums and songs. */
export default function ArtistPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const player = usePlayer()
  const isUser = user?.role === 'user'
  const [data, setData] = useState<ArtistProfile | null>(null)
  const [lists, setLists] = useState<Playlist[]>([])
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(() => {
    api.get<ArtistProfile>(`/artists/${id}`).then(setData).catch((e: ApiError) => {
      if (e.status === 403) setLocked(true); else setError(e.message)
    })
    if (isUser) api.get<Playlist[]>('/playlists').then(setLists).catch(() => undefined)
  }, [id, isUser])
  useEffect(load, [load])

  async function toggleFollow() {
    if (!data) return
    const was = data.following
    setData({ ...data, following: !was, followers: data.followers + (was ? -1 : 1) })
    try {
      if (was) await api.del(`/artists/${data.id}/follow`); else await api.post(`/artists/${data.id}/follow`)
    } catch (e) { setError((e as Error).message); load() }
  }
  async function toggleLike(s: Song) {
    setData((d) => d && { ...d, songs: d.songs.map((x) => x.id === s.id ? { ...x, liked: !s.liked, likes: x.likes + (s.liked ? -1 : 1) } : x) })
    try {
      if (s.liked) await api.del(`/songs/${s.id}/like`); else await api.post(`/songs/${s.id}/like`)
    } catch (e) { setError((e as Error).message); load() }
  }
  async function addToList(s: Song, playlistId: number) {
    if (!playlistId) return
    try {
      await api.post(`/playlists/${playlistId}/songs`, { songId: s.id })
      setNote(`Added “${s.name}” to ${lists.find((l) => l.id === playlistId)?.name}`)
    } catch (e) { setError((e as Error).message) }
  }

  if (locked) return <Upsell />
  if (!data) return error ? <><p className="error">{error}</p><Link to="/songs">← Back to Discover</Link></> : <p className="muted">Loading…</p>
  const playingHere = player.isQueue(data.songs)
  return (
    <>
      <Link to="/songs" className="muted">← Discover</Link>
      <div className="artist-head">
        <div className="avatar" aria-hidden>{data.name.trim().charAt(0).toUpperCase() || '♪'}</div>
        <div>
          <span className="muted small">ARTIST</span>
          <h1>{data.name}</h1>
          <span className="muted">
            {data.followers} follower{data.followers === 1 ? '' : 's'} · {data.songs.length} song{data.songs.length === 1 ? '' : 's'} · ♥ {data.totalLikes}
          </span>
          <div className="actions">
            <button className="btn" disabled={data.songs.length === 0}
              onClick={() => (playingHere ? player.toggle() : player.playQueue(data.songs, 0))}>
              {playingHere && player.playing ? '⏸ Pause' : '▶ Play all'}
            </button>
            {isUser && (
              <button className={`btn${data.following ? ' following' : ' ghost'}`} onClick={toggleFollow} aria-pressed={data.following}>
                {data.following ? '✓ Following' : '+ Follow'}
              </button>
            )}
          </div>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {note && <p className="success">{note}</p>}

      {data.albums.length > 0 && (
        <>
          <h2>Albums</h2>
          <div className="album-grid">
            {data.albums.map((a) => (
              <Link className="album-tile" key={a.id} to={`/albums/${a.id}`}>
                <Cover src={a.cover} size={180} />
                <strong>{a.title}</strong>
                <span className="muted small">{a.tracks} track{a.tracks === 1 ? '' : 's'}</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <h2 className="section">Songs</h2>
      <SongTable
        songs={data.songs}
        empty="This artist hasn't uploaded anything yet."
        actions={(s) => isUser ? <RowActions song={s} lists={lists} onLike={toggleLike} onAdd={addToList} /> : null}
      />
    </>
  )
}
