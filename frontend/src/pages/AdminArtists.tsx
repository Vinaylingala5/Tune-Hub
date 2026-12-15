import { useCallback, useEffect, useState } from 'react'
import { api, type ArtistSummary, type Song } from '../api'
import SongTable from '../components/SongTable'

export default function AdminArtists() {
  const [artists, setArtists] = useState<ArtistSummary[] | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => { api.get<ArtistSummary[]>('/admin/artists').then(setArtists).catch((e) => setError(e.message)) }, [])
  useEffect(load, [load])

  async function remove(s: Song) {
    if (!confirm(`Delete “${s.name}” by ${s.artist}?`)) return
    try { await api.del(`/songs/${s.id}`); load() } catch (e) { setError((e as Error).message) }
  }

  if (!artists) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  return (
    <>
      <h1>Artists</h1>
      {error && <p className="error">{error}</p>}
      {artists.length === 0 && <p className="muted">No artists have signed up yet.</p>}
      {artists.map((a) => (
        <section key={a.id} className="playlist">
          <div className="playlist-head">
            <h2>{a.name} <span className="muted">· {a.email}</span></h2>
            <span className="muted">{a.songs.length} song{a.songs.length === 1 ? '' : 's'} · ♥ {a.totalLikes}</span>
          </div>
          <SongTable
            songs={a.songs}
            showLikes
            empty="Nothing published yet."
            actions={(s) => <button className="btn ghost danger" onClick={() => remove(s)}>Delete</button>}
          />
        </section>
      ))}
    </>
  )
}
