package com.example.demo.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.example.demo.entities.Users;
import com.example.demo.services.UserServices;

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if it doesn't exist. */
@Configuration
public class AdminBootstrap {

	@Bean
	CommandLineRunner createAdmin(UserServices users, com.example.demo.repositories.UserRepositories repo, @Value("${admin.email:}") String email,
			@Value("${admin.password:}") String password) {
		return args -> {
			repo.migrateCustomerRole(); // "customer" was renamed to "user"
			String mail = email.trim().toLowerCase();
			if (mail.isBlank() || password.isBlank() || users.emailExists(mail)) {
				return;
			}
			Users admin = new Users();
			admin.setName("admin");
			admin.setEmail(mail);
			admin.setPassword(password);
			admin.setRole("admin");
			users.addUser(admin);
		};
	}
}
