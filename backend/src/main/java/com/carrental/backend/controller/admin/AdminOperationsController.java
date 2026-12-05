package com.carrental.backend.controller.admin;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.BillingDto;
import com.carrental.backend.dto.admin.ContractDto;
import com.carrental.backend.dto.admin.CustomerDetailDto;
import com.carrental.backend.dto.admin.CustomerDto;
import com.carrental.backend.dto.admin.IncidentDto;
import com.carrental.backend.dto.admin.IncidentRequest;
import com.carrental.backend.dto.admin.IncidentUpdateRequest;
import com.carrental.backend.dto.admin.MaintenanceDto;
import com.carrental.backend.dto.admin.MaintenanceRequest;
import com.carrental.backend.dto.admin.MaintenanceUpdateRequest;
import com.carrental.backend.dto.admin.NotificationsResponse;
import com.carrental.backend.dto.admin.PaymentDto;
import com.carrental.backend.dto.admin.ReportDto;
import com.carrental.backend.entity.IncidentStatus;
import com.carrental.backend.entity.IncidentType;
import com.carrental.backend.entity.MaintenanceStatus;
import com.carrental.backend.entity.PaymentKind;
import com.carrental.backend.security.CurrentStaff;
import com.carrental.backend.service.AdminBookingService;
import com.carrental.backend.service.ContractService;
import com.carrental.backend.service.CustomerService;
import com.carrental.backend.service.IncidentService;
import com.carrental.backend.service.MaintenanceService;
import com.carrental.backend.service.NotificationService;
import com.carrental.backend.service.PaymentService;
import com.carrental.backend.service.ReportService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Contracts, payments, incidents, maintenance, customers, notifications and reports. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Validated
public class AdminOperationsController {

    private static final int MAX = AdminBookingService.MAX_PAGE_SIZE;

    private final ContractService contractService;
    private final PaymentService paymentService;
    private final IncidentService incidentService;
    private final MaintenanceService maintenanceService;
    private final CustomerService customerService;
    private final NotificationService notificationService;
    private final ReportService reportService;

    // ---------------------------------------------------------------- contracts

    @GetMapping("/contracts")
    public PageResponse<ContractDto> contracts(@RequestParam(required = false) @Size(max = 80) String search,
                                               @RequestParam(defaultValue = "0") @Min(0) int page,
                                               @RequestParam(defaultValue = "20") @Min(1) @Max(MAX) int size) {
        return contractService.search(search, page, size);
    }

    // ---------------------------------------------------------------- payments

    @GetMapping("/payments")
    public PageResponse<PaymentDto> payments(
            @RequestParam(required = false) PaymentKind kind,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(MAX) int size) {
        return paymentService.search(kind, from, to, page, size);
    }

    /** Administrators only (see SecurityConfig). */
    @DeleteMapping("/payments/{id}")
    public BillingDto deletePayment(@PathVariable Long id) {
        return paymentService.delete(id);
    }

    // ---------------------------------------------------------------- incidents

    @GetMapping("/incidents")
    public PageResponse<IncidentDto> incidents(@RequestParam(required = false) IncidentStatus status,
                                               @RequestParam(required = false) IncidentType type,
                                               @RequestParam(required = false) Long carId,
                                               @RequestParam(defaultValue = "0") @Min(0) int page,
                                               @RequestParam(defaultValue = "20") @Min(1) @Max(MAX) int size) {
        return incidentService.search(status, type, carId, page, size);
    }

    @PostMapping("/incidents")
    @ResponseStatus(HttpStatus.CREATED)
    public IncidentDto createIncident(@Valid @RequestBody IncidentRequest request) {
        return incidentService.create(request, CurrentStaff.id());
    }

    @PatchMapping("/incidents/{id}")
    public IncidentDto updateIncident(@PathVariable Long id, @Valid @RequestBody IncidentUpdateRequest request) {
        return incidentService.update(id, request, CurrentStaff.id());
    }

    // ---------------------------------------------------------------- maintenance

    @GetMapping("/maintenance")
    public PageResponse<MaintenanceDto> maintenance(@RequestParam(required = false) MaintenanceStatus status,
                                                    @RequestParam(required = false) Long carId,
                                                    @RequestParam(defaultValue = "0") @Min(0) int page,
                                                    @RequestParam(defaultValue = "20") @Min(1) @Max(MAX) int size) {
        return maintenanceService.search(status, carId, page, size);
    }

    @PostMapping("/maintenance")
    @ResponseStatus(HttpStatus.CREATED)
    public MaintenanceDto createMaintenance(@Valid @RequestBody MaintenanceRequest request) {
        return maintenanceService.create(request, CurrentStaff.id());
    }

    @PatchMapping("/maintenance/{id}")
    public MaintenanceDto updateMaintenance(@PathVariable Long id, @Valid @RequestBody MaintenanceUpdateRequest request) {
        return maintenanceService.update(id, request);
    }

    // ---------------------------------------------------------------- customers

    @GetMapping("/customers")
    public PageResponse<CustomerDto> customers(@RequestParam(required = false) @Size(max = 80) String search,
                                               @RequestParam(defaultValue = "0") @Min(0) int page,
                                               @RequestParam(defaultValue = "20") @Min(1) @Max(MAX) int size) {
        return customerService.search(search, page, size);
    }

    @GetMapping("/customers/detail")
    public CustomerDetailDto customer(@RequestParam @NotBlank @Email @Size(max = 120) String email) {
        return customerService.get(email);
    }

    // ---------------------------------------------------------------- notifications

    @GetMapping("/notifications")
    public NotificationsResponse notifications() {
        return notificationService.latest();
    }

    @PostMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable Long id) {
        notificationService.markRead(id);
    }

    @PostMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead() {
        notificationService.markAllRead();
    }

    // ---------------------------------------------------------------- reports

    @GetMapping("/reports")
    public ReportDto report(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.report(from, to);
    }
}
