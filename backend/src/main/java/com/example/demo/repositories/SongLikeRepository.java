package com.example.demo.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.example.demo.entities.SongLike;

public interface SongLikeRepository extends JpaRepository<SongLike, Integer> {
	List<SongLike> findByUserIdOrderByIdDesc(int userId);
	boolean existsByUserIdAndSongId(int userId, int songId);
	void deleteByUserIdAndSongId(int userId, int songId);
	void deleteBySongId(int songId);

	@Query("select l.songId, count(l) from SongLike l group by l.songId")
	List<Object[]> countsPerSong();
}
