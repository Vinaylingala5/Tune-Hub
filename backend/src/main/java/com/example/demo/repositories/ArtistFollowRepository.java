package com.example.demo.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entities.ArtistFollow;

public interface ArtistFollowRepository extends JpaRepository<ArtistFollow, Integer> {
	List<ArtistFollow> findByUserIdOrderByIdDesc(int userId);
	boolean existsByUserIdAndArtistId(int userId, int artistId);
	long countByArtistId(int artistId);
	void deleteByUserIdAndArtistId(int userId, int artistId);
}
