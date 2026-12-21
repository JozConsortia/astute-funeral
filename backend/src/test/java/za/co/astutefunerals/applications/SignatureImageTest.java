package za.co.astutefunerals.applications;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Base64;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;

class SignatureImageTest {

	@Test
	void acceptsADrawnSignatureAndStoresItAsAFreshPng() throws IOException {
		SignatureImage image = SignatureImage.drawn(TestSignatures.DRAWN).orElseThrow();

		assertThat(image.contentType()).isEqualTo("image/png");
		BufferedImage stored = ImageIO.read(new ByteArrayInputStream(image.bytes()));
		assertThat(stored.getWidth()).isEqualTo(600);
		assertThat(stored.getHeight()).isEqualTo(200);
	}

	@Test
	void refusesAnEmptyBox() {
		assertThat(SignatureImage.drawn(TestSignatures.BLANK)).isEmpty();
	}

	@Test
	void refusesThingsThatAreNotImages() {
		String script = "data:image/png;base64," + Base64.getEncoder().encodeToString("<script>".getBytes());
		assertThat(SignatureImage.drawn(script)).isEmpty();
		assertThat(SignatureImage.drawn("data:image/png;base64,not base64!")).isEmpty();
		assertThat(SignatureImage.drawn("data:text/html;base64,PGI+")).isEmpty();
		assertThat(SignatureImage.drawn(null)).isEmpty();
		// Drawn signatures are PNG only; JPEG is for photos of paper forms.
		assertThat(SignatureImage.drawn(TestSignatures.PAPER)).isEmpty();
	}

	@Test
	void refusesHugeImages() {
		String huge = TestSignatures.dataUrl(new BufferedImage(5000, 10, BufferedImage.TYPE_INT_ARGB), "png");
		assertThat(SignatureImage.drawn(huge)).isEmpty();
		assertThat(SignatureImage.paper("data:image/jpeg;base64," + "A".repeat(4_100_000))).isEmpty();
	}

	@Test
	void acceptsAPhotoOfAPaperFormAsJpeg() {
		assertThat(SignatureImage.paper(TestSignatures.PAPER).orElseThrow().contentType()).isEqualTo("image/jpeg");
		// A PNG photo with transparency is flattened onto white.
		assertThat(SignatureImage.paper(TestSignatures.DRAWN).orElseThrow().contentType()).isEqualTo("image/jpeg");
	}

}
