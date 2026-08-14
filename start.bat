@echo off
title Nemotron Site Designer - Launcher
echo ============================================
echo   Nemotron Site Designer
echo ============================================
echo.

REM Install dependencies if node_modules is missing
if not exist "node_modules" (
    echo Installing dependencies for the first time, this may take a minute...
    call npm install
    echo.
)

echo Starting proxy server on http://localhost:3001 ...
start "Nemotron Proxy Server" cmd /k "npm run server"

echo Waiting for proxy server to warm up...
timeout /t 3 /nobreak > nul

echo Starting app on http://localhost:5173 ...
start "Nemotron App (Vite)" cmd /k "npm run dev"

echo Waiting for app to warm up...
timeout /t 5 /nobreak > nul

echo Opening browser...
start http://localhost:5173

echo.
echo ============================================
echo Two terminal windows just opened - leave them running.
echo Closing them stops the app.
echo Close this window any time; it is not needed anymore.
echo ============================================
pause
