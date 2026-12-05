package com.carrental.backend.service;

import com.carrental.backend.config.CompanyProperties;
import com.carrental.backend.dto.admin.BillingDto;
import com.carrental.backend.dto.admin.PaymentDto;
import com.carrental.backend.entity.Booking;
import com.carrental.backend.entity.Car;
import com.carrental.backend.entity.Contract;
import com.carrental.backend.entity.Incident;
import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/** Renders rental contracts and invoices as PDF (OpenPDF). */
@Component
@RequiredArgsConstructor
public class PdfDocuments {

    private static final Color BRAND = new Color(0xFF, 0x69, 0x00);
    private static final Color NAVY = new Color(0x17, 0x20, 0x33);
    private static final Color MUTED = new Color(0x5B, 0x64, 0x75);
    private static final Color LIGHT = new Color(0xF6, 0xF7, 0xF9);

    private static final Font TITLE = new Font(Font.HELVETICA, 18, Font.BOLD, NAVY);
    private static final Font H2 = new Font(Font.HELVETICA, 11, Font.BOLD, NAVY);
    private static final Font BODY = new Font(Font.HELVETICA, 9.5f, Font.NORMAL, NAVY);
    private static final Font BOLD = new Font(Font.HELVETICA, 9.5f, Font.BOLD, NAVY);
    private static final Font SMALL = new Font(Font.HELVETICA, 8, Font.NORMAL, MUTED);
    private static final Font LABEL = new Font(Font.HELVETICA, 8, Font.BOLD, MUTED);

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm", Locale.ENGLISH);
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);

    private final CompanyProperties company;

    // ================================================================ contract

    public byte[] contract(Contract contract) {
        Booking b = contract.getBooking();
        Car car = b.getCar();
        return render((doc) -> {
            header(doc, "RENTAL AGREEMENT", "No. " + contract.getContractNumber(),
                    "Issued " + format(contract.getIssuedAt()) + " by " + contract.getIssuedBy().getFullName());

            PdfPTable parties = table(2);
            parties.addCell(box("THE RENTAL COMPANY",
                    company.name() + "\n" + company.address() + "\n" + company.phone() + "\n" + company.email()));
            parties.addCell(box("THE RENTER",
                    b.getFirstName() + " " + b.getLastName() + "\n" + b.getEmail() + "\n" + b.getPhone()
                            + "\nID / Passport: " + (b.getIdDocumentNumber() == null ? "________________" : b.getIdDocumentNumber())
                            + "\nDriving licence: ________________"));
            doc.add(parties);

            section(doc, "1. Vehicle");
            doc.add(rows(
                    "Vehicle", AdminMapper.carTitle(car) + (car.getTrimLevel() == null ? "" : " " + car.getTrimLevel()),
                    "Year / colour", car.getYear() + " / " + car.getColor(),
                    "Plate number", car.getPlateNumber() == null ? "—" : car.getPlateNumber(),
                    "Transmission / fuel", cap(car.getTransmission().name()) + " / " + cap(car.getFuelType().name()),
                    "Odometer at handover", contract.getStartMileage() + " km",
                    "Mileage allowance", car.getMileageLimitKm() == null ? "Unlimited" : car.getMileageLimitKm() + " km per day"));

            section(doc, "2. Rental period");
            doc.add(rows(
                    "Pickup (planned)", b.getPickupAt().format(DATE_TIME) + " — " + b.getPickupLocation(),
                    "Handed over", b.getActualPickupAt() == null ? "—" : b.getActualPickupAt().format(DATE_TIME),
                    "Return (planned)", b.getReturnAt().format(DATE_TIME) + " — " + b.getReturnLocation(),
                    "Duration", b.getRentalDays() + " day(s)",
                    "Booking reference", b.getReference()));

            section(doc, "3. Price and deposit");
            doc.add(rows(
                    "Daily rate", money(b.getDailyRate()),
                    "Rental total", money(b.getTotalPrice()) + "  (" + b.getRentalDays() + " x " + money(b.getDailyRate()) + ")",
                    "Security deposit", money(car.getDepositAmount()),
                    "Minimum driver age", car.getMinDriverAge() + " years"));

            section(doc, "4. Terms and conditions");
            String[] terms = {
                    "The vehicle is handed over in good working order, clean, with the documents listed above. The renter returns it in the same condition, at the agreed place and time.",
                    "Only the renter, holding a valid driving licence, may drive the vehicle. Sub-letting, racing, towing and use under the influence of alcohol or drugs are forbidden.",
                    "Fuel is at the renter's expense. Kilometres beyond the allowance, late returns, fines and tolls incurred during the rental are charged to the renter.",
                    "Any accident, damage, theft or breakdown must be reported to the company immediately. Damage not covered by insurance may be deducted from the deposit.",
                    "The deposit is refunded after the return inspection, minus any amounts due under this agreement.",
            };
            for (int i = 0; i < terms.length; i++) {
                Paragraph p = new Paragraph((i + 1) + ". " + terms[i], BODY);
                p.setSpacingAfter(3);
                doc.add(p);
            }

            PdfPTable signatures = table(2);
            signatures.setSpacingBefore(28);
            signatures.addCell(signature("For " + company.name(), contract.getIssuedBy().getFullName()));
            signatures.addCell(signature("The renter (read and approved)", b.getFirstName() + " " + b.getLastName()));
            doc.add(signatures);
        });
    }

    // ================================================================ invoice

    public byte[] invoice(Booking b, BillingDto billing, List<Incident> charges) {
        Car car = b.getCar();
        return render((doc) -> {
            header(doc, "INVOICE", "No. " + billing.invoiceNumber(), "Date " + LocalDateTime.now().format(DATE));

            PdfPTable parties = table(2);
            parties.addCell(box("FROM", company.name() + "\n" + company.address() + "\n" + company.phone() + "\n" + company.email()));
            parties.addCell(box("BILL TO", b.getFirstName() + " " + b.getLastName() + "\n" + b.getEmail() + "\n" + b.getPhone()
                    + "\nBooking " + b.getReference()));
            doc.add(parties);

            section(doc, "Details");
            PdfPTable lines = new PdfPTable(new float[]{5.5f, 1.2f, 1.8f, 1.8f});
            lines.setWidthPercentage(100);
            headerCells(lines, "Description", "Qty", "Unit price", "Amount");
            String period = b.getPickupAt().format(DATE) + " – " + b.getReturnAt().format(DATE);
            line(lines, "Rental " + AdminMapper.carTitle(car) + (car.getPlateNumber() == null ? "" : " (" + car.getPlateNumber() + ")")
                    + "\n" + period, String.valueOf(b.getRentalDays()), money(b.getDailyRate()), money(b.getTotalPrice()));
            for (Incident i : charges) {
                line(lines, cap(i.getType().name()) + ": " + i.getTitle(), "1", money(i.getCost()), money(i.getCost()));
            }
            doc.add(lines);

            PdfPTable totals = new PdfPTable(new float[]{6.5f, 3.8f});
            totals.setWidthPercentage(100);
            totals.setSpacingBefore(6);
            total(totals, "Total due", money(billing.totalDue()), true);
            total(totals, "Paid", money(billing.paid()), false);
            total(totals, "Balance", money(billing.balance()), true);
            if (billing.depositHeld().signum() != 0) {
                total(totals, "Security deposit held (not part of the total)", money(billing.depositHeld()), false);
            }
            doc.add(totals);

            if (!billing.payments().isEmpty()) {
                section(doc, "Payments received");
                PdfPTable pays = new PdfPTable(new float[]{2.4f, 2f, 2f, 3.6f, 2f});
                pays.setWidthPercentage(100);
                headerCells(pays, "Date", "Type", "Method", "Note", "Amount");
                for (PaymentDto p : billing.payments()) {
                    for (String v : new String[]{format(p.paidAt()), cap(p.kind().name()), cap(p.method().name()),
                            p.note() == null ? "" : p.note(), money(p.amount())}) {
                        PdfPCell c = new PdfPCell(new Phrase(v, BODY));
                        c.setBorderColor(LIGHT);
                        c.setPadding(5);
                        pays.addCell(c);
                    }
                }
                doc.add(pays);
            }

            Paragraph thanks = new Paragraph("Thank you for choosing " + company.name() + ".", SMALL);
            thanks.setSpacingBefore(24);
            doc.add(thanks);
        });
    }

    // ================================================================ building blocks

    @FunctionalInterface
    private interface Body {
        void write(Document doc) throws DocumentException;
    }

    private byte[] render(Body body) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 42, 42, 40, 40);
        PdfWriter.getInstance(doc, out);
        doc.open();
        try {
            body.write(doc);
        } catch (DocumentException e) {
            throw new IllegalStateException("Could not render the PDF", e);
        } finally {
            doc.close();
        }
        return out.toByteArray();
    }

    private void header(Document doc, String title, String number, String subtitle) throws DocumentException {
        PdfPTable t = new PdfPTable(new float[]{1, 1});
        t.setWidthPercentage(100);
        Phrase brand = new Phrase();
        brand.add(new Chunk(company.name(), new Font(Font.HELVETICA, 20, Font.BOLD, BRAND)));
        PdfPCell left = new PdfPCell(brand);
        left.setBorder(Rectangle.NO_BORDER);
        t.addCell(left);
        Paragraph right = new Paragraph();
        right.add(new Chunk(title + "\n", TITLE));
        right.add(new Chunk(number + "\n", BOLD));
        right.add(new Chunk(subtitle, SMALL));
        PdfPCell rc = new PdfPCell(right);
        rc.setBorder(Rectangle.NO_BORDER);
        rc.setHorizontalAlignment(Element.ALIGN_RIGHT);
        t.addCell(rc);
        t.setSpacingAfter(16);
        doc.add(t);
    }

    private static void section(Document doc, String title) throws DocumentException {
        Paragraph p = new Paragraph(title, H2);
        p.setSpacingBefore(14);
        p.setSpacingAfter(6);
        doc.add(p);
    }

    private static PdfPTable table(int cols) {
        PdfPTable t = new PdfPTable(cols);
        t.setWidthPercentage(100);
        return t;
    }

    private static PdfPCell box(String label, String text) {
        Paragraph p = new Paragraph();
        p.add(new Chunk(label + "\n", LABEL));
        p.add(new Chunk(text, BODY));
        PdfPCell c = new PdfPCell(p);
        c.setBackgroundColor(LIGHT);
        c.setBorder(Rectangle.NO_BORDER);
        c.setPadding(10);
        return c;
    }

    private static PdfPTable rows(String... pairs) {
        PdfPTable t = new PdfPTable(new float[]{1.6f, 4f});
        t.setWidthPercentage(100);
        for (int i = 0; i < pairs.length; i += 2) {
            PdfPCell k = new PdfPCell(new Phrase(pairs[i], LABEL));
            PdfPCell v = new PdfPCell(new Phrase(pairs[i + 1], BODY));
            for (PdfPCell c : new PdfPCell[]{k, v}) {
                c.setBorder(Rectangle.BOTTOM);
                c.setBorderColor(LIGHT);
                c.setPaddingTop(4);
                c.setPaddingBottom(5);
            }
            t.addCell(k);
            t.addCell(v);
        }
        return t;
    }

    private static PdfPCell signature(String label, String name) {
        Paragraph p = new Paragraph();
        p.add(new Chunk(label + "\n", LABEL));
        p.add(new Chunk(name + "\n\n\n\n", BODY));
        p.add(new Chunk("Signature: ______________________", SMALL));
        PdfPCell c = new PdfPCell(p);
        c.setBorder(Rectangle.NO_BORDER);
        c.setPaddingRight(12);
        return c;
    }

    private static void headerCells(PdfPTable t, String... names) {
        for (String n : names) {
            PdfPCell c = new PdfPCell(new Phrase(n, new Font(Font.HELVETICA, 8.5f, Font.BOLD, Color.WHITE)));
            c.setBackgroundColor(NAVY);
            c.setBorder(Rectangle.NO_BORDER);
            c.setPadding(6);
            t.addCell(c);
        }
    }

    private static void line(PdfPTable t, String desc, String qty, String unit, String amount) {
        String[] values = {desc, qty, unit, amount};
        for (int i = 0; i < values.length; i++) {
            PdfPCell c = new PdfPCell(new Phrase(values[i], BODY));
            c.setBorder(Rectangle.BOTTOM);
            c.setBorderColor(LIGHT);
            c.setPadding(6);
            if (i > 0) {
                c.setHorizontalAlignment(Element.ALIGN_RIGHT);
            }
            t.addCell(c);
        }
    }

    private static void total(PdfPTable t, String label, String value, boolean strong) {
        PdfPCell l = new PdfPCell(new Phrase(label, strong ? BOLD : BODY));
        PdfPCell v = new PdfPCell(new Phrase(value, strong ? BOLD : BODY));
        for (PdfPCell c : new PdfPCell[]{l, v}) {
            c.setBorder(Rectangle.NO_BORDER);
            c.setHorizontalAlignment(Element.ALIGN_RIGHT);
            c.setPadding(3);
        }
        t.addCell(l);
        t.addCell(v);
    }

    private String money(BigDecimal value) {
        return company.currencySymbol() + value.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    private static String format(Instant instant) {
        return LocalDateTime.ofInstant(instant, ZoneId.systemDefault()).format(DATE_TIME);
    }

    private static String cap(String enumName) {
        String s = enumName.replace('_', ' ').toLowerCase(Locale.ROOT);
        return Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }
}
