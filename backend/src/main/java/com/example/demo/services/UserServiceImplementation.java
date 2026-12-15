package com.example.demo.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.demo.entities.Users;
import com.example.demo.repositories.UserRepositories;

@Service
public class UserServiceImplementation implements UserServices
{
	@Autowired
	UserRepositories repo;

	@Autowired
	PasswordEncoder encoder;

	@Override
	public Users addUser(Users user)
	{
		user.setPassword(encoder.encode(user.getPassword()));
		return repo.save(user);
	}

	@Override
	public boolean emailExists(String email)
	{
		return repo.findByEmail(email) != null;
	}

	@Override
	public Users getUser(String email)
	{
		return repo.findByEmail(email);
	}

	@Override
	public void updateUser(Users user)
	{
		repo.save(user);
	}
}
