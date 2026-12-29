@echo off
rem Abre "Capi: Guardian de la Matriz Verde" en pantalla completa, sin internet.
rem Si el juego se cierra, lo vuelve a abrir solo a los 10 segundos.
setlocal EnableExtensions EnableDelayedExpansion
title Capi - no cerrar esta ventana
set "PAG=%~dp0juego/kiosco.html"
set "PAG=!PAG:\=/!"
set "PAG=file:///!PAG: =%%20!"
if not exist "%~dp0juego\kiosco.html" (
  echo No encuentro la carpeta "juego". Tiene que estar al lado de este archivo.
  echo Si abriste el .zip sin descomprimirlo, primero extrae todo a C:\CapiMuseo
  pause
  exit /b 1
)
set "NAV="
set "MODO=chrome"
for %%P in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do if not defined NAV if exist "%%~P" set "NAV=%%~P"
if not defined NAV (
  set "MODO=edge"
  for %%P in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do if not defined NAV if exist "%%~P" set "NAV=%%~P"
)
if not defined NAV (
  echo Hace falta Google Chrome o Microsoft Edge en esta computadora.
  pause
  exit /b 1
)
set "OPC=--no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --allow-file-access-from-files --disable-pinch --overscroll-history-navigation=0 --disable-session-crashed-bubble --hide-crash-restore-bubble --noerrdialogs --disable-features=Translate"
rem En pantallas 2K y 4K agranda todo parejo: letras y botones quedan del mismo tamano que en Full HD
if /i not "%~1"=="ventana" for /f "delims=" %%E in ('powershell -NoProfile -ExecutionPolicy Bypass -Command "$h=[int]$env:CAPI_ALTO; if(-not $h){$h=(Get-CimInstance Win32_VideoController | Measure-Object CurrentVerticalResolution -Maximum).Maximum}; if($h -gt 1300){[string]::Format([Globalization.CultureInfo]::InvariantCulture,'{0:0.##}',$h/1080)}" 2^>nul') do set "OPC=!OPC! --force-device-scale-factor=%%E"
if "%MODO%"=="chrome" set "VER=--kiosk "!PAG!""
if "%MODO%"=="edge" set "VER=--start-fullscreen --app="!PAG!""
if /i "%~1"=="ventana" set "VER=--window-size=1280,760 --app="!PAG!""

:abre
start "" /wait "!NAV!" --user-data-dir="%LocalAppData%\CapiMuseo" !OPC! %CAPI_OPC% !VER!
if /i "%~1"=="ventana" exit /b 0
echo.
echo El juego se cerro. Se abre de nuevo en 10 segundos.
choice /c SN /t 10 /d S /m "Abrir de nuevo? S = si, N = no, salir"
if errorlevel 2 exit /b 0
goto abre
