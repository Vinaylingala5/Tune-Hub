package com.example.demo.dto;

import java.util.List;

/** The artists a listener follows, plus their newest songs. */
public record FollowingFeed(List<ArtistCard> artists, List<SongDto> songs) {
}
