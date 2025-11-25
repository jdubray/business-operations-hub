@echo off
cd /d "%~dp0"
echo Starting Excise Tax Filing Helper...
echo.
echo App will be available at: http://localhost:3000
echo Press Ctrl+C to stop the server
echo.
start http://localhost:3000
npm start
pause
