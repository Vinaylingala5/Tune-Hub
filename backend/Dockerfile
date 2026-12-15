FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN sh mvnw -q dependency:go-offline
COPY src src
RUN sh mvnw -q -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN useradd -r app && mkdir -p /data/uploads && chown app /data/uploads
ENV UPLOAD_DIR=/data/uploads
COPY --from=build /app/target/*.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
