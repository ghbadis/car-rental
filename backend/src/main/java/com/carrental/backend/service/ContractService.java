package com.carrental.backend.service;

import com.carrental.backend.dto.PageResponse;
import com.carrental.backend.dto.admin.ContractDto;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.BookingStatus;
import com.carrental.backend.entity.Contract;
import com.carrental.backend.exception.BookingConflictException;
import com.carrental.backend.exception.ResourceNotFoundException;
import com.carrental.backend.repository.BookingRepository;
import com.carrental.backend.repository.ContractRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Locale;

/** Rental contracts (generated at handover) and invoice PDFs. */
@Service
@RequiredArgsConstructor
public class ContractService {

    private final ContractRepository contractRepository;
    private final BookingRepository bookingRepository;
    private final PaymentService paymentService;
    private final PdfDocuments pdf;

    public record PdfFile(String fileName, byte[] content) {
    }

    @Transactional(readOnly = true)
    public PageResponse<ContractDto> search(String search, int page, int size) {
        String pattern = StringUtils.hasText(search)
                ? "%" + search.trim().toLowerCase(Locale.ROOT).replace("%", "").replace("_", "") + "%"
                : null;
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), AdminBookingService.MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "issuedAt").and(Sort.by(Sort.Direction.DESC, "id")));
        return PageResponse.from(contractRepository.search(pattern, pageable), AdminMapper::contract);
    }

    @Transactional(readOnly = true)
    public PdfFile contractPdf(Long bookingId) {
        Contract contract = contractRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No contract yet: it is generated when the vehicle is handed over."));
        return new PdfFile(contract.getContractNumber() + ".pdf", pdf.contract(contract));
    }

    @Transactional(readOnly = true)
    public PdfFile invoicePdf(Long bookingId) {
        Booking booking = bookingRepository.findDetailedById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
        if (booking.getStatus() == BookingStatus.PENDING || booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BookingConflictException("Invoices are available for confirmed, ongoing or completed bookings.");
        }
        var billing = paymentService.billing(booking);
        return new PdfFile(billing.invoiceNumber() + ".pdf",
                pdf.invoice(booking, billing, paymentService.chargeableIncidents(booking)));
    }
}
