package com.example.demo.dto;

import java.util.List;

public record ArtistSummary(int id, String name, String email, long totalLikes, List<SongDto> songs) {
}
