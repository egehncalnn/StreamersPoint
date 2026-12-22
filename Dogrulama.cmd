@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node scripts/open-mail.mjs
if errorlevel 1 pause
