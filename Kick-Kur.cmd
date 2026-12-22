@echo off
cd /d "%~dp0"
if not exist ".env.local" (echo Run npm run setup first & exit /b 1)
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /out:Kick-Ayar.exe scripts\KickSetup.cs
if errorlevel 1 exit /b 1
start "" "%~dp0Kick-Ayar.exe"
