package com.example.demo.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entities.Song;

public interface SongRepository extends JpaRepository<Song, Integer> {
	List<Song> findByUploaderIdOrderByIdDesc(int uploaderId);
	List<Song> findByAlbumIdOrderByIdAsc(int albumId);
	long countByAlbumId(int albumId);
}
