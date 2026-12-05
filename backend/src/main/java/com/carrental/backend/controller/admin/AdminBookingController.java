package com.carrental.backend.controller.admin;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.AdminBookingDto;
import com.carrental.backend.dto.admin.BillingDto;
import com.carrental.backend.dto.admin.BookingStatusUpdateRequest;
import com.carrental.backend.dto.admin.DashboardDto;
import com.carrental.backend.dto.admin.PaymentRequest;
import com.carrental.backend.dto.admin.PickupRequest;
import com.carrental.backend.dto.admin.ReturnRequest;
import com.carrental.backend.dto.admin.StatusChangeDto;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.security.CurrentStaff;
import com.carrental.backend.service.AdminBookingService;
import com.carrental.backend.service.ContractService;
import com.carrental.backend.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Validated
public class AdminBookingController {

    private final AdminBookingService bookingService;
    private final PaymentService paymentService;
    private final ContractService contractService;

    @GetMapping("/dashboard")
    public DashboardDto dashboard() {
        return bookingService.dashboard();
    }

    /** {@code late=true} lists rentals still out after their planned return. */
    @GetMapping("/bookings")
    public PageResponse<AdminBookingDto> bookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) @Size(max = 80) String search,
            @RequestParam(defaultValue = "false") boolean late,
            @RequestParam(required = false) Long carId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(AdminBookingService.MAX_PAGE_SIZE) int size) {
        return bookingService.search(status, search, late, carId, page, size);
    }

    @GetMapping("/bookings/{id}")
    public AdminBookingDto booking(@PathVariable Long id) {
        return bookingService.get(id);
    }

    @GetMapping("/bookings/{id}/history")
    public List<StatusChangeDto> history(@PathVariable Long id) {
        return bookingService.history(id);
    }

    /** Confirm or cancel. */
    @PatchMapping("/bookings/{id}/status")
    public AdminBookingDto updateStatus(@PathVariable Long id, @Valid @RequestBody BookingStatusUpdateRequest request) {
        return bookingService.updateStatus(id, request.status(), CurrentStaff.id());
    }

    /** Hand the vehicle over: start mileage, status IN_PROGRESS, rental contract generated. */
    @PostMapping("/bookings/{id}/pickup")
    public AdminBookingDto pickup(@PathVariable Long id, @Valid @RequestBody PickupRequest request) {
        return bookingService.pickup(id, request.startMileage(), CurrentStaff.id());
    }

    /** Vehicle returned: end mileage, distance computed, status COMPLETED. */
    @PostMapping("/bookings/{id}/return")
    public AdminBookingDto returnVehicle(@PathVariable Long id, @Valid @RequestBody ReturnRequest request) {
        return bookingService.returnVehicle(id, request.endMileage(), CurrentStaff.id());
    }

    @GetMapping("/bookings/{id}/billing")
    public BillingDto billing(@PathVariable Long id) {
        return paymentService.billing(id);
    }

    @PostMapping("/bookings/{id}/payments")
    public BillingDto recordPayment(@PathVariable Long id, @Valid @RequestBody PaymentRequest request) {
        return paymentService.record(id, request, CurrentStaff.id());
    }

    @GetMapping("/bookings/{id}/contract.pdf")
    public ResponseEntity<byte[]> contract(@PathVariable Long id) {
        return Pdf.response(contractService.contractPdf(id));
    }

    @GetMapping("/bookings/{id}/invoice.pdf")
    public ResponseEntity<byte[]> invoice(@PathVariable Long id) {
        return Pdf.response(contractService.invoicePdf(id));
    }
}
