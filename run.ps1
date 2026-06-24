# IntelliDoc — start Django (8000) + FastAPI (8001)
$Root = $PSScriptRoot
$Python = Join-Path $Root ".venv\Scripts\python.exe"
$Backend = Join-Path $Root "backend"

if (-not (Test-Path $Python)) {
    Write-Host "Virtual env not found. Run: python -m venv .venv; .\.venv\Scripts\pip install -r backend\requirements.txt"
    exit 1
}

Set-Location $Backend

Write-Host "Running migrations..."
& $Python manage.py migrate --noinput

Write-Host ""
Write-Host "Starting servers..."
Write-Host "  Django:  http://127.0.0.1:8000"
Write-Host "  FastAPI: http://127.0.0.1:8001/docs"
Write-Host ""

Start-Process -FilePath $Python -ArgumentList "manage.py","runserver","8000" -WorkingDirectory $Backend -WindowStyle Normal
Start-Sleep -Seconds 2
Start-Process -FilePath $Python -ArgumentList "-m","uvicorn","api:app","--reload","--host","127.0.0.1","--port","8001" -WorkingDirectory $Backend -WindowStyle Normal

Write-Host "Both servers started in separate windows."
