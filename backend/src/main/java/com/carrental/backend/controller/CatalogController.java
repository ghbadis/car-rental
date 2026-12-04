package com.carrental.backend.controller;

import com.carrental.backend.dto.BrandDto;
import com.carrental.backend.dto.CategoryDto;
import com.carrental.backend.service.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return catalogService.getCategories();
    }

    @GetMapping("/brands")
    public List<BrandDto> brands() {
        return catalogService.getBrands();
    }
}
