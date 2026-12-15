package com.example.demo.dto;

import java.time.LocalDateTime;

public record AlbumDto(int id, String title, String artist, String cover, int tracks, LocalDateTime createdAt) {
}
