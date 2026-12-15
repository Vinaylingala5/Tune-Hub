import { useEffect, useState } from 'react'
import { api, type UserRow } from '../api'

const cls = (r: UserRow) => (r.role === 'admin' ? 'badge admin' : r.role === 'artist' ? 'badge artist' : r.premium ? 'badge premium' : 'badge free')
const label = (r: UserRow) => (r.role === 'user' ? (r.premium ? 'Premium' : 'Listener') : r.role)

export default function AdminUsers() {
  const [rows, setRows] = useState<UserRow[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api.get<UserRow[]>('/admin/users').then(setRows).catch((e) => setError(e.message)) }, [])
  if (!rows) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  return (
    <>
      <h1>Accounts</h1>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.email}</td><td><span className={cls(r)}>{label(r)}</span></td></tr>)}</tbody>
        </table>
      </div>
    </>
  )
}
