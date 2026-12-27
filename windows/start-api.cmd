@echo off
setlocal

set "SCRIPT=%~dp0start-api.ps1"

if not exist "%SCRIPT%" (
    echo The API PowerShell script was not found.
    pause
    exit /b 1
)

"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy RemoteSigned -File "%SCRIPT%"

set "EXIT_CODE=%ERRORLEVEL%"
echo.
echo API stopped. Exit code: %EXIT_CODE%
pause
exit /b %EXIT_CODE%
