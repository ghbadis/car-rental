package com.carrental.backend.service;

import com.carrental.backend.dto.BrandDto;
import com.carrental.backend.dto.CategoryDto;
import com.carrental.backend.repository.BrandRepository;
import com.carrental.backend.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogService {

    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;

    public List<CategoryDto> getCategories() {
        return categoryRepository.findAll(Sort.by("id")).stream().map(CarMapper::toDto).toList();
    }

    public List<BrandDto> getBrands() {
        return brandRepository.findAll(Sort.by("name")).stream().map(CarMapper::toDto).toList();
    }
}
