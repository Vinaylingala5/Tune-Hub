package com.example.demo.dto;

import java.time.LocalDateTime;

public record SongDto(int id, String name, String artist, Integer artistId, String genre, String src,
		String cover, Integer albumId, String album, long likes, boolean liked, LocalDateTime createdAt) {
}
