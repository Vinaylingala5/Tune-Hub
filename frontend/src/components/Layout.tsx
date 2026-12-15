import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { usePlayer } from '../player'
import { homePath, roleBadge } from '../roles'
import { useCoverTheme } from '../theme'
import Icon from './Icon'
import NowPlaying from './NowPlaying'
import PlayerBar from './PlayerBar'

type Item = { to: string; label: string; icon: Parameters<typeof Icon>[0]['name']; end?: boolean }

function groups(role: string, premium: boolean): { title: string; items: Item[] }[] {
  if (role === 'admin') return [
    { title: 'Manage', items: [
      { to: '/admin', label: 'Dashboard', icon: 'grid', end: true },
      { to: '/admin/artists', label: 'Artists', icon: 'mic' },
      { to: '/admin/users', label: 'Accounts', icon: 'users' },
    ] },
    { title: 'Library', items: [{ to: '/songs', label: 'All songs', icon: 'music' }] },
  ]
  if (role === 'artist') return [{ title: 'Studio', items: [{ to: '/artist', label: 'My music', icon: 'music' }] }]
  const g = [{ title: 'Library', items: [
    { to: '/songs', label: 'Home', icon: 'home' },
    { to: '/liked', label: 'Liked', icon: 'heart' },
    { to: '/playlists', label: 'Playlists', icon: 'list' },
  ] as Item[] }]
  if (!premium) g.push({ title: 'Upgrade', items: [{ to: '/pay', label: 'Go premium', icon: 'star' }] })
  return g
}

export default function Layout() {
  const { user, logout } = useAuth()
  const player = usePlayer()
  const nav = useNavigate()
  const loc = useLocation()
  const [params] = useSearchParams()
  useCoverTheme(player.song?.cover)
  const onHome = loc.pathname === '/songs'
  const urlQ = params.get('q') ?? ''
  // keep what the user types in local state (a URL-controlled input drops fast keystrokes), mirror it to the URL
  const [text, setText] = useState(urlQ)
  useEffect(() => { if (!onHome) setText('') }, [onHome]) // clear when leaving Home; never overwrite while typing
  if (!user) return null
  const badge = roleBadge(user)
  const canSearch = user.role === 'user' || user.role === 'admin'
  const search = (v: string) => { setText(v); nav(v ? `/songs?q=${encodeURIComponent(v)}` : '/songs', { replace: onHome }) }

  return (
    <div className={`shell${player.song ? ' has-player' : ''}`} data-role={user.role}>
      <aside className="sidebar">
        <NavLink to={homePath(user)} className="brand"><span className="word">Tune<em>Hub</em></span></NavLink>
        <nav aria-label="Main">
          {groups(user.role, user.premium).map((g) => (
            <div className="nav-group" key={g.title}>
              <span className="nav-title">{g.title}</span>
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.end ?? true} className="nav-item"><Icon name={i.icon} /> {i.label}</NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          {canSearch ? (
            <label className="searchbox">
              <input type="search" placeholder="What do you want to play?" value={text} onChange={(e) => search(e.target.value)} aria-label="Search" />
              <Icon name="search" size={18} />
            </label>
          ) : <span />}
          <div className="who">
            <div className="avatar-sm" aria-hidden>{user.name.trim().charAt(0).toUpperCase()}</div>
            <div className="who-text">
              <span>{user.name}</span>
              <span className={badge.cls}>{badge.label}</span>
            </div>
            <button className="btn ghost" onClick={async () => { await logout(); nav('/login') }}>Log out</button>
          </div>
        </header>
        <div className="content">
          <main className="page"><Outlet /></main>
          <NowPlaying />
        </div>
      </div>
      <PlayerBar />
    </div>
  )
}
