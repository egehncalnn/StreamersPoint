@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
if not exist .env.server node scripts/server.mjs init
node scripts/server.mjs check
if errorlevel 1 echo Eksik alanlar için SUNUCU.md dosyasına bakın.
pause
