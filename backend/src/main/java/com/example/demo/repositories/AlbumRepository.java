package com.example.demo.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entities.Album;

public interface AlbumRepository extends JpaRepository<Album, Integer> {
	List<Album> findByArtistIdOrderByIdDesc(int artistId);
}
