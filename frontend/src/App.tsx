import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import type { Role } from './api'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Songs from './pages/Songs'
import Playlists from './pages/Playlists'
import Liked from './pages/Liked'
import AlbumPage from './pages/AlbumPage'
import ArtistPage from './pages/ArtistPage'
import ArtistHome from './pages/ArtistHome'
import AdminArtists from './pages/AdminArtists'
import AdminUsers from './pages/AdminUsers'
import Pay from './pages/Pay'
import AdminDashboard from './pages/AdminDashboard'
import { homePath } from './roles'

function RequireAuth({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="center muted">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user)} replace />
  return <Outlet />
}

export default function App() {
  const { user, loading } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homePath(user)} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={homePath(user)} replace /> : <Register />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route element={<RequireAuth roles={['user', 'admin']} />}>
            <Route path="/songs" element={<Songs />} />
            <Route path="/albums/:id" element={<AlbumPage />} />
            <Route path="/artists/:id" element={<ArtistPage />} />
          </Route>
          <Route element={<RequireAuth roles={['user']} />}>
            <Route path="/liked" element={<Liked />} />
            <Route path="/playlists" element={<Playlists />} />
            <Route path="/pay" element={<Pay />} />
          </Route>
          <Route element={<RequireAuth roles={['artist']} />}>
            <Route path="/artist" element={<ArtistHome />} />
          </Route>
          <Route element={<RequireAuth roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/artists" element={<AdminArtists />} />
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={loading ? null : <Navigate to={user ? homePath(user) : '/login'} replace />} />
    </Routes>
  )
}
