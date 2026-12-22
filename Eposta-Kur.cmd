@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node scripts/mail-setup.mjs
if errorlevel 1 goto end
node scripts/local.mjs restart
:end
pause