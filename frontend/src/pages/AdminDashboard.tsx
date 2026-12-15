import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Greeting from '../components/Greeting'

interface Stats { users: number; premiumUsers: number; artists: number; songs: number; playlists: number; likes: number }

export default function AdminDashboard() {
  const [s, setS] = useState<Stats | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api.get<Stats>('/admin/stats').then(setS).catch((e) => setError(e.message)) }, [])

  const tiles: [string, number | undefined][] = [
    ['Artists', s?.artists], ['Songs', s?.songs], ['Listeners', s?.users],
    ['Premium listeners', s?.premiumUsers], ['Playlists', s?.playlists], ['Likes', s?.likes],
  ]
  return (
    <>
      <Greeting line="Artists publish, listeners discover. You oversee both." />
      {error && <p className="error">{error}</p>}
      <div className="stats">
        {tiles.map(([label, n]) => (
          <div className="card stat" key={label}><span className="muted">{label}</span><strong>{n ?? '–'}</strong></div>
        ))}
      </div>
      <div className="actions">
        <Link className="btn" to="/admin/artists">See what artists are publishing</Link>
        <Link className="btn ghost" to="/admin/users">All accounts</Link>
        <Link className="btn ghost" to="/songs">All songs</Link>
      </div>
    </>
  )
}
