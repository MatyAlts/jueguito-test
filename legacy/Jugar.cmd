@echo off
cd /d "%~dp0"
start "" http://localhost:4173
node.exe server.js
pause
