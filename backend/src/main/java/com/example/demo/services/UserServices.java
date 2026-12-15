package com.example.demo.services;

import com.example.demo.entities.Users;

public interface UserServices
{
	Users addUser(Users user);
	boolean emailExists(String email);
	Users getUser(String email);
	void updateUser(Users user);
}
