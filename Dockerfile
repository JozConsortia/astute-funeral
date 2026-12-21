# Builds the whole site into one container: the React website is built first, packed into the Spring Boot app,
# and the app serves the website, the admin dashboard and the API on one port.
#
# Render: create a Web Service from this repository with the Docker runtime. Render passes the service's
# environment variables to the build as build args (used for VITE_SITE_URL below) and sets PORT when it runs.

# ---------- 1. Website ----------
FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# The public address used in canonical links and social previews. Set VITE_SITE_URL on Render to your real address,
# e.g. https://astutefunerals.co.za; without it, the value in frontend/.env.production is used.
ARG VITE_SITE_URL
# Type-checks, then writes the website into ../backend/src/main/resources/static (see vite.config.ts).
# An empty value would override .env.production, so it is passed on only when it is set.
RUN mkdir -p ../backend/src/main/resources \
    && if [ -z "$VITE_SITE_URL" ]; then unset VITE_SITE_URL; fi \
    && npm run build

# ---------- 2. Server ----------
FROM maven:3.9-eclipse-temurin-21 AS server
WORKDIR /app/backend
# Download dependencies in their own layer, so code changes don't download them again.
COPY backend/pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY backend/src ./src
COPY --from=web /app/backend/src/main/resources/static ./src/main/resources/static
# Tests run on your computer and in CI; skipping them here keeps the build within Render's time and memory limits.
RUN mvn -B -q -DskipTests package && cp target/astute-funerals-*.jar /app/app.jar

# ---------- 3. Run ----------
FROM eclipse-temurin:21-jre
# Fonts: signature images and the Excel export draw text and images with Java's graphics library.
RUN apt-get update \
    && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home --home-dir /app astute
WORKDIR /app
COPY --from=server /app/app.jar ./app.jar
USER astute
# Use most of the container's memory for Java, and run without a display.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -Djava.awt.headless=true"
EXPOSE 8080
CMD ["java", "-jar", "/app/app.jar"]
