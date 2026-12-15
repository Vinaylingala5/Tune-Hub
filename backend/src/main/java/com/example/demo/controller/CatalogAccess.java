package com.example.demo.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.entities.Users;
import com.example.demo.services.UserServices;

@Component
class CatalogAccess {

	@Autowired UserServices users;

	@Value("${tunehub.premium-required:true}")
	boolean premiumRequired;

	/** The logged-in account (401 if it no longer exists). */
	Users current(Authentication auth) {
		Users u = auth == null ? null : users.getUser(auth.getName());
		if (u == null) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
		}
		return u;
	}

	/** Listening: admins and artists always; users need premium (unless the flag is off). */
	Users checkListen(Authentication auth) {
		Users u = current(auth);
		boolean ok = !"user".equals(u.getRole()) || u.isPremium() || !premiumRequired;
		if (!ok) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Premium membership required");
		}
		return u;
	}
}
