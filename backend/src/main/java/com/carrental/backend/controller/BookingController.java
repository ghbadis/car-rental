package com.carrental.backend.controller;

import com.carrental.backend.dto.BookingRequest;
import com.carrental.backend.dto.BookingResponse;
import com.carrental.backend.service.BookingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest request,
                                                  HttpServletRequest http) {
        BookingResponse created = bookingService.create(request, http.getRemoteAddr());
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{reference}").buildAndExpand(created.reference()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{reference}")
    public BookingResponse byReference(@PathVariable String reference) {
        return bookingService.getByReference(reference);
    }
}
