@echo off
title JobSort AKA - Localhost Server
echo Menjalankan server lokal di http://localhost:8080/ ...
start "" "http://localhost:8080/"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080
pause
