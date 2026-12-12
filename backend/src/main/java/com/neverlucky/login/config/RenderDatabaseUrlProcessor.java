package com.neverlucky.login.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Converts Render's auto-provided DATABASE_URL (postgres://user:pass@host/db)
 * into Spring datasource properties so the app starts without manual JDBC URL config.
 * Runs before beans are created; only acts when SPRING_DATASOURCE_URL is not already set.
 */
public class RenderDatabaseUrlProcessor implements EnvironmentPostProcessor, Ordered {

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE - 10;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String existing = environment.getProperty("SPRING_DATASOURCE_URL", "");
        if (!existing.isBlank() && existing.startsWith("jdbc:")) {
            return;
        }

        String rawUrl = environment.getProperty("DATABASE_URL", "");
        if (rawUrl.isBlank()) {
            return;
        }

        try {
            // Render provides: postgresql://user:pass@host:5432/dbname
            // Strip longer prefix first to avoid "postgres://" partially matching "postgresql://"
            String stripped = rawUrl
                    .replaceFirst("^postgresql://", "")
                    .replaceFirst("^postgres://", "");
            // stripped: user:pass@host:5432/dbname

            int atIdx = stripped.lastIndexOf('@');
            String userInfo = stripped.substring(0, atIdx);
            String hostPath = stripped.substring(atIdx + 1);

            String[] userParts = userInfo.split(":", 2);
            String user = userParts[0];
            String password = userParts.length > 1 ? userParts[1] : "";

            int slashIdx = hostPath.indexOf('/');
            String hostPort = hostPath.substring(0, slashIdx);
            String dbname = hostPath.substring(slashIdx + 1);

            String jdbcUrl = String.format("jdbc:postgresql://%s/%s?sslmode=require", hostPort, dbname);

            Map<String, Object> props = new LinkedHashMap<>();
            props.put("SPRING_DATASOURCE_URL", jdbcUrl);
            props.put("spring.datasource.url", jdbcUrl);
            props.put("spring.datasource.username", user);
            props.put("spring.datasource.password", password);

            environment.getPropertySources().addFirst(
                    new MapPropertySource("render-database-url", props));

        } catch (Exception ignored) {
            // Parsing failed — let Spring Boot fail naturally with a clear datasource error
        }
    }
}
