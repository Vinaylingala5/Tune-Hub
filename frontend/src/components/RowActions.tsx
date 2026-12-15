import type { Playlist, Song } from '../api'
import { usePlayer } from '../player'

interface Props {
  song: Song
  lists: Playlist[]
  onLike: (s: Song) => void
  onAdd: (s: Song, playlistId: number) => void
}

/** Listener controls shown on every song row: ♥ like and "+ Playlist". */
export default function RowActions({ song, lists, onLike, onAdd }: Props) {
  const player = usePlayer()
  return (
    <>
      <button className="btn ghost tiny" title="Play next" onClick={() => player.playNext(song)}>Play next</button>
      <button className="btn ghost tiny" title="Add to queue" onClick={() => player.addToQueue(song)}>+ Queue</button>
      <button className={`heart${song.liked ? ' on' : ''}`} title={song.liked ? 'Unlike' : 'Like'} onClick={() => onLike(song)}>♥</button>
      <select value="" onChange={(e) => onAdd(song, Number(e.target.value))} aria-label="Add to playlist">
        <option value="">{lists.length ? '+ Playlist' : 'No playlists'}</option>
        {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </>
  )
}
