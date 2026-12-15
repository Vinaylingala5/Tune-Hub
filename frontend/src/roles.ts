import type { Role, User } from './api'

/** Where each role lands after login. */
export const homePath = (u: User) => (u.role === 'admin' ? '/admin' : u.role === 'artist' ? '/artist' : '/songs')

export function roleBadge(u: User): { label: string; cls: string } {
  if (u.role === 'admin') return { label: 'Admin', cls: 'badge admin' }
  if (u.role === 'artist') return { label: 'Artist', cls: 'badge artist' }
  return u.premium ? { label: 'Premium', cls: 'badge premium' } : { label: 'Listener', cls: 'badge free' }
}

export const roleTitle: Record<Role, string> = { admin: 'Admin', artist: 'Artist', user: 'Listener' }
