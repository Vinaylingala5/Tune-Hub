package com.example.demo.entities;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
public class Song {
	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	int id;
	String name;
	String artist;          // display name (the uploader's name at upload time)
	String genre;
	String link;            // external audio URL, or null when a file was uploaded
	String filePath;        // stored file name under the upload dir, or null
	String coverFile;       // single-song cover (songs in an album use the album cover)
	@ManyToOne
	Users uploader;
	@ManyToOne
	Album album;
	LocalDateTime createdAt;

	public int getId() { return id; }
	public void setId(int id) { this.id = id; }
	public String getName() { return name; }
	public void setName(String name) { this.name = name; }
	public String getArtist() { return artist; }
	public void setArtist(String artist) { this.artist = artist; }
	public String getGenre() { return genre; }
	public void setGenre(String genre) { this.genre = genre; }
	public String getLink() { return link; }
	public void setLink(String link) { this.link = link; }
	public String getFilePath() { return filePath; }
	public void setFilePath(String filePath) { this.filePath = filePath; }
	public String getCoverFile() { return coverFile; }
	public void setCoverFile(String coverFile) { this.coverFile = coverFile; }
	public Album getAlbum() { return album; }
	public void setAlbum(Album album) { this.album = album; }
	public Users getUploader() { return uploader; }
	public void setUploader(Users uploader) { this.uploader = uploader; }
	public LocalDateTime getCreatedAt() { return createdAt; }
	public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
