package com.example.demo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.demo.dto.SongDto;
import com.example.demo.services.MusicService;

/** The artist's own catalogue (role ARTIST only). */
@RestController
@RequestMapping("/api/artist")
public class ArtistController {

	@Autowired MusicService music;
	@Autowired CatalogAccess access;

	@GetMapping("/songs")
	public Map<String, Object> mySongs(Authentication auth) {
		List<SongDto> songs = music.songsOf(access.current(auth));
		return Map.of("songs", songs, "albums", music.albumsOf(access.current(auth)),
				"totalLikes", songs.stream().mapToLong(SongDto::likes).sum());
	}
}
