package com.example.demo.entities;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
public class Album {
	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	int id;
	String title;
	String coverFile;      // stored file name under <upload-dir>/covers, or null
	@ManyToOne
	Users artist;
	LocalDateTime createdAt;

	public int getId() { return id; }
	public void setId(int id) { this.id = id; }
	public String getTitle() { return title; }
	public void setTitle(String title) { this.title = title; }
	public String getCoverFile() { return coverFile; }
	public void setCoverFile(String coverFile) { this.coverFile = coverFile; }
	public Users getArtist() { return artist; }
	public void setArtist(Users artist) { this.artist = artist; }
	public LocalDateTime getCreatedAt() { return createdAt; }
	public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
