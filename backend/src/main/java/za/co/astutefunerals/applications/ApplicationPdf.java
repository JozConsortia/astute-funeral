package za.co.astutefunerals.applications;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.PDPageContentStream.AppendMode;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

import za.co.astutefunerals.applications.ApplicationViews.BeneficiaryView;
import za.co.astutefunerals.applications.ApplicationViews.DependantView;
import za.co.astutefunerals.applications.ApplicationViews.Detail;
import za.co.astutefunerals.domain.ApplicationSource;
import za.co.astutefunerals.domain.BenefitOption;
import za.co.astutefunerals.domain.Catalog;
import za.co.astutefunerals.domain.Labelled.Option;

/**
 * The application as a PDF, for staff to download and send to the applicant. The applicant checks it, signs and dates
 * it by hand in the blank signature block, and sends it back; staff then upload the signed copy.
 */
final class ApplicationPdf {

	static final String CONTENT_TYPE = "application/pdf";

	// Business details, as on the website (frontend/src/config/site.ts).
	private static final String NAME = "Astute Funerals";

	private static final String EMAIL = "astutefunerals@morokagroup.co.za";

	private static final String[] LETTERHEAD = { "4 Sister Baumgarten Drive, Extension 10, Danville, Pretoria, 0183",
			"Office 012 753 7710  \u00b7  24/7 emergency +27 67 073 5351", EMAIL,
			"Moroka Group Funeral Scheme  \u00b7  Underwritten by Rand Mutual Administration (RMA)" };

	private static final ZoneId SA = ZoneId.of("Africa/Johannesburg");

	private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH);

	private static final float PAGE_WIDTH = PDRectangle.A4.getWidth();

	private static final float PAGE_HEIGHT = PDRectangle.A4.getHeight();

	private static final float MARGIN = 50;

	private static final float CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

	private static final float LABEL_WIDTH = 150;

	/** Content stops here; the footer sits below it. */
	private static final float BOTTOM = 70;

	private static final Color INK = new Color(0x1a, 0x14, 0x08);

	private static final Color MUTED = new Color(0x6b, 0x63, 0x55);

	private static final Color GOLD = new Color(0xb0, 0x82, 0x20);

	private static final Color LINE = new Color(0xd8, 0xd0, 0xbe);

	private static final Color SHADE = new Color(0xf6, 0xf1, 0xe6);

	private final PDDocument doc;

	private final PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

	private final PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);

	private PDPageContentStream out;

	private float y;

	private ApplicationPdf(PDDocument doc) {
		this.doc = doc;
	}

	static byte[] toPdf(Detail d) {
		try (PDDocument doc = new PDDocument()) {
			ApplicationPdf pdf = new ApplicationPdf(doc);
			pdf.write(d);
			pdf.out.close();
			pdf.footers(d.reference());
			ByteArrayOutputStream bytes = new ByteArrayOutputStream();
			doc.save(bytes);
			return bytes.toByteArray();
		}
		catch (IOException ex) {
			throw new UncheckedIOException(ex);
		}
	}

	private void write(Detail d) throws IOException {
		newPage();
		letterhead();

		text(bold, 16, INK, MARGIN, y, "FUNERAL POLICY APPLICATION");
		y -= 17;
		String how = d.source() == ApplicationSource.ADMIN
				? "Captured by " + (d.capturedBy() == null ? "staff" : d.capturedBy()) : "Applied online";
		text(regular, 9.5f, MUTED, MARGIN, y, "Reference " + d.reference() + "   \u00b7   Submitted "
				+ DATE.format(d.createdAt().atZone(SA)) + "   \u00b7   " + how);
		y -= 14;

		section("Policy");
		row("Plan", d.planName());
		row("Cover amount", money(d.coverAmount()));
		row("Monthly premium", money(d.monthlyPremium()) + " per month");
		benefit(d.benefitOption());
		row("Payment method", d.paymentMethod().label());
		if (!blank(d.debitDay())) {
			row("Deduction date", label(Catalog.DEBIT_DAYS, d.debitDay()));
		}

		section("Main member");
		row("Name", join(" ", d.title(), d.firstName(), d.lastName()));
		row("ID / Passport", d.idNumber());
		row("Date of birth", date(d.dateOfBirth()));
		row("Gender", label(Catalog.GENDERS, d.gender()));
		row("Marital status", label(Catalog.MARITAL_STATUSES, d.maritalStatus()));
		row("Cellphone", d.phone());
		row("Alternative number", d.altPhone());
		row("Email", d.email());
		row("Address", join(", ", d.address(), d.city(), d.province(), d.postalCode()));

		section("Family members (" + d.dependants().size() + ")");
		if (d.dependants().isEmpty()) {
			paragraph("Main member only.", MUTED, 0);
		}
		else {
			dependants(d.dependants());
		}

		BeneficiaryView b = d.beneficiary();
		section("Beneficiary");
		row("Name", join(" ", b.firstName(), b.lastName()));
		row("Relationship", b.relationship());
		row("ID / Passport", b.idNumber());
		row("Phone", b.phone());

		ensure(330); // the declaration and the signature block stay together on one page
		section("Declaration");
		ticked("I consent to " + NAME + " collecting and processing this personal information to assess the "
				+ "application and administer the policy, in line with the Protection of Personal Information Act "
				+ "(POPIA).");
		ticked("I confirm that the information provided is true and complete, and that the people listed have agreed "
				+ "to be included on the policy.");

		signatureBlock();
	}

	// ---------------------------------------------------------------- building blocks

	private void newPage() throws IOException {
		PDPage page = new PDPage(PDRectangle.A4);
		doc.addPage(page);
		out = new PDPageContentStream(doc, page);
		y = PAGE_HEIGHT - MARGIN;
	}

	/** Starts a new page when fewer than {@code height} points are left on this one. */
	private void ensure(float height) throws IOException {
		if (y - height < BOTTOM) {
			out.close();
			newPage();
		}
	}

	private void letterhead() throws IOException {
		float textX = MARGIN;
		float top = y;
		float logoBottom = top;
		PDImageXObject logo = logo();
		if (logo != null) {
			float w = 66;
			float h = w * logo.getHeight() / logo.getWidth();
			out.drawImage(logo, MARGIN, top - h, w, h);
			textX = MARGIN + w + 16;
			logoBottom = top - h;
		}
		text(bold, 15, INK, textX, top - 14, NAME);
		float lineY = top - 28;
		for (String line : LETTERHEAD) {
			text(regular, 8.5f, MUTED, textX, lineY, line);
			lineY -= 11;
		}
		y = Math.min(lineY + 4, logoBottom) - 10;
		rule(GOLD, 1.5f);
		y -= 26;
	}

	private PDImageXObject logo() {
		try (InputStream in = ApplicationPdf.class.getResourceAsStream("/static/img/logo-deep.png")) {
			return in == null ? null : PDImageXObject.createFromByteArray(doc, in.readAllBytes(), "logo");
		}
		catch (IOException | RuntimeException ex) {
			return null; // the PDF is still useful without the logo
		}
	}

	private void section(String title) throws IOException {
		ensure(46);
		y -= 14;
		text(bold, 10.5f, GOLD, MARGIN, y, title.toUpperCase(Locale.ENGLISH));
		y -= 6;
		rule(LINE, 0.75f);
		y -= 15;
	}

	private void row(String label, String value) throws IOException {
		List<String> lines = wrap(regular, 10, blank(value) ? "\u2013" : value, CONTENT_WIDTH - LABEL_WIDTH);
		ensure(lines.size() * 13 + 4);
		text(regular, 9, MUTED, MARGIN, y, label);
		for (String line : lines) {
			text(regular, 10, INK, MARGIN + LABEL_WIDTH, y, line);
			y -= 13;
		}
		y -= 3;
	}

	/** Burial service or cash benefit, as tick boxes with the chosen one ticked. */
	private void benefit(BenefitOption chosen) throws IOException {
		ensure(18);
		text(regular, 9, MUTED, MARGIN, y, "Pays out as");
		float x = MARGIN + LABEL_WIDTH;
		for (BenefitOption option : BenefitOption.values()) {
			box(x, y - 1.5f, 10, option == chosen);
			text(option == chosen ? bold : regular, 10, INK, x + 16, y, option.label());
			x += 16 + width(bold, 10, option.label()) + 30;
		}
		y -= 17;
	}

	private void dependants(List<DependantView> dependants) throws IOException {
		float[] widths = { 165, 110, 125, CONTENT_WIDTH - 400 };
		String[] headings = { "Name", "Relationship", "ID / Passport", "Date of birth" };
		ensure(40);
		out.setNonStrokingColor(SHADE);
		out.addRect(MARGIN, y - 5, CONTENT_WIDTH, 17);
		out.fill();
		cells(bold, 8.5f, widths, headings);
		y -= 17;
		for (DependantView d : dependants) {
			ensure(16);
			cells(regular, 9.5f, widths, join(" ", d.firstName(), d.lastName()), d.relationship().label(),
					blank(d.idNumber()) ? "\u2013" : d.idNumber(), date(d.dateOfBirth()));
			y -= 5;
			rule(LINE, 0.5f);
			y -= 11;
		}
		y -= 2;
	}

	private void cells(PDType1Font font, float size, float[] widths, String... values) throws IOException {
		float x = MARGIN + 6;
		for (int i = 0; i < values.length; i++) {
			text(font, size, INK, x, y, fit(font, size, values[i], widths[i] - 10));
			x += widths[i];
		}
	}

	private void paragraph(String text, Color color, float indent) throws IOException {
		List<String> lines = wrap(regular, 9.5f, text, CONTENT_WIDTH - indent);
		ensure(lines.size() * 13);
		for (String line : lines) {
			text(regular, 9.5f, color, MARGIN + indent, y, line);
			y -= 13;
		}
	}

	private void ticked(String statement) throws IOException {
		ensure(30);
		box(MARGIN, y - 1.5f, 10, true);
		paragraph(statement, INK, 18);
		y -= 5;
	}

	/** Blank lines for the applicant to sign and date by hand. */
	private void signatureBlock() throws IOException {
		ensure(205);
		section("Signature");
		paragraph("Please check the details above, then sign and date this application. Return the signed copy to us "
				+ "by email to " + EMAIL + ", or deliver it to our office.", MUTED, 0);
		y -= 46;
		float dateX = MARGIN + CONTENT_WIDTH - 150;
		text(regular, 16, MUTED, MARGIN, y + 4, "\u00d7");
		signLine(MARGIN, dateX - 30 - MARGIN, "Signature of main member");
		signLine(dateX, 150, "Date");
		y -= 44;
		signLine(MARGIN, dateX - 30 - MARGIN, "Full name");
		signLine(dateX, 150, "Place signed");
		y -= 50;

		out.setStrokingColor(LINE);
		out.setLineWidth(0.75f);
		out.addRect(MARGIN, y - 30, CONTENT_WIDTH, 40);
		out.stroke();
		text(bold, 8, MUTED, MARGIN + 8, y - 2, "FOR OFFICE USE");
		text(regular, 9, MUTED, MARGIN + 8, y - 20, "Signed copy received on ____________________");
		text(regular, 9, MUTED, MARGIN + 270, y - 20, "Checked by ____________________");
		y -= 40;
	}

	private void signLine(float x, float length, String caption) throws IOException {
		out.setStrokingColor(INK);
		out.setLineWidth(0.75f);
		out.moveTo(x, y);
		out.lineTo(x + length, y);
		out.stroke();
		text(regular, 8.5f, MUTED, x, y - 11, caption);
	}

	private void box(float x, float bottom, float size, boolean ticked) throws IOException {
		out.setStrokingColor(INK);
		out.setLineWidth(0.9f);
		out.addRect(x, bottom, size, size);
		out.stroke();
		if (ticked) {
			out.setLineWidth(1.6f);
			out.moveTo(x + 2, bottom + size * 0.5f);
			out.lineTo(x + size * 0.42f, bottom + 2);
			out.lineTo(x + size - 1.5f, bottom + size - 1.5f);
			out.stroke();
		}
	}

	private void rule(Color color, float width) throws IOException {
		out.setStrokingColor(color);
		out.setLineWidth(width);
		out.moveTo(MARGIN, y);
		out.lineTo(PAGE_WIDTH - MARGIN, y);
		out.stroke();
	}

	private void footers(String reference) throws IOException {
		int total = doc.getNumberOfPages();
		for (int i = 0; i < total; i++) {
			try (PDPageContentStream footer = new PDPageContentStream(doc, doc.getPage(i), AppendMode.APPEND, true,
					true)) {
				out = footer;
				y = 46;
				rule(LINE, 0.5f);
				text(regular, 8, MUTED, MARGIN, 34, NAME + "  \u00b7  Application " + reference);
				String page = "Page " + (i + 1) + " of " + total;
				text(regular, 8, MUTED, PAGE_WIDTH - MARGIN - width(regular, 8, page), 34, page);
			}
		}
	}

	private void text(PDType1Font font, float size, Color color, float x, float baseline, String value)
			throws IOException {
		out.beginText();
		out.setFont(font, size);
		out.setNonStrokingColor(color);
		out.newLineAtOffset(x, baseline);
		out.showText(safe(font, value));
		out.endText();
	}

	// ---------------------------------------------------------------- text helpers

	/** The built-in PDF fonts cover Western characters only: anything else (an emoji, say) becomes "?". */
	private static String safe(PDType1Font font, String value) {
		StringBuilder b = new StringBuilder();
		(value == null ? "" : value).codePoints().forEach(cp -> {
			String c = Character.isWhitespace(cp) ? " " : new String(Character.toChars(cp));
			try {
				font.encode(c);
				b.append(c);
			}
			catch (IOException | IllegalArgumentException ex) {
				b.append('?');
			}
		});
		return b.toString();
	}

	private static float width(PDType1Font font, float size, String value) throws IOException {
		return font.getStringWidth(safe(font, value)) / 1000 * size;
	}

	private static List<String> wrap(PDType1Font font, float size, String value, float maxWidth) throws IOException {
		List<String> lines = new ArrayList<>();
		StringBuilder line = new StringBuilder();
		for (String word : value.trim().split("\\s+")) {
			while (width(font, size, word) > maxWidth && word.length() > 1) { // one very long word: break it
				int cut = word.length() - 1;
				while (cut > 1 && width(font, size, word.substring(0, cut)) > maxWidth) {
					cut--;
				}
				if (!line.isEmpty()) {
					lines.add(line.toString());
					line.setLength(0);
				}
				lines.add(word.substring(0, cut));
				word = word.substring(cut);
			}
			String candidate = line.isEmpty() ? word : line + " " + word;
			if (width(font, size, candidate) > maxWidth && !line.isEmpty()) {
				lines.add(line.toString());
				line.setLength(0);
				line.append(word);
			}
			else {
				line.setLength(0);
				line.append(candidate);
			}
		}
		if (!line.isEmpty() || lines.isEmpty()) {
			lines.add(line.toString());
		}
		return lines;
	}

	/** Shortens {@code value} with an ellipsis so it fits in a table cell. */
	private static String fit(PDType1Font font, float size, String value, float maxWidth) throws IOException {
		if (width(font, size, value) <= maxWidth) {
			return value;
		}
		String cut = value;
		while (cut.length() > 1 && width(font, size, cut + "\u2026") > maxWidth) {
			cut = cut.substring(0, cut.length() - 1);
		}
		return cut + "\u2026";
	}

	private static boolean blank(String value) {
		return value == null || value.isBlank();
	}

	private static String join(String separator, String... parts) {
		return Arrays.stream(parts).filter(p -> !blank(p)).map(String::trim).collect(Collectors.joining(separator));
	}

	private static String label(List<Option> options, String value) {
		return options.stream().filter(o -> o.value().equals(value)).map(Option::label).findFirst().orElse(value);
	}

	private static String date(LocalDate date) {
		return date == null ? "" : DATE.format(date);
	}

	private static String money(int rands) {
		return "R" + String.format(Locale.ROOT, "%,d", rands).replace(',', ' ');
	}

}
