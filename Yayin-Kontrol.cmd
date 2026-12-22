@echo off
cd /d "%~dp0"
chcp 65001 >nul
node scripts/preflight.mjs --verify-mail
pause