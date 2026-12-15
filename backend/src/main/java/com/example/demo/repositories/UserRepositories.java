package com.example.demo.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import com.example.demo.entities.Users;

public interface UserRepositories extends JpaRepository<Users, Integer>
{
	public Users findByEmail(String email);

	@Query("select count(u) from Users u where u.isPremium = true")
	long countPremium();

	long countByRole(String role);

	List<Users> findByRoleOrderByIdDesc(String role);

	@Modifying
	@org.springframework.transaction.annotation.Transactional
	@Query("update Users u set u.role = 'user' where u.role = 'customer'")
	int migrateCustomerRole();
}
