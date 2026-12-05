package com.carrental.backend.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Photos in display order; the first one is the main photo. */
public record ImageOrderRequest(@NotNull @Size(max = 30) List<@NotBlank String> images) {
}
