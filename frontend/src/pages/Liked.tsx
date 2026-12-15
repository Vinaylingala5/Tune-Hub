import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, type Song } from '../api'
import SongTable from '../components/SongTable'
import Upsell from '../components/Upsell'

export default function Liked() {
  const [songs, setSongs] = useState<Song[] | null>(null)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(() => {
    api.get<Song[]>('/songs/liked').then(setSongs).catch((e: ApiError) => {
      if (e.status === 403) setLocked(true); else setError(e.message)
    })
  }, [])
  useEffect(load, [load])

  async function unlike(s: Song) {
    await api.del(`/songs/${s.id}/like`)
    load()
  }

  if (locked) return <Upsell />
  if (!songs) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  return (
    <>
      <h1>Liked songs</h1>
      <SongTable
        songs={songs}
        empty="Nothing liked yet — tap ♥ on a song in Discover."
        actions={(s) => <button className="heart on" title="Unlike" onClick={() => unlike(s)}>♥</button>}
      />
    </>
  )
}
