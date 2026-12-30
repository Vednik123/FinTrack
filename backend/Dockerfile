# Stage 1: Build the Quarkus application
FROM maven:3.9-eclipse-temurin-25 AS build

WORKDIR /workspace

# Copy Maven configuration and source code
COPY pom.xml .
COPY src ./src

# Build the Quarkus Fast-JAR application
RUN mvn -B -DskipTests package


# Stage 2: Run the application
FROM registry.access.redhat.com/ubi10/openjdk-25-runtime:1.24

ENV LANGUAGE='en_US:en'

WORKDIR /deployments

# Copy the packaged Quarkus application
COPY --chown=185 --from=build /workspace/target/quarkus-app/lib/ /deployments/lib/
COPY --chown=185 --from=build /workspace/target/quarkus-app/*.jar /deployments/
COPY --chown=185 --from=build /workspace/target/quarkus-app/app/ /deployments/app/
COPY --chown=185 --from=build /workspace/target/quarkus-app/quarkus/ /deployments/quarkus/

# Create upload directory with appropriate permissions
USER 0
RUN mkdir -p /deployments/uploads && chown -R 185:0 /deployments/uploads

EXPOSE 8080

# Run the application as a non-root user
USER 185

ENV JAVA_OPTS_APPEND="-Dquarkus.http.host=0.0.0.0 -Djava.util.logging.manager=org.jboss.logmanager.LogManager"
ENV JAVA_APP_JAR="/deployments/quarkus-run.jar"

ENTRYPOINT [ "/opt/jboss/container/java/run/run-java.sh" ]