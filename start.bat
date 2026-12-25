@echo off
rem Starts the karaoke server and opens the browser. "start.bat --lan" lets phones on your Wi-Fi join.
setlocal
cd /d "%~dp0"
if not defined KARAOKE_HOME set "KARAOKE_HOME=%USERPROFILE%\.karaoke"
set "UV_PROJECT_ENVIRONMENT=%KARAOKE_HOME%\venv"
set "PYTHONUTF8=1"
set "UV=uv"
if exist "%~dp0uv.exe" set "UV=%~dp0uv.exe"
if not exist "%~dp0uv.exe" where uv >nul 2>nul || (echo uv is missing. Install it with:  winget install astral-sh.uv & pause & exit /b 1)
if not exist "%UV_PROJECT_ENVIRONMENT%" echo First start: downloading about 3 GB of software. This happens only once.
"%UV%" run --frozen python app.py --open %*
if errorlevel 1 pause
