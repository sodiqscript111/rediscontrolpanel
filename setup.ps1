Write-Host "Setting up Redis Control Panel..." -ForegroundColor Cyan

# Install Backend Dependencies
Write-Host "Installing Backend Dependencies..." -ForegroundColor Yellow
npm install

# Install Frontend Dependencies
Write-Host "Installing Frontend Dependencies..." -ForegroundColor Yellow
cd frontend
npm install
cd ..

Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "You can now run the project using: .\start-dev.ps1" -ForegroundColor Cyan
