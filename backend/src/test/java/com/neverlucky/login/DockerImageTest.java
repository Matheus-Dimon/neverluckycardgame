package com.neverlucky.login;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The image Render builds from backend/Dockerfile: an Ubuntu that still gets updates, a server
 * without root, the dependencies in a layer of their own and the JVM inside the 512 MB instance.
 */
class DockerImageTest {

    private static final Path HERE = Path.of(System.getProperty("basedir", "."));

    /** The lines that mean something in a Docker file: no comments, no blank lines. */
    private static List<String> rules(String file) throws IOException {
        return Files.readAllLines(HERE.resolve(file)).stream()
                .map(String::strip)
                .filter(line -> !line.isEmpty() && !line.startsWith("#"))
                .toList();
    }

    /** The instructions after the last FROM: what the image that runs is made of. */
    private static List<String> runtimeStage() throws IOException {
        List<String> all = rules("Dockerfile");
        int last = 0;
        for (int i = 0; i < all.size(); i++) {
            if (all.get(i).startsWith("FROM ")) last = i;
        }
        return all.subList(last, all.size());
    }

    @Test
    void theServerDoesNotRunAsRoot() throws IOException {
        List<String> users = runtimeStage().stream().filter(line -> line.startsWith("USER ")).toList();

        assertThat(users).as("USER in the stage that runs").isNotEmpty();
        String user = users.get(users.size() - 1).substring("USER ".length()).strip();
        assertThat(user).isNotIn("root", "0", "0:0", "root:root");
    }

    @Test
    void bothStagesUseAnUbuntuThatStillGetsUpdates() throws IOException {
        List<String> bases = rules("Dockerfile").stream().filter(line -> line.startsWith("FROM ")).toList();

        assertThat(bases).hasSize(2);
        // Ubuntu 20.04 (focal) left standard support in 2025: its Temurin images no longer change.
        assertThat(bases).allSatisfy(from -> assertThat(from).doesNotContainPattern("-(xenial|bionic|focal)\\b"));
        // Java 17, as the code: the JDK only builds, the image that runs has only the JRE.
        assertThat(bases.get(0)).startsWith("FROM eclipse-temurin:17-jdk-");
        assertThat(bases.get(1)).startsWith("FROM eclipse-temurin:17-jre-");
    }

    @Test
    void theDependenciesDownloadBeforeTheCodeArrives() throws IOException {
        List<String> all = rules("Dockerfile");
        int code = all.indexOf("COPY src src");

        assertThat(code).as("COPY src src").isPositive();
        List<String> before = all.subList(0, code);
        // A change only in src/ reuses the layer with every download in it.
        assertThat(before).anyMatch(line -> line.startsWith("COPY pom.xml"));
        assertThat(before).anyMatch(line -> line.startsWith("RUN ") && line.contains("./mvnw"));
    }

    @Test
    void theJvmStaysInsideTheMemoryOfTheInstance() throws IOException {
        String options = runtimeStage().stream()
                .filter(line -> line.startsWith("ENV JAVA_OPTS="))
                .findFirst().orElse("");

        assertThat(options).contains("-Xms64m", "-Xmx192m", "-XX:MaxMetaspaceSize=128m",
                "-XX:ReservedCodeCacheSize=48m", "-XX:MaxDirectMemorySize=16m", "-Xss512k",
                "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1");
        assertThat(runtimeStage()).anyMatch(line -> line.startsWith("ENTRYPOINT") && line.contains("java $JAVA_OPTS"));
    }

    @Test
    void theBuildGetsOnlyWhatTheImageUses() throws IOException {
        assertThat(HERE.resolve(".dockerignore")).exists();
        List<String> ignore = rules(".dockerignore");

        // Everything out first, then back only what the Dockerfile copies: a local target/ or a
        // stray .env never reaches the build, and the tests (run by the CI) stay out of it.
        assertThat(ignore.get(0)).isEqualTo("*");
        assertThat(ignore.stream().filter(rule -> rule.startsWith("!")))
                .containsExactlyInAnyOrder("!mvnw", "!.mvn", "!pom.xml", "!src");
        assertThat(ignore.indexOf("src/test")).isGreaterThan(ignore.indexOf("!src"));

        List<String> copied = rules("Dockerfile").stream()
                .filter(line -> line.startsWith("COPY ") && !line.startsWith("COPY --from"))
                .map(line -> line.split("\\s+")[1])
                .toList();
        assertThat(copied).containsExactly("mvnw", ".mvn", "pom.xml", "src");
    }
}
