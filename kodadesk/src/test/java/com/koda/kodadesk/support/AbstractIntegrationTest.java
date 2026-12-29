package com.koda.kodadesk.support;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.postgresql.PostgreSQLContainer;

import com.koda.kodadesk.auth.enums.RoleCode;
import com.koda.kodadesk.auth.models.User;
import com.koda.kodadesk.auth.repositories.RoleRepository;
import com.koda.kodadesk.auth.repositories.UserRepository;
import com.koda.kodadesk.category.models.Category;
import com.koda.kodadesk.category.repositories.CategoryRepository;
import com.koda.kodadesk.supportteam.models.SupportTeam;
import com.koda.kodadesk.supportteam.repositories.SupportTeamRepository;
import com.koda.kodadesk.supportteammember.enums.TeamMemberRole;
import com.koda.kodadesk.supportteammember.models.SupportTeamMember;
import com.koda.kodadesk.supportteammember.repositories.SupportTeamMemberRepository;

import jakarta.servlet.http.Cookie;
import tools.jackson.databind.ObjectMapper;

/**
 * Shared Spring context for integration tests.
 *
 * Database resolution:
 * - If TEST_DB_URL is set (with TEST_DB_USERNAME / TEST_DB_PASSWORD), that
 * PostgreSQL database is used directly. Use a dedicated, disposable database.
 * - Otherwise a PostgreSQL Testcontainer is started (requires Docker).
 *
 * A fixed JWT secret is supplied so the suite runs without a local .env file.
 *
 * Fixture helpers commit their data (no surrounding test transaction) because
 * AFTER_COMMIT listeners and async CSV streaming only see committed rows. Every
 * fixture uses a unique suffix so tests stay independent across runs.
 */
@SpringBootTest(properties = {
        "kodadesk.jwt.secret-base64=dGVzdC1vbmx5LWp3dC1zZWNyZXQta2V5LWZvci1rb2RhZGVzay0zMmJ5dGVz",
        "kodadesk.storage.root-directory=${java.io.tmpdir}/kodadesk-test-storage",
        "kodadesk.notification.base-url=http://127.0.0.1:1"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    protected static final String PASSWORD = "PasswordKuat123!";

    private static PostgreSQLContainer postgres;

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        String externalUrl = System.getenv("TEST_DB_URL");
        if (externalUrl != null && !externalUrl.isBlank()) {
            registry.add("spring.datasource.url", () -> externalUrl);
            registry.add("spring.datasource.username", () -> System.getenv("TEST_DB_USERNAME"));
            registry.add("spring.datasource.password", () -> System.getenv("TEST_DB_PASSWORD"));
            return;
        }

        if (postgres == null) {
            postgres = new PostgreSQLContainer("postgres:18")
                    .withDatabaseName("kodaticket_test")
                    .withUsername("test_user")
                    .withPassword("test_pass");
            postgres.start();
        }
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    protected MockMvc mockMvc;
    @Autowired
    protected ObjectMapper objectMapper;
    @Autowired
    protected JdbcTemplate jdbcTemplate;
    @Autowired
    protected TransactionTemplate transactionTemplate;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private RoleRepository roleRepository;
    @Autowired
    private SupportTeamRepository supportTeamRepository;
    @Autowired
    private SupportTeamMemberRepository memberRepository;
    @Autowired
    private CategoryRepository categoryRepository;

    protected static String uniqueSuffix() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    protected User createUser(String label, RoleCode role) {
        String suffix = uniqueSuffix();
        return transactionTemplate.execute(status -> {
            var roleEntity = roleRepository.findByCode(role).orElseThrow();
            return userRepository.save(new User(
                    label + "." + suffix,
                    "EMP-" + suffix,
                    label + " " + suffix,
                    label + "." + suffix + "@test.local",
                    "081200000000",
                    passwordEncoder.encode(PASSWORD),
                    roleEntity));
        });
    }

    protected void grantRole(User user, RoleCode role) {
        transactionTemplate.executeWithoutResult(status -> {
            User managed = userRepository.findById(user.getId()).orElseThrow();
            managed.assignRole(roleRepository.findByCode(role).orElseThrow());
        });
    }

    protected SupportTeam createTeam(String label) {
        String suffix = uniqueSuffix().toUpperCase();
        return supportTeamRepository.save(new SupportTeam(
                "T" + suffix,
                label + " " + suffix,
                "Integration test team"));
    }

    protected void addMember(SupportTeam team, User user, TeamMemberRole role) {
        memberRepository.save(new SupportTeamMember(team, user, role));
    }

    protected Category createCategory(SupportTeam team, String label, boolean requiresApproval) {
        String suffix = uniqueSuffix().toUpperCase();
        return categoryRepository.save(new Category(
                team,
                "C" + suffix,
                label + " " + suffix,
                "Integration test category",
                requiresApproval));
    }

    /** Logs in through the real endpoint and returns the HttpOnly access_token cookie. */
    protected Cookie login(User user) throws Exception {
        Cookie cookie = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "%s"}
                        """.formatted(user.getEmail(), PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("access_token");
        assertThat(cookie).as("access_token cookie").isNotNull();
        return new Cookie(cookie.getName(), cookie.getValue());
    }

    protected long createTicket(Cookie requester, long categoryId, String title) throws Exception {
        String body = mockMvc.perform(post("/api/tickets")
                .cookie(requester)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "categoryId": %d,
                          "title": "%s",
                          "description": "Integration test ticket",
                          "ticketType": "SERVICE_REQUEST",
                          "priority": "MEDIUM"
                        }
                        """.formatted(categoryId, title.replace("\"", "\\\""))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }
}
