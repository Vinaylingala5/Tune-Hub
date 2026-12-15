package com.example.demo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.PlaylistDto;
import com.example.demo.dto.PlaylistOrder;
import com.example.demo.dto.PlaylistRequest;
import com.example.demo.services.MusicService;

import jakarta.validation.Valid;

/** A user's own playlists (role USER only, enforced in SecurityConfig). */
@RestController
@RequestMapping("/api/playlists")
public class PlaylistController {

	@Autowired MusicService music;
	@Autowired CatalogAccess access;

	@GetMapping
	public List<PlaylistDto> mine(Authentication auth) {
		return music.playlistsOf(access.checkListen(auth));
	}

	@PostMapping
	public ResponseEntity<PlaylistDto> create(@Valid @RequestBody PlaylistRequest req, Authentication auth) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(music.createPlaylist(access.checkListen(auth), req.name(), req.songIds()));
	}

	@PostMapping("/{id}/songs")
	public ResponseEntity<Void> add(@PathVariable int id, @RequestBody Map<String, Integer> body, Authentication auth) {
		Integer songId = body.get("songId");
		if (songId == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "songId is required");
		}
		music.addToPlaylist(access.checkListen(auth), id, songId);
		return ResponseEntity.noContent().build();
	}

	@PutMapping("/{id}")
	public PlaylistDto rename(@PathVariable int id, @Valid @RequestBody PlaylistRequest req, Authentication auth) {
		return music.renamePlaylist(access.checkListen(auth), id, req.name());
	}

	@PutMapping("/{id}/order")
	public PlaylistDto reorder(@PathVariable int id, @Valid @RequestBody PlaylistOrder req, Authentication auth) {
		return music.reorderPlaylist(access.checkListen(auth), id, req.songIds());
	}

	@DeleteMapping("/{id}/songs/{songId}")
	public ResponseEntity<Void> remove(@PathVariable int id, @PathVariable int songId, Authentication auth) {
		music.removeFromPlaylist(access.checkListen(auth), id, songId);
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable int id, Authentication auth) {
		music.deletePlaylist(access.checkListen(auth), id);
		return ResponseEntity.noContent().build();
	}
}
