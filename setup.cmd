@echo off
cd /d "%~dp0"
echo Installing MyDoc dependencies...
call "C:\Program Files\nodejs\npm.cmd" install
if errorlevel 1 (
  echo.
  echo npm install failed.
  exit /b 1
)
echo.
echo Dependencies installed. Start the app with: npm start
