import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, type Playlist } from '../api'
import SongTable from '../components/SongTable'
import Upsell from '../components/Upsell'
import { usePlayer } from '../player'

export default function Playlists() {
  const player = usePlayer()
  const [lists, setLists] = useState<Playlist[] | null>(null)
  const [name, setName] = useState('')
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null)

  const load = useCallback(() => {
    api.get<Playlist[]>('/playlists').then(setLists).catch((e: ApiError) => {
      if (e.status === 403) setLocked(true); else setError(e.message)
    })
  }, [])
  useEffect(load, [load])

  async function create(e: FormEvent) {
    e.preventDefault()
    setError('')
    try { await api.post('/playlists', { name, songIds: [] }); setName(''); load() } catch (err) { setError((err as Error).message) }
  }
  async function removeSong(pid: number, sid: number) { await api.del(`/playlists/${pid}/songs/${sid}`); load() }
  async function rename(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    setError('')
    try {
      const updated = await api.put<Playlist>(`/playlists/${editing.id}`, { name: editing.name })
      setLists((cur) => cur && cur.map((x) => x.id === updated.id ? { ...x, name: updated.name } : x))
      setEditing(null)
    } catch (err) { setError((err as Error).message) }
  }
  async function move(p: Playlist, from: number, to: number) {
    if (to < 0 || to >= p.songs.length) return
    const ids = p.songs.map((s) => s.id)
    ids.splice(to, 0, ids.splice(from, 1)[0])
    setLists((cur) => cur && cur.map((x) => x.id === p.id ? { ...x, songs: ids.map((id) => x.songs.find((s) => s.id === id)!) } : x))
    try { await api.put(`/playlists/${p.id}/order`, { songIds: ids }) } catch (err) { setError((err as Error).message); load() }
  }
  async function removeList(p: Playlist) {
    if (confirm(`Delete playlist “${p.name}”?`)) { await api.del(`/playlists/${p.id}`); load() }
  }

  if (locked) return <Upsell />
  if (!lists) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  return (
    <>
      <h1>Your playlists</h1>
      <form className="inline-form" onSubmit={create}>
        <input placeholder="New playlist name" value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="btn">Create</button>
      </form>
      {error && <p className="error">{error}</p>}
      {lists.length === 0 && <p className="muted">No playlists yet. Create one, then add songs from <Link to="/songs">Discover</Link>.</p>}
      {lists.map((p) => (
        <section key={p.id} className="playlist">
          <div className="playlist-head">
            {editing?.id === p.id ? (
              <form className="playlist-title" onSubmit={rename}>
                <input value={editing.name} onChange={(e) => setEditing({ id: p.id, name: e.target.value })} required maxLength={100} autoFocus aria-label="Playlist name" />
                <button className="btn tiny">Save</button>
                <button type="button" className="btn ghost tiny" onClick={() => setEditing(null)}>Cancel</button>
              </form>
            ) : (
              <h2 className="playlist-title">{p.name} <span className="muted">· {p.songs.length} song{p.songs.length === 1 ? '' : 's'}</span>
                <button className="linkbtn" onClick={() => setEditing({ id: p.id, name: p.name })} aria-label={`Rename ${p.name}`}>✎ Rename</button>
              </h2>
            )}
            <span className="row-actions">
              {p.songs.length > 0 && (
                <button className="btn tiny" onClick={() => (player.isQueue(p.songs) ? player.toggle() : player.playQueue(p.songs, 0))}>
                  {player.isQueue(p.songs) && player.playing ? '⏸ Pause' : '▶ Play'}
                </button>
              )}
              <button className="btn ghost danger" onClick={() => removeList(p)}>Delete</button>
            </span>
          </div>
          <SongTable
            songs={p.songs}
            empty="Empty — add songs from Discover."
            actions={(s) => {
              const i = p.songs.findIndex((x) => x.id === s.id)
              return (
                <>
                  <button className="btn ghost tiny icon" onClick={() => move(p, i, i - 1)} disabled={i === 0} aria-label={`Move ${s.name} up`} title="Move up">↑</button>
                  <button className="btn ghost tiny icon" onClick={() => move(p, i, i + 1)} disabled={i === p.songs.length - 1} aria-label={`Move ${s.name} down`} title="Move down">↓</button>
                  <button className="btn ghost" onClick={() => removeSong(p.id, s.id)}>Remove</button>
                </>
              )
            }}
          />
        </section>
      ))}
    </>
  )
}
