package com.example.demo.controller;

import java.io.IOException;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.example.demo.dto.SongDto;
import com.example.demo.services.MusicService;

@RestController
@RequestMapping("/api/songs")
public class SongController {

	@Autowired MusicService music;
	@Autowired CatalogAccess access;

	/** Everything on the platform, from every artist. */
	@GetMapping
	public List<SongDto> list(Authentication auth) {
		return music.allSongs(access.checkListen(auth));
	}

	@GetMapping("/liked")
	public List<SongDto> liked(Authentication auth) {
		return music.likedSongs(access.current(auth));
	}

	/** Artists upload an audio file (multipart) or give a link. */
	@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<SongDto> upload(@RequestParam String name, @RequestParam(required = false) String genre,
			@RequestParam(required = false) String link, @RequestParam(required = false) MultipartFile file,
			@RequestParam(required = false) MultipartFile cover, Authentication auth) throws IOException {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(music.addSong(access.current(auth), name, genre, link, file, cover));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable int id, Authentication auth) throws IOException {
		music.deleteSong(id, access.current(auth));
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/{id}/like")
	public ResponseEntity<Void> like(@PathVariable int id, Authentication auth) {
		music.like(access.current(auth), id);
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/{id}/like")
	public ResponseEntity<Void> unlike(@PathVariable int id, Authentication auth) {
		music.unlike(access.current(auth), id);
		return ResponseEntity.noContent().build();
	}

	/** Streams an uploaded file; Spring answers Range requests so seeking works. */
	@GetMapping("/{id}/audio")
	public ResponseEntity<Resource> audio(@PathVariable int id, Authentication auth) {
		access.checkListen(auth);
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(music.contentType(id))).body(music.audio(id));
	}
}
