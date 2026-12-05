package com.carrental.backend.controller.admin;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.AdminCarDto;
import com.carrental.backend.dto.admin.CarFormRequest;
import com.carrental.backend.dto.admin.CarHistoryDto;
import com.carrental.backend.dto.admin.CarUpdateRequest;
import com.carrental.backend.dto.admin.ImageOrderRequest;
import com.carrental.backend.entity.CarAvailability;
import com.carrental.backend.service.AdminBookingService;
import com.carrental.backend.service.AdminCarService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/cars")
@RequiredArgsConstructor
@Validated
public class AdminCarController {

    private final AdminCarService carService;

    @GetMapping
    public PageResponse<AdminCarDto> cars(
            @RequestParam(required = false) @Size(max = 80) String search,
            @RequestParam(required = false) CarAvailability availability,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(AdminBookingService.MAX_PAGE_SIZE) int size) {
        return carService.search(search, availability, page, size);
    }

    @GetMapping("/{id}")
    public AdminCarDto car(@PathVariable Long id) {
        return carService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCarDto create(@Valid @RequestBody CarFormRequest request) {
        return carService.create(request);
    }

    @PutMapping("/{id}")
    public AdminCarDto update(@PathVariable Long id, @Valid @RequestBody CarFormRequest request) {
        return carService.update(id, request);
    }

    /** Inline changes from the list: price, availability, featured. */
    @PatchMapping("/{id}")
    public AdminCarDto quickUpdate(@PathVariable Long id, @Valid @RequestBody CarUpdateRequest request) {
        return carService.quickUpdate(id, request);
    }

    /** Administrators only. Cars with a history are archived instead of deleted. */
    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id) {
        boolean deleted = carService.delete(id);
        return Map.of("deleted", deleted, "archived", !deleted);
    }

    @PostMapping(path = "/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AdminCarDto addPhotos(@PathVariable Long id, @RequestPart("files") List<MultipartFile> files) {
        return carService.addPhotos(id, files);
    }

    @PutMapping("/{id}/photos")
    public AdminCarDto reorderPhotos(@PathVariable Long id, @Valid @RequestBody ImageOrderRequest request) {
        return carService.reorderPhotos(id, request.images());
    }

    @DeleteMapping("/{id}/photos")
    public AdminCarDto deletePhoto(@PathVariable Long id, @RequestParam @Size(max = 255) String url) {
        return carService.deletePhoto(id, url);
    }

    @GetMapping("/{id}/history")
    public CarHistoryDto history(@PathVariable Long id) {
        return carService.history(id);
    }
}
