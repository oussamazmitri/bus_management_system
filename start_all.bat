@echo off
title Lancement SRT Bizerte
echo ==========================================
echo   Starting SRT Bizerte Internal System
echo ==========================================
echo.

echo [1/2] Lancement du Backend (Flask)...
start "SRT Backend" cmd /k "cd backend && python app.py"

echo [2/2] Lancement du Frontend (React/Vite)...
start "SRT Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Les deux services se lancent dans des fenêtres séparées !
echo - Backend sur http://localhost:5000
echo - Frontend sur http://localhost:5173
echo.
pause
