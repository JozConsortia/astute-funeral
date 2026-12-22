package za.co.astutefunerals.applications;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.Collections;
import java.util.List;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import za.co.astutefunerals.applications.ApplicationViews.BeneficiaryView;
import za.co.astutefunerals.applications.ApplicationViews.DependantView;
import za.co.astutefunerals.applications.ApplicationViews.Detail;
import za.co.astutefunerals.domain.ApplicationSource;
import za.co.astutefunerals.domain.ApplicationStatus;
import za.co.astutefunerals.domain.BenefitOption;
import za.co.astutefunerals.domain.PaymentMethod;
import za.co.astutefunerals.domain.Relationship;

class ApplicationPdfTest {

	private static Detail detail(String firstName, List<DependantView> dependants) {
		return new Detail(1L, "AF-261222-ABCD", "family", "Family Plan", 10000, 70, "Mr", firstName, "Mokoena",
				"8501015800088", LocalDate.of(1985, 1, 1), "male", "married", "0821234567", "", "thabo@example.com",
				"12 Oak Street", "Soweto", "Gauteng", "1804", dependants,
				new BeneficiaryView("Lerato", "Mokoena", "8703030800081", "Wife", "0835551234"),
				PaymentMethod.DEBIT_ORDER, "25", BenefitOption.CASH_BENEFIT, ApplicationStatus.NEW, "",
				ApplicationSource.WEBSITE, null, null, Instant.parse("2026-12-22T10:00:00Z"),
				Instant.parse("2026-12-22T10:00:00Z"), null, null, null, null, null, null);
	}

	private static String text(byte[] pdf) throws IOException {
		try (PDDocument doc = Loader.loadPDF(pdf)) {
			return new PDFTextStripper().getText(doc);
		}
	}

	@Test
	void holdsTheApplicationAndABlankSignatureBlock() throws IOException {
		byte[] pdf = ApplicationPdf.toPdf(detail("Thabo",
				List.of(new DependantView(Relationship.SPOUSE, "Lerato", "Mokoena", "8703030800081", null))));

		assertThat(new String(pdf, 0, 5)).isEqualTo("%PDF-");
		assertThat(text(pdf)).contains("FUNERAL POLICY APPLICATION", "AF-261222-ABCD", "Family Plan", "R10 000",
				"R70 per month", "Burial service", "Cash benefit", "Thabo Mokoena", "8501015800088",
				"thabo@example.com", "1 January 1985", "Spouse", "Signature of main member", "Date", "Page 1 of");
	}

	@Test
	void longApplicationsRunOntoMorePagesAndOddCharactersDoNotBreakIt() throws IOException {
		List<DependantView> many = Collections.nCopies(40,
				new DependantView(Relationship.OTHER_EXTENDED, "Nomsa", "Dlamini", "", LocalDate.of(1970, 5, 5)));
		byte[] pdf = ApplicationPdf.toPdf(detail("Thabo \uD83D\uDE00 \u014B", many)); // an emoji, and an "eng"

		try (PDDocument doc = Loader.loadPDF(pdf)) {
			assertThat(doc.getNumberOfPages()).isGreaterThan(1);
		}
		assertThat(text(pdf)).contains("Thabo ? ?", "Signature of main member");
	}

	@Test
	void signedApplicationsCanBeUploadedAsAPdf() throws IOException {
		ByteArrayOutputStream bytes = new ByteArrayOutputStream();
		try (PDDocument doc = new PDDocument()) {
			doc.addPage(new PDPage());
			doc.save(bytes);
		}
		String dataUrl = "data:application/pdf;base64," + Base64.getEncoder().encodeToString(bytes.toByteArray());

		assertThat(SignatureImage.paper(dataUrl).orElseThrow().contentType()).isEqualTo("application/pdf");
		assertThat(SignatureImage.paper("data:application/pdf;base64,"
				+ Base64.getEncoder().encodeToString("not a pdf".getBytes()))).isEmpty();
	}

}
