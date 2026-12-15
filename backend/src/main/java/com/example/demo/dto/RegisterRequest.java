package com.example.demo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank(message = "Name is required") String name,
		@NotBlank(message = "Email is required") @Email(message = "Email is not valid") String email,
		@NotBlank(message = "Password is required") @Size(min = 8, message = "Password must be at least 8 characters") String password,
		String gender,
		String address,
		@Pattern(regexp = "user|artist", message = "Role must be user or artist") String role) {
}
