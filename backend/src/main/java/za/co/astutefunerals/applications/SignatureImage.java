package za.co.astutefunerals.applications;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.Iterator;
import java.util.Optional;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;

/**
 * A checked signature image, ready to store.
 *
 * <p>
 * The browser sends a {@code data:} URL. It is decoded, its size and pixel dimensions are checked before the pixels
 * are read (so a tiny file claiming to be 50 000 pixels wide is refused), and it is drawn into a fresh image and
 * encoded again: whatever else the uploaded file carried (metadata, a script disguised as an image) is not kept.
 * A drawn signature must also have enough ink in it, so an empty box is refused.
 */
public record SignatureImage(byte[] bytes, String contentType) {

	/** Largest image kept: a drawn PNG is a few kilobytes, a photo of a paper form a few hundred. */
	static final int MAX_STORED_BYTES = 3_000_000;

	private static final int MAX_DRAWN_BYTES = 500_000;

	private static final int MAX_PAPER_BYTES = 3_000_000;

	private static final int MAX_SIDE = 4000;

	/** Dark, opaque pixels a drawn signature needs: a short scribble has a few hundred, an empty box none. */
	private static final int MIN_INK_PIXELS = 150;

	private static final String PNG = "data:image/png;base64,";

	private static final String JPEG = "data:image/jpeg;base64,";

	private static final String PDF = "data:application/pdf;base64,";

	/** A scanned application of a few pages is usually well under this. */
	private static final int MAX_PDF_BYTES = 8_000_000;

	private static final int MAX_PDF_PAGES = 20;

	/** A signature drawn on screen: a PNG with enough ink. Empty if it isn't one. */
	public static Optional<SignatureImage> drawn(String dataUrl) {
		if (dataUrl == null || !dataUrl.startsWith(PNG)) {
			return Optional.empty();
		}
		return read(dataUrl.substring(PNG.length()), MAX_DRAWN_BYTES)
			.filter(image -> inkPixels(image) >= MIN_INK_PIXELS)
			.flatMap(image -> encode(image, "png", "image/png"));
	}

	/**
	 * The signed paper application: a photo or scan (PNG or JPEG, stored as JPEG) or a PDF (stored as sent, once it
	 * opens as a PDF). Empty if it isn't one.
	 */
	public static Optional<SignatureImage> paper(String dataUrl) {
		String base64;
		if (dataUrl != null && dataUrl.startsWith(PDF)) {
			return pdf(dataUrl.substring(PDF.length()));
		}
		if (dataUrl != null && dataUrl.startsWith(PNG)) {
			base64 = dataUrl.substring(PNG.length());
		}
		else if (dataUrl != null && dataUrl.startsWith(JPEG)) {
			base64 = dataUrl.substring(JPEG.length());
		}
		else {
			return Optional.empty();
		}
		return read(base64, MAX_PAPER_BYTES).map(SignatureImage::onWhite)
			.flatMap(image -> encode(image, "jpeg", "image/jpeg"));
	}

	private static Optional<SignatureImage> pdf(String base64) {
		if (base64.length() > MAX_PDF_BYTES / 3 * 4 + 4) {
			return Optional.empty();
		}
		byte[] bytes;
		try {
			bytes = Base64.getDecoder().decode(base64);
		}
		catch (IllegalArgumentException ex) {
			return Optional.empty();
		}
		try (PDDocument pdf = Loader.loadPDF(bytes)) {
			int pages = pdf.getNumberOfPages();
			if (pages < 1 || pages > MAX_PDF_PAGES || pdf.isEncrypted()) {
				return Optional.empty();
			}
		}
		catch (IOException | RuntimeException ex) {
			return Optional.empty(); // not a PDF, or a damaged one
		}
		return Optional.of(new SignatureImage(bytes, "application/pdf"));
	}

	private static Optional<BufferedImage> read(String base64, int maxBytes) {
		// Base64 is 4 characters for every 3 bytes; refuse an oversized upload before decoding it.
		if (base64.length() > maxBytes / 3 * 4 + 4) {
			return Optional.empty();
		}
		byte[] bytes;
		try {
			bytes = Base64.getDecoder().decode(base64);
		}
		catch (IllegalArgumentException ex) {
			return Optional.empty();
		}
		try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
			Iterator<ImageReader> readers = in == null ? null : ImageIO.getImageReaders(in);
			if (readers == null || !readers.hasNext()) {
				return Optional.empty();
			}
			ImageReader reader = readers.next();
			try {
				reader.setInput(in, true, true);
				int width = reader.getWidth(0);
				int height = reader.getHeight(0);
				if (width < 1 || height < 1 || width > MAX_SIDE || height > MAX_SIDE) {
					return Optional.empty();
				}
				return Optional.of(reader.read(0));
			}
			finally {
				reader.dispose();
			}
		}
		catch (IOException | RuntimeException ex) {
			return Optional.empty(); // corrupt or unsupported image
		}
	}

	private static int inkPixels(BufferedImage image) {
		int ink = 0;
		for (int y = 0; y < image.getHeight(); y++) {
			for (int x = 0; x < image.getWidth(); x++) {
				int argb = image.getRGB(x, y);
				int alpha = argb >>> 24;
				int r = (argb >> 16) & 0xff;
				int g = (argb >> 8) & 0xff;
				int b = argb & 0xff;
				if (alpha > 64 && (r * 299 + g * 587 + b * 114) / 1000 < 160) {
					ink++;
				}
			}
		}
		return ink;
	}

	/** JPEG has no transparency: paint the image onto white first. */
	private static BufferedImage onWhite(BufferedImage image) {
		BufferedImage rgb = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_RGB);
		Graphics2D g = rgb.createGraphics();
		g.setColor(Color.WHITE);
		g.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
		g.drawImage(image, 0, 0, null);
		g.dispose();
		return rgb;
	}

	private static Optional<SignatureImage> encode(BufferedImage image, String format, String contentType) {
		BufferedImage clean;
		if ("png".equals(format)) {
			clean = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_ARGB);
			Graphics2D g = clean.createGraphics();
			g.drawImage(image, 0, 0, null);
			g.dispose();
		}
		else {
			clean = image;
		}
		try {
			ByteArrayOutputStream out = new ByteArrayOutputStream();
			if (!ImageIO.write(clean, format, out) || out.size() > MAX_STORED_BYTES) {
				return Optional.empty();
			}
			return Optional.of(new SignatureImage(out.toByteArray(), contentType));
		}
		catch (IOException ex) {
			return Optional.empty();
		}
	}

}
