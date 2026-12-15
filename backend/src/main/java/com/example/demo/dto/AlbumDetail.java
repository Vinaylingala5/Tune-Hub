package com.example.demo.dto;

import java.util.List;

public record AlbumDetail(AlbumDto album, List<SongDto> songs) {
}
