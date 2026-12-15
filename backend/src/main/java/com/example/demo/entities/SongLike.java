package com.example.demo.entities;

import jakarta.persistence.*;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = { "userId", "songId" }))
public class SongLike {
	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	int id;
	int userId;
	int songId;

	public SongLike() {}
	public SongLike(int userId, int songId) { this.userId = userId; this.songId = songId; }
	public int getId() { return id; }
	public int getUserId() { return userId; }
	public int getSongId() { return songId; }
}
