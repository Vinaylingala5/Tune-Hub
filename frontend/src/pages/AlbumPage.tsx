import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, type AlbumDetail, type Playlist, type Song } from '../api'
import { useAuth } from '../auth'
import Cover from '../components/Cover'
import RowActions from '../components/RowActions'
import SongTable from '../components/SongTable'
import Upsell from '../components/Upsell'
import { usePlayer } from '../player'

export default function AlbumPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const player = usePlayer()
  const isUser = user?.role === 'user'
  const isAdmin = user?.role === 'admin'
  const [data, setData] = useState<AlbumDetail | null>(null)
  const [lists, setLists] = useState<Playlist[]>([])
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(() => {
    api.get<AlbumDetail>(`/albums/${id}`).then(setData).catch((e: ApiError) => {
      if (e.status === 403) setLocked(true); else setError(e.message)
    })
    if (isUser) api.get<Playlist[]>('/playlists').then(setLists).catch(() => undefined)
  }, [id, isUser])
  useEffect(load, [load])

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
  async function removeAlbum() {
    if (!data || !confirm(`Delete album “${data.album.title}” and all its tracks?`)) return
    try { await api.del(`/albums/${data.album.id}`); nav('/songs') } catch (e) { setError((e as Error).message) }
  }

  if (locked) return <Upsell />
  if (!data) return error ? <><p className="error">{error}</p><Link to="/songs">← Back to Discover</Link></> : <p className="muted">Loading…</p>
  const { album, songs } = data
  const playingHere = player.isQueue(songs)
  return (
    <>
      <Link to="/songs" className="muted">← Discover</Link>
      <div className="album-head">
        <Cover src={album.cover} size={200} />
        <div className="album-info">
          <span className="muted small">ALBUM</span>
          <h1>{album.title}</h1>
          <span className="muted">
            {songs[0]?.artistId ? <Link className="plain" to={`/artists/${songs[0].artistId}`}>{album.artist}</Link> : album.artist}
            {' '}· {album.tracks} track{album.tracks === 1 ? '' : 's'}
          </span>
          <div className="actions">
            <button className="btn" onClick={() => (playingHere ? player.toggle() : player.playQueue(songs, 0))} disabled={songs.length === 0}>
              {playingHere && player.playing ? '⏸ Pause' : '▶ Play album'}
            </button>
            {isAdmin && <button className="btn ghost danger" onClick={removeAlbum}>Delete album</button>}
          </div>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {note && <p className="success">{note}</p>}
      <SongTable
        songs={songs}
        showLikes={isAdmin}
        empty="This album has no tracks."
        actions={(s) => isUser ? <RowActions song={s} lists={lists} onLike={toggleLike} onAdd={addToList} /> : null}
      />
    </>
  )
}
