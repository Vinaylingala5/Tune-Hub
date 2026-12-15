package com.example.demo.dto;

import java.util.List;

public record PlaylistDto(int id, String name, List<SongDto> songs) {
}
