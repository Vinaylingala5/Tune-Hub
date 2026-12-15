package com.example.demo.entities;

import jakarta.persistence.*;

/** A listener following an artist. */
@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = { "userId", "artistId" }))
public class ArtistFollow {
	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	int id;
	int userId;
	int artistId;

	public ArtistFollow() {}
	public ArtistFollow(int userId, int artistId) { this.userId = userId; this.artistId = artistId; }
	public int getId() { return id; }
	public int getUserId() { return userId; }
	public int getArtistId() { return artistId; }
}
