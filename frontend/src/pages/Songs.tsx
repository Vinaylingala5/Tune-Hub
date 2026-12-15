import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError, type Album, type FollowingFeed, type Playlist, type Song } from '../api'
import { useAuth } from '../auth'
import Cover from '../components/Cover'
import Greeting from '../components/Greeting'
import RowActions from '../components/RowActions'
import SongTable from '../components/SongTable'
import Upsell from '../components/Upsell'

/** Discover: albums as cards, then every artist's songs. Listeners like + add to playlists; admins can remove. */
export default function Songs() {
  const { user } = useAuth()
  const isUser = user?.role === 'user'
  const isAdmin = user?.role === 'admin'
  const [songs, setSongs] = useState<Song[] | null>(null)
  const [albums, setAlbums] = useState<Album[]>([])
  const [lists, setLists] = useState<Playlist[]>([])
  const [params] = useSearchParams()
  const q = params.get('q') ?? '' // typed into the search box in the top bar
  const [genre, setGenre] = useState('')
  const [feed, setFeed] = useState<FollowingFeed | null>(null)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(() => {
    api.get<Song[]>('/songs').then(setSongs).catch((e: ApiError) => {
      if (e.status === 403) setLocked(true); else setError(e.message)
    })
    api.get<Album[]>('/albums').then(setAlbums).catch(() => undefined)
    if (isUser) {
      api.get<Playlist[]>('/playlists').then(setLists).catch(() => undefined)
      api.get<FollowingFeed>('/artists/following').then(setFeed).catch(() => undefined)
    }
  }, [isUser])
  useEffect(load, [load, user?.premium])

  const term = q.trim().toLowerCase()
  const genres = useMemo(
    () => [...new Set((songs ?? []).map((s) => s.genre?.trim()).filter((g): g is string => !!g))].sort((a, b) => a.localeCompare(b)),
    [songs])
  const shown = useMemo(
    () => (songs ?? []).filter((s) =>
      (!genre || s.genre?.trim() === genre) &&
      (!term || `${s.name} ${s.artist} ${s.genre ?? ''} ${s.album ?? ''}`.toLowerCase().includes(term))),
    [songs, term, genre])
  const albumsInGenre = useMemo(
    () => new Set((songs ?? []).filter((s) => s.genre?.trim() === genre && s.albumId).map((s) => s.albumId)),
    [songs, genre])
  const shownAlbums = useMemo(
    () => albums.filter((a) => (!genre || albumsInGenre.has(a.id)) && (!term || `${a.title} ${a.artist ?? ''}`.toLowerCase().includes(term))),
    [albums, term, genre, albumsInGenre])

  async function toggleLike(s: Song) {
    const flip = (x: Song) => x.id === s.id ? { ...x, liked: !s.liked, likes: x.likes + (s.liked ? -1 : 1) } : x
    setSongs((cur) => cur!.map(flip))
    setFeed((f) => f && { ...f, songs: f.songs.map(flip) })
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

  async function remove(s: Song) {
    if (!confirm(`Delete “${s.name}” by ${s.artist}?`)) return
    try { await api.del(`/songs/${s.id}`); load() } catch (e) { setError((e as Error).message) }
  }

  if (locked) return <Upsell />
  if (!songs) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  return (
    <>
      <Greeting line={isAdmin ? 'Every artist\'s songs, in one place.' : undefined} />
      {genres.length > 0 && (
        <div className="chips" role="group" aria-label="Filter by genre">
          <button className={`chip${genre === '' ? ' on' : ''}`} onClick={() => setGenre('')}>All</button>
          {genres.map((g) => (
            <button key={g} className={`chip${genre === g ? ' on' : ''}`} onClick={() => setGenre(genre === g ? '' : g)}>{g}</button>
          ))}
        </div>
      )}
      {error && <p className="error">{error}</p>}
      {note && <p className="success">{note}</p>}

      {isUser && feed && feed.artists.length > 0 && !term && !genre && (
        <>
          <h2 className="section-title">Artists you follow</h2>
          <div className="artist-chips">
            {feed.artists.map((a) => <Link key={a.id} className="artist-chip" to={`/artists/${a.id}`}>{a.name}</Link>)}
          </div>
          {feed.songs.length > 0 && (
            <>
              <h2 className="section-title">New from artists you follow</h2>
              <SongTable
                songs={feed.songs.slice(0, 5)}
                actions={(s) => <RowActions song={s} lists={lists} onLike={toggleLike} onAdd={addToList} />}
              />
            </>
          )}
        </>
      )}

      {shownAlbums.length > 0 && (
        <>
          <h2 className="section-title">{term ? 'Albums' : 'Trending albums'}</h2>
          <div className="album-grid">
            {shownAlbums.map((a) => (
              <Link className="album-tile" key={a.id} to={`/albums/${a.id}`}>
                <Cover src={a.cover} size={180} />
                <strong>{a.title}</strong>
                <span className="muted small">{a.artist} · {a.tracks} track{a.tracks === 1 ? '' : 's'}</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <h2 className="section-title">{isAdmin ? 'All songs' : 'Songs'}</h2>
      <SongTable
        songs={shown}
        showLikes={isAdmin}
        empty="No songs match."
        actions={(s) => isUser
          ? <RowActions song={s} lists={lists} onLike={toggleLike} onAdd={addToList} />
          : isAdmin ? <button className="btn ghost danger" onClick={() => remove(s)}>Delete</button> : null}
      />
    </>
  )
}
