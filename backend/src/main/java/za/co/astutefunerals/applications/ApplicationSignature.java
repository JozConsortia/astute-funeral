package za.co.astutefunerals.applications;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * The signature image of an application. Kept in its own table, keyed by the application's id, so that lists,
 * searches and the Excel export never load the image bytes. Who signed and when is on {@link PolicyApplication}.
 */
@Entity
@Table(name = "application_signatures")
public class ApplicationSignature {

	@Id
	private Long applicationId;

	// bytea, not the dialect's default: H2 in PostgreSQL mode (the local database) refuses "blob", and bytea is
	// both PostgreSQL's own binary type and one H2 understands. Size is limited by SignatureImage.
	@Column(nullable = false, columnDefinition = "bytea")
	private byte[] image;

	@Column(nullable = false, length = 20)
	private String contentType;

	protected ApplicationSignature() {
	}

	ApplicationSignature(Long applicationId, SignatureImage image) {
		this.applicationId = applicationId;
		this.image = image.bytes();
		this.contentType = image.contentType();
	}

	public Long getApplicationId() {
		return applicationId;
	}

	public byte[] getImage() {
		return image;
	}

	public String getContentType() {
		return contentType;
	}

}
