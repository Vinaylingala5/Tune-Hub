export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function csrfToken(): string {
  const m = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)
  return m ? decodeURIComponent(m[1]) : ''
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') headers['X-XSRF-TOKEN'] = csrfToken()

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })
  if (res.status === 204) return undefined as T
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) throw new ApiError(res.status, data?.message ?? `Request failed (${res.status})`)
  return data as T
}

export const api = {
  get: <T>(p: string) => request<T>('GET', p),
  post: <T>(p: string, b?: unknown) => request<T>('POST', p, b ?? {}),
  put: <T>(p: string, b?: unknown) => request<T>('PUT', p, b ?? {}),
  del: <T = void>(p: string) => request<T>('DELETE', p),
}

export type Role = 'admin' | 'artist' | 'user'
export interface User { id: number; name: string; email: string; role: Role; premium: boolean }
export interface Song {
  id: number; name: string; artist: string; artistId: number | null; genre: string | null
  src: string; cover: string | null; albumId: number | null; album: string | null; likes: number; liked: boolean; createdAt: string | null
}
export interface Album { id: number; title: string; artist: string | null; cover: string | null; tracks: number; createdAt: string | null }
export interface AlbumDetail { album: Album; songs: Song[] }
export interface Playlist { id: number; name: string; songs: Song[] }
export interface ArtistSummary { id: number; name: string; email: string; totalLikes: number; songs: Song[] }
export interface UserRow { id: number; name: string; email: string; role: Role; premium: boolean }
export interface ArtistProfile {
  id: number; name: string; followers: number; following: boolean; totalLikes: number; albums: Album[]; songs: Song[]
}
export interface ArtistCard { id: number; name: string; songs: number }
export interface FollowingFeed { artists: ArtistCard[]; songs: Song[] }
