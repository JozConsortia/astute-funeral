package za.co.astutefunerals.applications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import za.co.astutefunerals.applications.ApplicationRequest.BeneficiaryRequest;
import za.co.astutefunerals.applications.ApplicationService.Device;
import za.co.astutefunerals.applications.ApplicationService.Filter;
import za.co.astutefunerals.applications.ApplicationViews.Detail;
import za.co.astutefunerals.applications.ApplicationViews.SignatureRequest;
import za.co.astutefunerals.domain.ApplicationSource;
import za.co.astutefunerals.domain.SignatureType;
import za.co.astutefunerals.web.ValidationException;

/**
 * Signing online, and staff adding the signature of a client captured without one. Runs on H2 in PostgreSQL mode, like
 * the local database, so column types it refuses (such as "blob") fail here and not on start-up.
 */
@SpringBootTest(properties = { "spring.datasource.url=jdbc:h2:mem:signatures;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE", "app.admin.password=test-password" })
class SignatureFlowTest {

	@Autowired
	ApplicationService service;

	private static ApplicationRequest request(String firstName, String signature) {
		return new ApplicationRequest("single", "Mr", firstName, "Mokoena", "8501015800088", "1985-01-01", "male",
				"married", "082 123 4567", "", "thabo@example.com", "12 Oak Street", "Soweto", "Gauteng", "1804", List.of(),
				new BeneficiaryRequest("Lerato", "Mokoena", "8703030800081", "Wife", "083 555 1234"), "DEBIT_ORDER", "25",
				"BURIAL_SERVICE", true, true, signature, null);
	}

	private Detail find(String reference) {
		return service.searchAll(Filter.of(reference, null, null, null)).get(0);
	}

	@Test
	void onlineSignatureIsStoredWithWhereItCameFrom() {
		String reference = service.submit(request("Online", TestSignatures.DRAWN), ApplicationSource.WEBSITE, null,
				new Device("196.25.1.1", "Mozilla/5.0 (Android)"));

		Detail app = find(reference);
		assertThat(app.signatureType()).isEqualTo(SignatureType.DRAWN);
		assertThat(app.signedName()).isEqualTo("Online Mokoena");
		assertThat(app.signedAt()).isNotNull();
		assertThat(app.signedIp()).isEqualTo("196.25.1.1");
		assertThat(app.signedDevice()).isEqualTo("Mozilla/5.0 (Android)");
		assertThat(app.signatureRecordedBy()).isNull();
		assertThat(service.signature(app.id())).get()
			.satisfies(s -> assertThat(s.getContentType()).isEqualTo("image/png"));
	}

	@Test
	void staffAddThePaperSignatureLaterAndItCannotBeReplaced() {
		String reference = service.submit(request("Phone", null), ApplicationSource.ADMIN, "Naledi");
		Detail unsigned = find(reference);
		assertThat(unsigned.signatureType()).isNull();
		assertThat(service.signature(unsigned.id())).isEmpty();

		assertThatThrownBy(() -> service.addSignature(unsigned.id(), new SignatureRequest("PAPER", "data:image/png;base64,xx"),
				"Naledi", Device.UNKNOWN))
			.isInstanceOf(ValidationException.class);

		service.addSignature(unsigned.id(), new SignatureRequest("PAPER", TestSignatures.PAPER), "Naledi",
				new Device("10.0.0.5", "Office PC"));
		Detail signed = find(reference);
		assertThat(signed.signatureType()).isEqualTo(SignatureType.PAPER);
		assertThat(signed.signatureRecordedBy()).isEqualTo("Naledi");
		assertThat(service.signature(signed.id())).get()
			.satisfies(s -> assertThat(s.getContentType()).isEqualTo("image/jpeg"));

		assertThatThrownBy(() -> service.addSignature(signed.id(), new SignatureRequest("DRAWN", TestSignatures.DRAWN),
				"Someone", Device.UNKNOWN))
			.isInstanceOf(ResponseStatusException.class);

		service.delete(signed.id());
		assertThat(service.signature(signed.id())).isEmpty();
	}

}
