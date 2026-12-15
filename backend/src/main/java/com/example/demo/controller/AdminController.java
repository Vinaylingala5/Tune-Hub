package com.example.demo.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.example.demo.dto.ArtistSummary;
import com.example.demo.dto.UserRow;
import com.example.demo.services.MusicService;

/** Admin-only (SecurityConfig: /api/admin/** needs ROLE_ADMIN). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

	@Autowired MusicService music;

	@GetMapping("/stats")
	public Map<String, Long> stats() {
		return music.stats();
	}

	/** Every artist with their uploads and the likes those earned. */
	@GetMapping("/artists")
	public List<ArtistSummary> artists() {
		return music.artists();
	}

	@GetMapping("/users")
	public List<UserRow> users() {
		return music.allAccounts();
	}
}
