package za.co.astutefunerals.admin;

import java.time.Clock;
import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import za.co.astutefunerals.config.AppProperties;

/**
 * Creates the first super admin from configuration when the database has none, and upgrades
 * accounts created before roles existed.
 */
@Component
class AdminSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

	private final AdminUserRepository admins;

	private final PasswordEncoder encoder;

	private final AppProperties properties;

	private final Clock clock;

	AdminSeeder(AdminUserRepository admins, PasswordEncoder encoder, AppProperties properties, Clock clock) {
		this.admins = admins;
		this.encoder = encoder;
		this.properties = properties;
		this.clock = clock;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (admins.count() > 0) {
			admins.findAll().forEach(AdminUser::upgradeLegacyRow);
			if (properties.admin().reset()) {
				resetForgottenPassword();
			}
			return;
		}
		String username = properties.admin().username();
		String password = properties.admin().password();
		boolean generated = password == null || password.isBlank();
		if (generated) {
			password = PasswordPolicy.generate();
			log.warn("No ADMIN_PASSWORD set - generated temporary super admin login: username '{}' password '{}'. "
					+ "Sign in at /admin and you will be asked to choose your own password.", username, password);
		}
		AdminUser admin = new AdminUser(username, encoder.encode(password), "Super Administrator", null,
				AdminRole.SUPER_ADMIN, Instant.now(clock));
		admin.setMustChangePassword(generated);
		admins.save(admin);
		log.info("Created super admin account '{}'", username);
	}

	/**
	 * Recovery for a forgotten super admin password (ADMIN_RESET=true): only someone who can start the server can do
	 * this. The account gets a new temporary password, is made an active super admin, and must choose its own
	 * password at the next sign-in. Applications, messages and other users are untouched.
	 */
	private void resetForgottenPassword() {
		String username = properties.admin().username();
		String password = PasswordPolicy.generate();
		AdminUser admin = admins.findByUsernameIgnoreCase(username).orElse(null);
		if (admin == null) {
			admin = new AdminUser(username, encoder.encode(password), "Super Administrator", null,
					AdminRole.SUPER_ADMIN, Instant.now(clock));
		}
		admin.setPasswordHash(encoder.encode(password));
		admin.setRole(AdminRole.SUPER_ADMIN);
		admin.setActive(true);
		admin.setMustChangePassword(true);
		admins.save(admin);
		log.warn("ADMIN_RESET is set - super admin '{}' has a new temporary password: '{}'. Sign in at /admin and "
				+ "choose your own password, then remove ADMIN_RESET so the next restart doesn't reset it again.",
				admin.getUsername(), password);
	}

}
