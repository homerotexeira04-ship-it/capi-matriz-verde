@echo off
rem Pone un acceso directo en la carpeta Inicio de Windows: el juego se abre solo cuando este usuario entra
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Capi.lnk'); $s.TargetPath='%~dp0Abrir Capi.bat'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Save()"
if errorlevel 1 (echo No se pudo crear. Hacelo a mano: mira el LEEME.) else (echo Listo: Capi se va a abrir solo al prender la pantalla.)
pause
