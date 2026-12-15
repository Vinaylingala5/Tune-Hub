package com.example.demo.dto;

import com.example.demo.entities.Users;

public record UserDto(int id, String name, String email, String role, boolean premium) {
	public static UserDto of(Users u) {
		return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isPremium());
	}
}
