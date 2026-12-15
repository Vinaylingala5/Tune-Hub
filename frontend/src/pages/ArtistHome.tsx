import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, type Album, type Song } from '../api'
import Cover from '../components/Cover'
import Greeting from '../components/Greeting'
import CoverPicker from '../components/CoverPicker'
import SongTable from '../components/SongTable'

interface Mine { songs: Song[]; albums: Album[]; totalLikes: number }
interface Track { file: File; name: string }

const stem = (n: string) => n.replace(/\.[^.]+$/, '').replace(/_/g, ' ')

export default function ArtistHome() {
  const [mine, setMine] = useState<Mine | null>(null)
  const [mode, setMode] = useState<'single' | 'album'>('single')
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)

  // shared
  const [genre, setGenre] = useState('')
  const [cover, setCover] = useState<File | null>(null)
  // single
  const [name, setName] = useState('')
  const [link, setLink] = useState('')
  const [file, setFile] = useState<File | null>(null)
  // album
  const [title, setTitle] = useState('')
  const [tracks, setTracks] = useState<Track[]>([])

  const load = useCallback(() => { api.get<Mine>('/artist/songs').then(setMine).catch((e) => setError(e.message)) }, [])
  useEffect(load, [load])

  function reset(form: HTMLFormElement) {
    setName(''); setLink(''); setFile(null); setTitle(''); setTracks([]); setGenre(''); setCover(null)
    form.reset()
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget   // React clears currentTarget after the first await
    setError(''); setOk('')
    const fd = new FormData()
    if (genre) fd.append('genre', genre)
    if (cover) fd.append('cover', cover)

    if (mode === 'single') {
      if (!file && !link.trim()) { setError('Choose an audio file or paste a link'); return }
      fd.append('name', name)
      if (file) fd.append('file', file); else fd.append('link', link)
    } else {
      if (tracks.length === 0) { setError('Add at least one track'); return }
      fd.append('title', title)
      tracks.forEach((t) => { fd.append('files', t.file); fd.append('names', t.name) })
    }
    setBusy(true)
    try {
      await api.post(mode === 'single' ? '/songs' : '/albums', fd)
      setOk(mode === 'single' ? `Published “${name}”` : `Published album “${title}” with ${tracks.length} track${tracks.length === 1 ? '' : 's'}`)
      reset(form)
      load()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  function addTracks(list: FileList | null) {
    if (!list) return
    // copy now: the input is cleared right after, which empties the live FileList
    const added = [...list].map((f) => ({ file: f, name: stem(f.name) }))
    setTracks((cur) => [...cur, ...added])
  }

  async function removeSong(s: Song) {
    if (!confirm(`Delete “${s.name}”? Listeners will lose it from their likes and playlists.`)) return
    try { await api.del(`/songs/${s.id}`); load() } catch (e) { setError((e as Error).message) }
  }
  async function removeAlbum(a: Album) {
    if (!confirm(`Delete album “${a.title}” and all ${a.tracks} of its tracks?`)) return
    try { await api.del(`/albums/${a.id}`); load() } catch (e) { setError((e as Error).message) }
  }

  return (
    <>
      <Greeting />
      <div className="stats">
        <div className="card stat"><span className="muted">Songs published</span><strong>{mine?.songs.length ?? '–'}</strong></div>
        <div className="card stat"><span className="muted">Albums</span><strong>{mine?.albums.length ?? '–'}</strong></div>
        <div className="card stat"><span className="muted">Total likes</span><strong>{mine?.totalLikes ?? '–'}</strong></div>
      </div>

      <form className="card upload" onSubmit={submit}>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'single'} className={mode === 'single' ? 'on' : ''} onClick={() => setMode('single')}>Single</button>
          <button type="button" role="tab" aria-selected={mode === 'album'} className={mode === 'album' ? 'on' : ''} onClick={() => setMode('album')}>Album</button>
        </div>
        {error && <p className="error">{error}</p>}
        {ok && <p className="success">{ok}</p>}

        {mode === 'single' ? (
          <>
            <CoverPicker label="Song cover" file={cover} onChange={setCover} />
            <label>Title<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
            <label>Genre<input value={genre} onChange={(e) => setGenre(e.target.value)} /></label>
            <label>Audio file (mp3, wav, ogg, m4a, aac, flac — max 25 MB)
              <input type="file" accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <label>…or an audio link<input type="url" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} disabled={!!file} /></label>
          </>
        ) : (
          <>
            <CoverPicker label="Album cover (shown on every track)" file={cover} onChange={setCover} />
            <label>Album title<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
            <label>Genre<input value={genre} onChange={(e) => setGenre(e.target.value)} /></label>
            <label>Add tracks (select several at once)
              <input type="file" multiple accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/*"
                onChange={(e) => { addTracks(e.target.files); e.target.value = '' }} />
            </label>
            {tracks.length > 0 && (
              <ol className="tracklist">
                {tracks.map((t, i) => (
                  <li key={`${t.file.name}-${i}`}>
                    <span className="muted small">{i + 1}</span>
                    <input value={t.name} aria-label={`Title of track ${i + 1}`}
                      onChange={(e) => setTracks((cur) => cur.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                    <button type="button" className="btn ghost danger" onClick={() => setTracks((cur) => cur.filter((_, j) => j !== i))}>✕</button>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
        <button className="btn" disabled={busy}>{busy ? 'Uploading…' : mode === 'single' ? 'Publish song' : 'Publish album'}</button>
      </form>

      {mine && mine.albums.length > 0 && (
        <>
          <h2 className="section">Albums</h2>
          <div className="albums">
            {mine.albums.map((a) => (
              <div className="album-card" key={a.id}>
                <Cover src={a.cover} size={150} />
                <strong>{a.title}</strong>
                <span className="muted small">{a.tracks} track{a.tracks === 1 ? '' : 's'}</span>
                <button className="btn ghost danger" onClick={() => removeAlbum(a)}>Delete album</button>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="section">All your songs</h2>
      <SongTable
        songs={mine?.songs ?? []}
        showLikes
        empty="You haven't published anything yet."
        actions={(s) => <button className="btn ghost danger" onClick={() => removeSong(s)}>Delete</button>}
      />
    </>
  )
}
