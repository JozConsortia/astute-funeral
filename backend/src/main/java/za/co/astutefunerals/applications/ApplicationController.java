package za.co.astutefunerals.applications;

import java.time.Clock;
import java.time.LocalDate;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import za.co.astutefunerals.admin.AdminDirectory;
import za.co.astutefunerals.applications.ApplicationService.Device;
import za.co.astutefunerals.applications.ApplicationService.Filter;
import za.co.astutefunerals.applications.ApplicationViews.Created;
import za.co.astutefunerals.applications.ApplicationViews.Detail;
import za.co.astutefunerals.applications.ApplicationViews.PageResult;
import za.co.astutefunerals.applications.ApplicationViews.ReviewRequest;
import za.co.astutefunerals.applications.ApplicationViews.SignatureRequest;
import za.co.astutefunerals.applications.ApplicationViews.Stats;
import za.co.astutefunerals.applications.ApplicationViews.Summary;
import za.co.astutefunerals.domain.ApplicationSource;

@RestController
public class ApplicationController {

	private final ApplicationService service;

	private final AdminDirectory directory;

	private final Clock clock;

	public ApplicationController(ApplicationService service, AdminDirectory directory, Clock clock) {
		this.service = service;
		this.directory = directory;
		this.clock = clock;
	}

	// ---------------------------------------------------------------- public

	@PostMapping("/api/applications")
	@ResponseStatus(HttpStatus.CREATED)
	public Created apply(@RequestBody ApplicationRequest request, HttpServletRequest http) {
		if (request.website() != null && !request.website().isBlank()) {
			return new Created(service.newReference()); // honeypot hit: pretend success, store nothing
		}
		return new Created(service.submit(request, ApplicationSource.WEBSITE, null, device(http)));
	}

	/** The client's IP (behind a proxy, from its forwarded headers: see server.forward-headers-strategy) and browser. */
	private static Device device(HttpServletRequest http) {
		return new Device(http.getRemoteAddr(), http.getHeader(HttpHeaders.USER_AGENT));
	}

	// ---------------------------------------------------------------- admin

	@GetMapping("/api/admin/stats")
	public Stats stats() {
		return service.stats();
	}

	@GetMapping("/api/admin/applications")
	public PageResult<Summary> list(@RequestParam(required = false) String q,
			@RequestParam(required = false) String status, @RequestParam(required = false) String plan,
			@RequestParam(required = false) String period, @RequestParam(defaultValue = "1") int page) {
		return service.search(Filter.of(q, status, plan, period), page);
	}

	@GetMapping("/api/admin/applications.xlsx")
	public ResponseEntity<byte[]> export(@RequestParam(required = false) String q,
			@RequestParam(required = false) String status, @RequestParam(required = false) String plan,
			@RequestParam(required = false) String period) {
		byte[] xlsx = ExcelExporter.toXlsx(service.searchAll(Filter.of(q, status, plan, period)));
		return ResponseEntity.ok()
			.header(HttpHeaders.CONTENT_DISPOSITION,
					"attachment; filename=\"applications-" + LocalDate.now(clock) + ".xlsx\"") // SA date
			.contentType(MediaType.parseMediaType(ExcelExporter.CONTENT_TYPE))
			.body(xlsx);
	}

	@PostMapping("/api/admin/applications")
	@ResponseStatus(HttpStatus.CREATED)
	public Created capture(@RequestBody ApplicationRequest request, Authentication auth, HttpServletRequest http) {
		return new Created(service.submit(request, ApplicationSource.ADMIN, directory.displayName(auth), device(http)));
	}

	/** The application as a PDF, to send to the applicant to sign by hand. */
	@GetMapping("/api/admin/applications/{id}/application.pdf")
	public ResponseEntity<byte[]> pdf(@PathVariable long id) {
		Detail detail = service.get(id);
		return ResponseEntity.ok()
			.cacheControl(CacheControl.noStore().cachePrivate())
			.header(HttpHeaders.CONTENT_DISPOSITION,
					"attachment; filename=\"" + detail.reference() + "-application.pdf\"")
			.contentType(MediaType.parseMediaType(ApplicationPdf.CONTENT_TYPE))
			.body(ApplicationPdf.toPdf(detail));
	}

	/** The signature: a drawn PNG, or the signed application uploaded as a photo, scan or PDF. */
	@GetMapping("/api/admin/applications/{id}/signature")
	public ResponseEntity<byte[]> signature(@PathVariable long id) {
		return service.signature(id).map(s -> {
			ResponseEntity.BodyBuilder ok = ResponseEntity.ok()
				.cacheControl(CacheControl.noStore().cachePrivate())
				.contentType(MediaType.parseMediaType(s.getContentType()));
			if (ApplicationPdf.CONTENT_TYPE.equals(s.getContentType())) {
				ok.header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"signed-application.pdf\"");
			}
			return ok.body(s.getImage());
		}).orElseGet(() -> ResponseEntity.notFound().build());
	}

	@PostMapping("/api/admin/applications/{id}/signature")
	public void addSignature(@PathVariable long id, @RequestBody SignatureRequest request, Authentication auth,
			HttpServletRequest http) {
		service.addSignature(id, request, directory.displayName(auth), device(http));
	}

	@GetMapping("/api/admin/applications/{id}")
	public Detail get(@PathVariable long id) {
		return service.get(id);
	}

	@PatchMapping("/api/admin/applications/{id}")
	public void review(@PathVariable long id, @RequestBody ReviewRequest request, Authentication auth) {
		service.review(id, request, directory.displayName(auth));
	}

	@DeleteMapping("/api/admin/applications/{id}")
	public void delete(@PathVariable long id) {
		service.delete(id);
	}

}
