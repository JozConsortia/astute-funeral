package za.co.astutefunerals.applications;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Base64;

import javax.imageio.ImageIO;

/** Signature images for tests, as the browser sends them: {@code data:} URLs. */
public final class TestSignatures {

	/** A scribble drawn on a transparent canvas, like the signature pad produces. */
	public static final String DRAWN = dataUrl(drawing(true), "png");

	/** An empty, transparent canvas: nobody signed. */
	static final String BLANK = dataUrl(new BufferedImage(600, 200, BufferedImage.TYPE_INT_ARGB), "png");

	/** A photo of a signed paper page. */
	static final String PAPER = dataUrl(drawing(false), "jpeg");

	private TestSignatures() {
	}

	private static BufferedImage drawing(boolean transparent) {
		BufferedImage image = new BufferedImage(600, 200,
				transparent ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
		Graphics2D g = image.createGraphics();
		if (!transparent) {
			g.setColor(Color.WHITE);
			g.fillRect(0, 0, 600, 200);
		}
		g.setColor(new Color(17, 17, 17));
		g.setStroke(new BasicStroke(4));
		g.drawLine(40, 150, 200, 40);
		g.drawLine(200, 40, 300, 160);
		g.drawLine(300, 160, 520, 60);
		g.dispose();
		return image;
	}

	static String dataUrl(BufferedImage image, String format) {
		try {
			ByteArrayOutputStream out = new ByteArrayOutputStream();
			ImageIO.write(image, format, out);
			return "data:image/" + format + ";base64," + Base64.getEncoder().encodeToString(out.toByteArray());
		}
		catch (IOException ex) {
			throw new UncheckedIOException(ex);
		}
	}

}
