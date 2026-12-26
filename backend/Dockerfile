# Stage 1: Build (ใช้ .NET SDK ตัวเต็มไว้คอมไพล์โค้ด)
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

# ก๊อปไฟล์ .csproj มาโหลดแพ็กเกจก่อน (เพื่อให้ Docker ทำ Layer Cache ได้)
COPY StockFlow.Api.csproj ./
RUN dotnet restore

# ก๊อปโค้ดที่เหลือทั้งหมด แล้ว Publish เป็นไฟล์พร้อมรัน
COPY . ./
RUN dotnet publish -c Release -o /app/publish --no-restore

# Stage 2: Runtime (ใช้ Image ตัวเล็กสำหรับรันอย่างเดียว)
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app

# ก๊อปเฉพาะไฟล์ที่ Publish เสร็จแล้วจาก Stage 1 มาใส่
COPY --from=build /app/publish .

# .NET 8+ ใน Docker รันบนพอร์ต 8080 เป็นค่าเริ่มต้น
EXPOSE 8080
ENTRYPOINT ["dotnet", "StockFlow.Api.dll"]