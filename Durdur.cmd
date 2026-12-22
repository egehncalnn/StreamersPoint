@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node scripts/local.mjs stop
if errorlevel 1 pause
