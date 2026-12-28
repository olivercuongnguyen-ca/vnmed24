# Run from PowerShell on the Windows host. Admin provisioning is explicit.
param([switch]$Provision)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$python = Join-Path $PWD ".local/main/venv/Scripts/python.exe"
if (!(Test-Path $python)) {
    uv venv --python 3.11 .local/main/venv
    uv pip install --python $python -r backend/requirements-demo.txt
    if ($LASTEXITCODE) {throw "Cannot install worker dependencies"}
}
New-Item -ItemType Directory -Force ".local/main/accounts" | Out-Null
if (!(Test-Path .local/main/service_token)) {
    & $python -c "from pathlib import Path;import secrets;Path('.local/main/service_token').write_text(secrets.token_hex(32))"
    if ($LASTEXITCODE) { throw "Cannot provision local AI token" }
}
$compose = @("compose","--env-file",".env.supabase","-f","compose.supabase.yaml")
if ($Provision) {
    docker @compose run --rm --build setup python -m app.main_setup
    if ($LASTEXITCODE) { throw "Provision failed" }
}
if (!(Test-Path .local/main/service_token)){throw "Missing token"}
if (!(Get-NetTCPConnection -LocalPort 8045 -State Listen -ErrorAction SilentlyContinue)) {
 Start-Process -WindowStyle Hidden -FilePath "$PWD\.local\main\venv\Scripts\python.exe" -WorkingDirectory "$PWD" -ArgumentList '-m uvicorn app.main_worker:app --app-dir backend --host 127.0.0.1 --port 8045 --no-access-log --no-proxy-headers' -RedirectStandardError "$PWD\.local\main\worker.log"
 Start-Sleep -Seconds 3
}

$headers = @{"X-Service-Token"=[IO.File]::ReadAllText((Resolve-Path ".local/main/service_token")).Trim()}
try {
    Invoke-RestMethod http://127.0.0.1:8045/ready -Headers $headers -TimeoutSec 60
} catch { Write-Warning "AI worker unavailable. Manual review remains available." }
docker @compose up -d --build api web
if ($LASTEXITCODE) { throw "Startup failed. Check Docker and Supabase connectivity." }
Write-Output "http://localhost:3001"

