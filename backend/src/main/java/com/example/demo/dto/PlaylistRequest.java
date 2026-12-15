package com.example.demo.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;

public record PlaylistRequest(
		@NotBlank(message = "Name is required") String name,
		List<Integer> songIds) {
}
