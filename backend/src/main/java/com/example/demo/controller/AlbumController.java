package com.example.demo.controller;

import java.io.IOException;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.example.demo.dto.AlbumDto;
import com.example.demo.services.MusicService;

@RestController
@RequestMapping("/api")
public class AlbumController {

	@Autowired MusicService music;
	@Autowired CatalogAccess access;

	/** Artists publish an album: shared cover + many tracks (files[] with optional names[]). */
	@PostMapping(value = "/albums", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<AlbumDto> create(@RequestParam String title, @RequestParam(required = false) String genre,
			@RequestParam(required = false) MultipartFile cover, @RequestParam("files") List<MultipartFile> files,
			jakarta.servlet.http.HttpServletRequest request, Authentication auth) throws IOException {
		// raw values: Spring would split a single "Hello, World" title on the comma
		String[] raw = request.getParameterValues("names");
		List<String> names = raw == null ? List.of() : java.util.Arrays.asList(raw);
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(music.addAlbum(access.current(auth), title, genre, cover, files, names));
	}

	@GetMapping("/albums")
	public List<AlbumDto> list(Authentication auth) {
		access.checkListen(auth);
		return music.allAlbums();
	}

	@GetMapping("/albums/{id}")
	public com.example.demo.dto.AlbumDetail detail(@PathVariable int id, Authentication auth) {
		return music.albumDetail(id, access.checkListen(auth));
	}

	@DeleteMapping("/albums/{id}")
	public ResponseEntity<Void> delete(@PathVariable int id, Authentication auth) throws IOException {
		music.deleteAlbum(id, access.current(auth));
		return ResponseEntity.noContent().build();
	}

	/** Cover images (any logged-in account; no premium gate on artwork). */
	@GetMapping("/covers/{file}")
	public ResponseEntity<Resource> cover(@PathVariable String file) {
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(music.coverType(file)))
				.cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(7)).cachePrivate())
				.body(music.cover(file));
	}
}
