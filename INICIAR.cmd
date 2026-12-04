@echo off
cd /d "%~dp0"
echo Encendiendo la base de datos...
docker compose up -d --wait
if errorlevel 1 (
  echo.
  echo No se pudo encender MongoDB. Abre Docker Desktop, espera un minuto e intenta de nuevo.
  pause
  exit /b 1
)
start "API - Por donde va" /d "%~dp0backend" cmd /k npm start
start "Pagina - Por donde va" /d "%~dp0frontend" cmd /k npm run dev
timeout /t 8 /nobreak >nul
start "" http://localhost:5174
