Write-Host "Starting Redis Control Panel (Dev Mode)..." -ForegroundColor Cyan

# Start Backend in background
Write-Host "Starting Backend..." -ForegroundColor Yellow
$backend = Start-Process -FilePath "npm" -ArgumentList "run dev" -PassThru -NoNewWindow

# Start Frontend
Write-Host "Starting Frontend..." -ForegroundColor Yellow
cd frontend
npm run dev

# Stop backend when frontend stops (if running in same window context)
Stop-Process -Id $backend.Id -ErrorAction SilentlyContinue
