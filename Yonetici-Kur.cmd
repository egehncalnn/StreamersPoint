@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title StreamersPoint - Yönetici kurulumu
node scripts/local.mjs stop
if errorlevel 1 goto end
node scripts/setup-admin.mjs
if errorlevel 1 goto end
call Baslat.cmd
:end
pause
