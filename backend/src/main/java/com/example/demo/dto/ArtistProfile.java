package com.example.demo.dto;

import java.util.List;

public record ArtistProfile(int id, String name, long followers, boolean following, long totalLikes,
		List<AlbumDto> albums, List<SongDto> songs) {
}
