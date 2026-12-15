package com.example.demo.entities;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;

@Entity
public class Playlist {
	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	int id;
	String name;
	@ManyToOne
	Users owner;
	@ManyToMany
	@OrderColumn(name = "song_order")
	List<Song> songs = new ArrayList<>();

	public int getId() { return id; }
	public void setId(int id) { this.id = id; }
	public String getName() { return name; }
	public void setName(String name) { this.name = name; }
	public Users getOwner() { return owner; }
	public void setOwner(Users owner) { this.owner = owner; }
	public List<Song> getSongs() { return songs; }
	public void setSongs(List<Song> songs) { this.songs = songs; }
}
