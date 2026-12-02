package za.co.astutefunerals.web;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Bad requests get a clear 4xx answer, never a 500 "something went wrong". */
@SpringBootTest(properties = { "spring.datasource.url=jdbc:h2:mem:api-errors", "app.admin.password=test-password",
		"app.address-search.photon=false" })
@AutoConfigureMockMvc
class ApiErrorsTest {

	@Autowired
	MockMvc mvc;

	@Test
	void anEmptyApplicationListsWhatIsMissing() throws Exception {
		mvc.perform(post("/api/applications").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.errors.firstName").exists())
			.andExpect(jsonPath("$.errors.plan").exists());
	}

	@Test
	void anApplicationWithAnEmptyFamilyMemberListsWhatIsMissing() throws Exception {
		mvc.perform(post("/api/applications").with(csrf()).contentType(MediaType.APPLICATION_JSON)
			.content("{\"dependants\":[null],\"beneficiary\":null}"))
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.errors['dependants.0.relationship']").exists());
	}

	@Test
	void aWrongMethodIs405() throws Exception {
		mvc.perform(put("/api/contact").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
			.andExpect(status().isMethodNotAllowed());
	}

	@Test
	void aWordWhereANumberBelongsIs400() throws Exception {
		mvc.perform(get("/api/admin/applications/abc").with(user("admin").roles("ADMIN")))
			.andExpect(status().isBadRequest());
		mvc.perform(get("/api/admin/applications").param("page", "abc").with(user("admin").roles("ADMIN")))
			.andExpect(status().isBadRequest());
	}

}
