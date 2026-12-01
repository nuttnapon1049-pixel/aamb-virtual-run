@echo off
title AAMB Virtual Run Central Server
echo Starting AAMB Virtual Run Central Server...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
