package za.co.astutefunerals.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;

import za.co.astutefunerals.config.AppProperties;

/** ADMIN_RESET=true gets a locked-out super admin back in, with a new temporary password. */
@SpringBootTest(properties = { "spring.datasource.url=jdbc:h2:mem:admin-reset", "app.admin.password=Known-Pass!2026",
		"app.address-search.photon=false" })
class AdminResetTest {

	@Autowired
	AdminUserRepository admins;

	@Autowired
	PasswordEncoder encoder;

	@Autowired
	AppProperties properties;

	@Autowired
	Clock clock;

	@Test
	void givesTheSuperAdminANewTemporaryPasswordAndLeavesOthersAlone() {
		AdminUser admin = admins.findByUsernameIgnoreCase("admin").orElseThrow();
		admin.setRole(AdminRole.ADMIN); // e.g. accidentally demoted and deactivated
		admin.setActive(false);
		admins.save(admin);
		long before = admins.count();

		AppProperties withReset = new AppProperties(properties.siteUrl(),
				new AppProperties.Admin("admin", null, true), properties.plans());
		new AdminSeeder(admins, encoder, withReset, clock).run(null);

		AdminUser reset = admins.findByUsernameIgnoreCase("admin").orElseThrow();
		assertThat(encoder.matches("Known-Pass!2026", reset.getPasswordHash())).as("old password stops working").isFalse();
		assertThat(reset.isMustChangePassword()).isTrue();
		assertThat(reset.isActive()).isTrue();
		assertThat(reset.getRole()).isEqualTo(AdminRole.SUPER_ADMIN);
		assertThat(admins.count()).isEqualTo(before);
		assertThat(List.of(reset.getUsername())).containsExactly("admin");
	}

}
