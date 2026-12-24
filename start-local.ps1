# Starts SharpMind locally (Backend :4000, Web App :3000, Landing :3001)
# Run from repo root in PowerShell: .\start-local.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting SharpMind locally..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; Write-Host 'Backend API -> http://localhost:4000' -ForegroundColor Green; npm run dev:backend"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; Write-Host 'Web App -> http://localhost:3000' -ForegroundColor Green; npm run dev:web"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root'; Write-Host 'Landing Site -> http://localhost:3001' -ForegroundColor Green; npm run dev:landing"

Write-Host ""
Write-Host "Opened 3 local server windows:" -ForegroundColor Green
Write-Host "  Web App  : http://localhost:3000"
Write-Host "  Landing  : http://localhost:3001"
Write-Host "  Backend  : http://localhost:4000 (health: http://localhost:4000/api/v1/health/db)"
Write-Host ""
Write-Host "Close each PowerShell window (or press Ctrl+C inside it) to stop." -ForegroundColor Yellow
