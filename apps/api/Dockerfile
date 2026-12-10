FROM mcr.microsoft.com/dotnet/sdk:10.0.405 AS build
WORKDIR /source
COPY PersonalBranding.Api.csproj ./
RUN dotnet restore
COPY . ./
RUN dotnet publish -c Release --no-restore -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16
WORKDIR /app
COPY --from=build /out ./
RUN mkdir -p /var/lib/personalbranding/dpkeys /var/lib/personalbranding/media && chown -R $APP_UID:$APP_UID /var/lib/personalbranding
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "PersonalBranding.Api.dll"]
