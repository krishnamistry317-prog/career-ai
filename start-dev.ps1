$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting CareerAI Python ML Service (port 8001)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\ml-service'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001"

Write-Host "Starting CareerAI Node.js API Backend (port 5000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; npm.cmd start"

Write-Host "Starting CareerAI React Frontend (port 5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm.cmd run dev"

Write-Host "All services launched! Open http://localhost:5173" -ForegroundColor Green
