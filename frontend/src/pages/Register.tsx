import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'

export default function Register() {
  const { register, login } = useAuth()
  const [f, setF] = useState({ name: '', email: '', password: '', gender: 'male', address: '', role: 'user' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(f)
      await login(f.email, f.password)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <form className="card" onSubmit={submit}>
        <div className="wordmark" aria-label="TuneHub">Tune<span>Hub</span></div>
        <h1>Create your account</h1>
        {error && <p className="error">{error}</p>}
        <div className="role-pick">
          <label className={f.role === 'user' ? 'on' : ''}><input type="radio" name="role" checked={f.role === 'user'} onChange={() => setF({ ...f, role: 'user' })} />
            <b>Listener</b><span>Discover songs, like them, build playlists</span></label>
          <label className={f.role === 'artist' ? 'on' : ''}><input type="radio" name="role" checked={f.role === 'artist'} onChange={() => setF({ ...f, role: 'artist' })} />
            <b>Artist</b><span>Upload and publish your music</span></label>
        </div>
        <label>Name<input value={f.name} onChange={set('name')} required /></label>
        <label>Email<input type="email" value={f.email} onChange={set('email')} required /></label>
        <label>Password<input type="password" minLength={8} value={f.password} onChange={set('password')} required /></label>
        <label>Gender
          <select value={f.gender} onChange={set('gender')}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="others">Others</option>
          </select>
        </label>
        <label>Address<input value={f.address} onChange={set('address')} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
        <p className="muted">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  )
}
