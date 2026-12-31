@echo off
setlocal
title BehMasir - Stop
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "SCRIPT=%~dp0windows\launcher-control.ps1"
if not exist "%SCRIPT%" (
  echo [ERROR] windows\launcher-control.ps1 not found.
  echo Keep this file beside the windows folder.
  pause
  exit /b 1
)
"%PS%" -NoLogo -NoProfile -ExecutionPolicy Bypass -STA -File "%SCRIPT%" -Mode Stop
exit /b %ERRORLEVEL%
