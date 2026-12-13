# Build stage
FROM eclipse-temurin:17-jdk-focal AS builder

WORKDIR /app

# Copy Maven wrapper and pom.xml
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .

# Copy source code
COPY src src

# Build the application
RUN chmod +x mvnw && ./mvnw clean package -DskipTests

# Runtime stage
FROM eclipse-temurin:17-jre-focal

WORKDIR /app

# Copy the JAR file from the builder stage
COPY --from=builder /app/target/*.jar app.jar

EXPOSE ${PORT:-8080}
# Orçamento para a instância de 512 MB do Render (RAM total, não só heap):
# heap 192 + metaspace 128 + código 48 + direct 16 + stacks ~16 + JVM ~45 = ~445 MB no pior caso.
# Só C1 (TieredStopAtLevel=1): o C2 custa ~150 MB e triplica o startup com 0.15 CPU.
# A aplicação usa ~100 MB de metaspace: não reduza MaxMetaspaceSize para 96m.
ENV JAVA_OPTS="-Xms64m -Xmx192m -XX:MaxMetaspaceSize=128m -XX:ReservedCodeCacheSize=48m -XX:MaxDirectMemorySize=16m -Xss512k -XX:+UseSerialGC -XX:TieredStopAtLevel=1"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar --spring.profiles.active=${SPRING_PROFILES_ACTIVE:-prod}"]
