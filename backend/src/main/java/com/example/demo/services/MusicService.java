package com.example.demo.services;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.*;
import com.example.demo.entities.*;
import com.example.demo.repositories.*;

/** Songs, likes, playlists and the admin/artist views over them. */
@Service
@Transactional
public class MusicService {

	/** extension -> content type served (never trust the client's content type) */
	public static final Map<String, String> AUDIO_TYPES = Map.of(
			"mp3", "audio/mpeg", "wav", "audio/wav", "ogg", "audio/ogg",
			"m4a", "audio/mp4", "aac", "audio/aac", "flac", "audio/flac");

	@Autowired SongRepository songs;
	@Autowired PlaylistRepository playlists;
	@Autowired SongLikeRepository likes;
	@Autowired AlbumRepository albums;
	@Autowired UserRepositories users;
	@Autowired ArtistFollowRepository follows;

	public static final Map<String, String> IMAGE_TYPES = Map.of(
			"jpg", "image/jpeg", "jpeg", "image/jpeg", "png", "image/png", "webp", "image/webp");
	private static final long MAX_COVER_BYTES = 5L * 1024 * 1024;
	private static final int MAX_ALBUM_TRACKS = 40;
	private static final java.util.regex.Pattern COVER_NAME =
			java.util.regex.Pattern.compile("^[0-9a-f\\-]{36}\\.(jpg|jpeg|png|webp)$");

	@Value("${tunehub.upload-dir:./uploads}")
	String uploadDir;

	// ---------- dto helpers ----------
	private class Ctx {
		final Map<Integer, Long> counts = new HashMap<>();
		final Set<Integer> liked;

		Ctx(Users viewer) {
			for (Object[] row : likes.countsPerSong()) {
				counts.put((Integer) row[0], (Long) row[1]);
			}
			liked = viewer == null ? Set.of()
					: likes.findByUserIdOrderByIdDesc(viewer.getId()).stream().map(SongLike::getSongId)
							.collect(Collectors.toSet());
		}

		SongDto dto(Song s) {
			String src = s.getFilePath() != null ? "/api/songs/" + s.getId() + "/audio" : s.getLink();
			Users u = s.getUploader();
			Album a = s.getAlbum();
			String coverFile = a != null ? a.getCoverFile() : s.getCoverFile();   // album cover wins
			return new SongDto(s.getId(), s.getName(), u != null ? u.getName() : s.getArtist(),
					u != null ? u.getId() : null, s.getGenre(), src,
					coverFile == null ? null : "/api/covers/" + coverFile,
					a != null ? a.getId() : null, a != null ? a.getTitle() : null,
					counts.getOrDefault(s.getId(), 0L), liked.contains(s.getId()), s.getCreatedAt());
		}

		List<SongDto> dtos(Collection<Song> list) {
			return list.stream().map(this::dto).toList();
		}
	}

	private static ResponseStatusException err(HttpStatus st, String msg) {
		return new ResponseStatusException(st, msg);
	}

	private Song song(int id) {
		return songs.findById(id).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Song not found"));
	}

	// ---------- songs ----------
	public List<SongDto> allSongs(Users viewer) {
		return new Ctx(viewer).dtos(songs.findAll(Sort.by(Sort.Direction.DESC, "id")));
	}

	public List<SongDto> songsOf(Users artist) {
		return new Ctx(artist).dtos(songs.findByUploaderIdOrderByIdDesc(artist.getId()));
	}

	/** A single song, optionally with its own cover. */
	public SongDto addSong(Users artist, String name, String genre, String link, MultipartFile file,
			MultipartFile cover) throws IOException {
		if (name == null || name.isBlank()) {
			throw err(HttpStatus.BAD_REQUEST, "Name is required");
		}
		boolean hasFile = file != null && !file.isEmpty();
		boolean hasLink = link != null && !link.isBlank();
		if (!hasFile && !hasLink) {
			throw err(HttpStatus.BAD_REQUEST, "Upload an audio file or provide a link");
		}
		if (hasFile) {
			checkAudio(file);
		}
		if (hasLink && !link.trim().matches("(?i)^https?://\\S+$")) {
			throw err(HttpStatus.BAD_REQUEST, "Link must start with http:// or https://");
		}
		checkCover(cover);

		List<Path> written = new ArrayList<>();
		try {
			Song s = new Song();
			s.setName(name.trim());
			s.setGenre(blankToNull(genre));
			s.setArtist(artist.getName());
			s.setUploader(artist);
			s.setCreatedAt(LocalDateTime.now());
			if (hasFile) {
				s.setFilePath(storeAudio(file, written));
			} else {
				s.setLink(link.trim());
			}
			s.setCoverFile(storeCover(cover, written));
			return new Ctx(artist).dto(songs.save(s));
		} catch (IOException | RuntimeException e) {
			cleanup(written);
			throw e;
		}
	}

	/** An album: one cover shared by all of its tracks. */
	public AlbumDto addAlbum(Users artist, String title, String genre, MultipartFile cover,
			List<MultipartFile> files, List<String> names) throws IOException {
		if (title == null || title.isBlank()) {
			throw err(HttpStatus.BAD_REQUEST, "Album title is required");
		}
		List<MultipartFile> tracks = files == null ? List.of() : files.stream().filter(f -> !f.isEmpty()).toList();
		if (tracks.isEmpty()) {
			throw err(HttpStatus.BAD_REQUEST, "Add at least one track");
		}
		if (tracks.size() > MAX_ALBUM_TRACKS) {
			throw err(HttpStatus.BAD_REQUEST, "An album can have at most " + MAX_ALBUM_TRACKS + " tracks");
		}
		tracks.forEach(this::checkAudio);   // validate everything before writing anything
		checkCover(cover);

		List<Path> written = new ArrayList<>();
		try {
			Album a = new Album();
			a.setTitle(title.trim());
			a.setArtist(artist);
			a.setCreatedAt(LocalDateTime.now());
			a.setCoverFile(storeCover(cover, written));
			a = albums.save(a);
			for (int i = 0; i < tracks.size(); i++) {
				MultipartFile f = tracks.get(i);
				String given = names != null && i < names.size() ? names.get(i) : null;
				Song s = new Song();
				s.setName(given != null && !given.isBlank() ? given.trim() : titleFromFilename(f.getOriginalFilename()));
				s.setGenre(blankToNull(genre));
				s.setArtist(artist.getName());
				s.setUploader(artist);
				s.setAlbum(a);
				s.setCreatedAt(LocalDateTime.now());
				s.setFilePath(storeAudio(f, written));
				songs.save(s);
			}
			return albumDto(a);
		} catch (IOException | RuntimeException e) {
			cleanup(written);
			throw e;
		}
	}

	public void deleteSong(int id, Users actor) throws IOException {
		Song s = song(id);
		requireOwnerOrAdmin(s.getUploader(), actor, "You can only delete your own songs");
		removeSong(s);
		Album a = s.getAlbum();
		if (a != null && songs.countByAlbumId(a.getId()) == 0) {   // last track gone -> album gone
			removeAlbumRow(a);
		}
	}

	public void deleteAlbum(int id, Users actor) throws IOException {
		Album a = albums.findById(id).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Album not found"));
		requireOwnerOrAdmin(a.getArtist(), actor, "You can only delete your own albums");
		for (Song s : songs.findByAlbumIdOrderByIdAsc(id)) {
			removeSong(s);
		}
		removeAlbumRow(a);
	}

	private void requireOwnerOrAdmin(Users owner, Users actor, String msg) {
		boolean mine = owner != null && owner.getId() == actor.getId();
		if (!mine && !"admin".equals(actor.getRole())) {
			throw err(HttpStatus.FORBIDDEN, msg);
		}
	}

	private void removeSong(Song s) throws IOException {
		likes.deleteBySongId(s.getId());
		for (Playlist p : playlists.findBySongsId(s.getId())) {
			p.getSongs().removeIf(x -> x.getId() == s.getId());
		}
		songs.delete(s);
		songs.flush();
		deleteQuietly(dir(), s.getFilePath());
		deleteQuietly(coverDir(), s.getCoverFile());
	}

	private void removeAlbumRow(Album a) {
		albums.delete(a);
		deleteQuietly(coverDir(), a.getCoverFile());
	}

	/** Every album on the platform, newest first (listener/admin browsing). */
	public List<AlbumDto> allAlbums() {
		return albums.findAll(Sort.by(Sort.Direction.DESC, "id")).stream().map(this::albumDto).toList();
	}

	public AlbumDetail albumDetail(int id, Users viewer) {
		Album a = albums.findById(id).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Album not found"));
		return new AlbumDetail(albumDto(a), new Ctx(viewer).dtos(songs.findByAlbumIdOrderByIdAsc(id)));
	}

	public List<AlbumDto> albumsOf(Users artist) {
		return albums.findByArtistIdOrderByIdDesc(artist.getId()).stream().map(this::albumDto).toList();
	}

	private AlbumDto albumDto(Album a) {
		return new AlbumDto(a.getId(), a.getTitle(), a.getArtist() != null ? a.getArtist().getName() : null,
				a.getCoverFile() == null ? null : "/api/covers/" + a.getCoverFile(),
				(int) songs.countByAlbumId(a.getId()), a.getCreatedAt());
	}

	/** Audio file for a song, or 404 if it's a link-only song. */
	public Resource audio(int id) {
		Song s = song(id);
		if (s.getFilePath() == null) {
			throw err(HttpStatus.NOT_FOUND, "No uploaded audio for this song");
		}
		Path p = dir().resolve(s.getFilePath());
		if (!Files.exists(p)) {
			throw err(HttpStatus.NOT_FOUND, "Audio file is missing");
		}
		return new PathResource(p);
	}

	public String contentType(int id) {
		return AUDIO_TYPES.getOrDefault(extension(song(id).getFilePath()), "application/octet-stream");
	}

	// ---------- likes ----------
	public List<SongDto> likedSongs(Users user) {
		Ctx c = new Ctx(user);
		List<Song> list = likes.findByUserIdOrderByIdDesc(user.getId()).stream()
				.map(l -> songs.findById(l.getSongId()).orElse(null)).filter(Objects::nonNull).toList();
		return c.dtos(list);
	}

	public void like(Users user, int songId) {
		song(songId);
		if (!likes.existsByUserIdAndSongId(user.getId(), songId)) {
			likes.save(new SongLike(user.getId(), songId));
		}
	}

	public void unlike(Users user, int songId) {
		likes.deleteByUserIdAndSongId(user.getId(), songId);
	}

	// ---------- playlists (owned by a user) ----------
	public List<PlaylistDto> playlistsOf(Users user) {
		Ctx c = new Ctx(user);
		return playlists.findByOwnerIdOrderByIdDesc(user.getId()).stream()
				.map(p -> new PlaylistDto(p.getId(), p.getName(), c.dtos(p.getSongs()))).toList();
	}

	public PlaylistDto createPlaylist(Users user, String name, List<Integer> songIds) {
		Playlist p = new Playlist();
		p.setName(name.trim());
		p.setOwner(user);
		if (songIds != null) {
			p.setSongs(new ArrayList<>(songs.findAllById(songIds)));
		}
		p = playlists.save(p);
		return new PlaylistDto(p.getId(), p.getName(), new Ctx(user).dtos(p.getSongs()));
	}

	private Playlist owned(Users user, int playlistId) {
		Playlist p = playlists.findById(playlistId).orElseThrow(() -> err(HttpStatus.NOT_FOUND, "Playlist not found"));
		if (p.getOwner() == null || p.getOwner().getId() != user.getId()) {
			throw err(HttpStatus.FORBIDDEN, "Not your playlist");
		}
		return p;
	}

	public void addToPlaylist(Users user, int playlistId, int songId) {
		Playlist p = owned(user, playlistId);
		Song s = song(songId);
		if (p.getSongs().stream().noneMatch(x -> x.getId() == songId)) {
			p.getSongs().add(s);
		}
	}

	public void removeFromPlaylist(Users user, int playlistId, int songId) {
		owned(user, playlistId).getSongs().removeIf(x -> x.getId() == songId);
	}

	public PlaylistDto renamePlaylist(Users user, int playlistId, String name) {
		Playlist p = owned(user, playlistId);
		p.setName(name.trim());
		return new PlaylistDto(p.getId(), p.getName(), new Ctx(user).dtos(p.getSongs()));
	}

	/** Set the song order; the ids must be exactly the playlist's current songs. */
	public PlaylistDto reorderPlaylist(Users user, int playlistId, List<Integer> order) {
		Playlist p = owned(user, playlistId);
		Map<Integer, Song> byId = new LinkedHashMap<>();
		p.getSongs().forEach(s -> byId.put(s.getId(), s));
		if (order.size() != byId.size() || !byId.keySet().equals(new HashSet<>(order))) {
			throw err(HttpStatus.BAD_REQUEST, "Order must list each song of the playlist exactly once");
		}
		List<Song> sorted = order.stream().map(byId::get).toList();
		p.getSongs().clear();
		p.getSongs().addAll(sorted);
		return new PlaylistDto(p.getId(), p.getName(), new Ctx(user).dtos(p.getSongs()));
	}

	// ---------- artist pages and following ----------
	private Users artistUser(int id) {
		Users a = users.findById(id).orElse(null);
		if (a == null || !"artist".equals(a.getRole())) {
			throw err(HttpStatus.NOT_FOUND, "Artist not found");
		}
		return a;
	}

	public ArtistProfile artistProfile(int id, Users viewer) {
		Users a = artistUser(id);
		List<SongDto> list = new Ctx(viewer).dtos(songs.findByUploaderIdOrderByIdDesc(id));
		return new ArtistProfile(a.getId(), a.getName(), follows.countByArtistId(id),
				follows.existsByUserIdAndArtistId(viewer.getId(), id),
				list.stream().mapToLong(SongDto::likes).sum(), albumsOf(a), list);
	}

	public void follow(Users user, int artistId) {
		artistUser(artistId);
		if (!follows.existsByUserIdAndArtistId(user.getId(), artistId)) {
			follows.save(new ArtistFollow(user.getId(), artistId));
		}
	}

	public void unfollow(Users user, int artistId) {
		follows.deleteByUserIdAndArtistId(user.getId(), artistId);
	}

	public FollowingFeed followingFeed(Users user) {
		List<Users> artists = follows.findByUserIdOrderByIdDesc(user.getId()).stream()
				.map(f -> users.findById(f.getArtistId()).orElse(null)).filter(Objects::nonNull).toList();
		Ctx c = new Ctx(user);
		List<Song> latest = artists.stream().flatMap(a -> songs.findByUploaderIdOrderByIdDesc(a.getId()).stream())
				.sorted(Comparator.comparingInt(Song::getId).reversed()).limit(20).toList();
		List<ArtistCard> cards = artists.stream()
				.map(a -> new ArtistCard(a.getId(), a.getName(), songs.findByUploaderIdOrderByIdDesc(a.getId()).size()))
				.toList();
		return new FollowingFeed(cards, c.dtos(latest));
	}

	public void deletePlaylist(Users user, int playlistId) {
		playlists.delete(owned(user, playlistId));
	}

	// ---------- admin ----------
	public Map<String, Long> stats() {
		long totalLikes = likes.count();
		Map<String, Long> m = new LinkedHashMap<>();
		m.put("users", users.countByRole("user"));
		m.put("premiumUsers", users.countPremium());
		m.put("artists", users.countByRole("artist"));
		m.put("songs", songs.count());
		m.put("playlists", playlists.count());
		m.put("likes", totalLikes);
		return m;
	}

	public List<ArtistSummary> artists() {
		Ctx c = new Ctx(null);
		return users.findByRoleOrderByIdDesc("artist").stream().map(a -> {
			List<SongDto> list = c.dtos(songs.findByUploaderIdOrderByIdDesc(a.getId()));
			return new ArtistSummary(a.getId(), a.getName(), a.getEmail(),
					list.stream().mapToLong(SongDto::likes).sum(), list);
		}).toList();
	}

	public List<UserRow> allAccounts() {
		return users.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
				.map(u -> new UserRow(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isPremium())).toList();
	}

	// ---------- files ----------
	private Path dir() {
		return Paths.get(uploadDir).toAbsolutePath().normalize();
	}

	private Path coverDir() {
		return dir().resolve("covers");
	}

	private void checkAudio(MultipartFile f) {
		if (!AUDIO_TYPES.containsKey(extension(f.getOriginalFilename()))) {
			throw err(HttpStatus.BAD_REQUEST, "Unsupported audio format (use mp3, wav, ogg, m4a, aac or flac)");
		}
	}

	private void checkCover(MultipartFile c) {
		if (c == null || c.isEmpty()) {
			return;
		}
		if (!IMAGE_TYPES.containsKey(extension(c.getOriginalFilename()))) {
			throw err(HttpStatus.BAD_REQUEST, "Cover must be a jpg, png or webp image");
		}
		if (c.getSize() > MAX_COVER_BYTES) {
			throw err(HttpStatus.BAD_REQUEST, "Cover image is too large (max 5 MB)");
		}
	}

	private String storeAudio(MultipartFile f, List<Path> written) throws IOException {
		Files.createDirectories(dir());
		String name = UUID.randomUUID() + "." + extension(f.getOriginalFilename());
		Path target = dir().resolve(name);
		try (var in = f.getInputStream()) {
			Files.copy(in, target);
		}
		written.add(target);
		return name;
	}

	private String storeCover(MultipartFile c, List<Path> written) throws IOException {
		if (c == null || c.isEmpty()) {
			return null;
		}
		Files.createDirectories(coverDir());
		String name = UUID.randomUUID() + "." + extension(c.getOriginalFilename());
		Path target = coverDir().resolve(name);
		try (var in = c.getInputStream()) {
			Files.copy(in, target);
		}
		written.add(target);
		return name;
	}

	private void cleanup(List<Path> written) {
		for (Path p : written) {
			try { Files.deleteIfExists(p); } catch (IOException ignored) { /* best effort */ }
		}
	}

	private void deleteQuietly(Path folder, String file) {
		if (file == null) {
			return;
		}
		try { Files.deleteIfExists(folder.resolve(file)); } catch (IOException ignored) { /* best effort */ }
	}

	/** Cover image by stored name (names are random UUIDs; anything else is rejected). */
	public Resource cover(String file) {
		if (!COVER_NAME.matcher(file).matches()) {
			throw err(HttpStatus.NOT_FOUND, "Cover not found");
		}
		Path p = coverDir().resolve(file);
		if (!Files.exists(p)) {
			throw err(HttpStatus.NOT_FOUND, "Cover not found");
		}
		return new PathResource(p);
	}

	public String coverType(String file) {
		return IMAGE_TYPES.getOrDefault(extension(file), "application/octet-stream");
	}

	private static String blankToNull(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}

	private static String titleFromFilename(String name) {
		if (name == null || name.isBlank()) {
			return "Untitled";
		}
		String base = name.contains(".") ? name.substring(0, name.lastIndexOf('.')) : name;
		return base.replace('_', ' ').trim();
	}

	private static String extension(String filename) {
		if (filename == null || !filename.contains(".")) {
			return "";
		}
		return filename.substring(filename.lastIndexOf('.') + 1).toLowerCase();
	}
}
