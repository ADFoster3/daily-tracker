# Render follows these steps to build and run the app.

# 1. Build the web app.
FROM node:26-alpine AS web
WORKDIR /web
# Packages first: Docker reuses this step until the package list changes.
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2. Build the server.
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS server
WORKDIR /src
COPY server/DailyTracker.Api/DailyTracker.Api.csproj DailyTracker.Api/
RUN dotnet restore DailyTracker.Api
COPY server/DailyTracker.Api/ DailyTracker.Api/
RUN dotnet publish DailyTracker.Api -c Release -o /app --no-restore

# 3. The image that runs: just the results of both, without the build tools.
FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=server /app ./
COPY --from=web /web/dist ./wwwroot
# Render sends traffic to port 10000 by default.
ENV ASPNETCORE_HTTP_PORTS=10000
# Render handles HTTPS and passes requests on as HTTP. This trusts its note saying the
# original was HTTPS, so the sign-in cookie is marked as HTTPS-only.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
EXPOSE 10000
# Run as the image's ordinary user, not as administrator.
USER $APP_UID
ENTRYPOINT ["dotnet", "DailyTracker.Api.dll"]
