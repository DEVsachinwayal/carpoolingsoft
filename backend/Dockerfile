# Multi-stage Dockerfile shared by all runnable YATRIO Spring Boot services.
# Usage: docker build --build-arg SERVICE=user-service -t yatrio-user-service ./backend

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

ARG SERVICE
COPY pom.xml ./
COPY yatrio-common ./yatrio-common
COPY discovery-server ./discovery-server
COPY api-gateway ./api-gateway
COPY user-service ./user-service
COPY ride-service ./ride-service
COPY booking-service ./booking-service
COPY communication-service ./communication-service
COPY ai-service ./ai-service

RUN mvn -pl "${SERVICE}" -am -DskipTests clean package

FROM eclipse-temurin:21-jre
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

ARG SERVICE
ENV SERVICE_NAME=${SERVICE}
COPY --from=build /app/${SERVICE}/target/*.jar /app/app.jar

EXPOSE 8080 8081 8082 8083 8084 8085 8761
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
