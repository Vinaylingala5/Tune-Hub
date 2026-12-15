package com.example.demo.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.dto.LoginRequest;
import com.example.demo.dto.RegisterRequest;
import com.example.demo.dto.UserDto;
import com.example.demo.entities.Users;
import com.example.demo.services.UserServices;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	@Autowired UserServices users;
	@Autowired AuthenticationManager authManager;
	@Autowired SecurityContextRepository contextRepo;

	@PostMapping("/register")
	public ResponseEntity<UserDto> register(@Valid @RequestBody RegisterRequest req) {
		String email = req.email().trim().toLowerCase();
		if (users.emailExists(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
		}
		Users u = new Users();
		u.setName(req.name().trim());
		u.setEmail(email);
		u.setPassword(req.password());
		u.setGender(req.gender());
		u.setAddress(req.address());
		u.setRole("artist".equals(req.role()) ? "artist" : "user");   // only user/artist can self-register; admin never
		
		u.setPremium(false);
		return ResponseEntity.status(HttpStatus.CREATED).body(UserDto.of(users.addUser(u)));
	}

	@PostMapping("/login")
	public UserDto login(@Valid @RequestBody LoginRequest req, HttpServletRequest request,
			HttpServletResponse response) {
		Authentication auth;
		try {
			auth = authManager.authenticate(
					UsernamePasswordAuthenticationToken.unauthenticated(req.email().trim().toLowerCase(), req.password()));
		} catch (AuthenticationException e) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
		}
		request.getSession(true);
		request.changeSessionId(); // new session id on login (session fixation)
		SecurityContext ctx = SecurityContextHolder.createEmptyContext();
		ctx.setAuthentication(auth);
		SecurityContextHolder.setContext(ctx);
		contextRepo.saveContext(ctx, request, response);
		return UserDto.of(users.getUser(auth.getName()));
	}

	@GetMapping("/me")
	public UserDto me(Authentication auth) {
		if (auth == null || !auth.isAuthenticated() || auth.getName().equals("anonymousUser")) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
		}
		Users u = users.getUser(auth.getName());
		if (u == null) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
		}
		return UserDto.of(u);
	}

	@PostMapping("/logout")
	public ResponseEntity<Void> logout(Authentication auth, HttpServletRequest request, HttpServletResponse response) {
		new SecurityContextLogoutHandler().logout(request, response, auth);
		return ResponseEntity.noContent().build();
	}
}
