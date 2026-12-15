package com.example.demo.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.demo.dto.ArtistProfile;
import com.example.demo.dto.FollowingFeed;
import com.example.demo.services.MusicService;

/** Public artist pages for listeners/admins, and following (listeners only, enforced in SecurityConfig). */
@RestController
@RequestMapping("/api/artists")
public class ArtistPageController {

	@Autowired MusicService music;
	@Autowired CatalogAccess access;

	@GetMapping("/following")
	public FollowingFeed following(Authentication auth) {
		return music.followingFeed(access.checkListen(auth));
	}

	@GetMapping("/{id}")
	public ArtistProfile profile(@PathVariable int id, Authentication auth) {
		return music.artistProfile(id, access.checkListen(auth));
	}

	@PostMapping("/{id}/follow")
	public ResponseEntity<Void> follow(@PathVariable int id, Authentication auth) {
		music.follow(access.current(auth), id);
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/{id}/follow")
	public ResponseEntity<Void> unfollow(@PathVariable int id, Authentication auth) {
		music.unfollow(access.current(auth), id);
		return ResponseEntity.noContent().build();
	}
}
