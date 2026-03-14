$ErrorActionPreference = "SilentlyContinue"

Write-Host "🚀 Starting Smart Travel Planner..." -ForegroundColor Cyan

# Start Backend
Write-Host "Starting Backend (Flask)..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/k cd server && venv\Scripts\activate && python app.py" -WindowStyle Minimized

# Start Frontend
Write-Host "Starting Frontend (React/Vite)..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/k cd client && npm run dev"

Write-Host "✅ Application is running!" -ForegroundColor Cyan
Write-Host "Backend: http://localhost:5000"
Write-Host "Frontend: http://localhost:5173"
