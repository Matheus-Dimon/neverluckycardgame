# Build stage
FROM eclipse-temurin:17-jdk-noble AS builder

WORKDIR /app

# Maven wrapper e pom.xml primeiro: as dependências descem numa camada só delas, que o Docker
# reaproveita enquanto o pom.xml não muda (mexer só no código não baixa tudo de novo).
# O "package" sem código roda o mesmo ciclo da montagem e baixa exatamente o que ela usa.
# Não troque por dependency:go-offline: ele ignora as versões que o Spring Boot fixa e baixa outras.
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .
RUN chmod +x mvnw && ./mvnw -B -ntp clean package -DskipTests -Dspring-boot.repackage.skip=true

# Copy source code (o .dockerignore deixa os testes de fora: quem roda os testes é a CI)
COPY src src

# Build the application
RUN ./mvnw -B -ntp clean package -DskipTests

# Runtime stage
FROM eclipse-temurin:17-jre-noble

WORKDIR /app

# O servidor roda sem root: um usuário de sistema, sem senha nem shell, que só lê o JAR (que é do root).
RUN useradd --system --create-home --shell /usr/sbin/nologin neverlucky

# Copy the JAR file from the builder stage
COPY --from=builder /app/target/*.jar app.jar

USER neverlucky

EXPOSE ${PORT:-8080}
# Orçamento para a instância de 512 MB do Render (RAM total, não só heap):
# heap 192 + metaspace 128 + código 48 + direct 16 + stacks ~16 + JVM ~45 = ~445 MB no pior caso.
# Só C1 (TieredStopAtLevel=1): o C2 custa ~150 MB e triplica o startup com 0.15 CPU.
# A aplicação usa ~100 MB de metaspace: não reduza MaxMetaspaceSize para 96m.
ENV JAVA_OPTS="-Xms64m -Xmx192m -XX:MaxMetaspaceSize=128m -XX:ReservedCodeCacheSize=48m -XX:MaxDirectMemorySize=16m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar --spring.profiles.active=${SPRING_PROFILES_ACTIVE:-prod}"]
