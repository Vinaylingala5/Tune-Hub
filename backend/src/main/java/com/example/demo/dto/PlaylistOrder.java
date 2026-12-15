package com.example.demo.dto;

import java.util.List;

import jakarta.validation.constraints.NotNull;

public record PlaylistOrder(@NotNull List<Integer> songIds) {
}
