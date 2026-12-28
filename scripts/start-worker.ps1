param([string]$WorkerRoot = (Join-Path $PSScriptRoot '..'), [ValidateRange(1024,65535)][int]$Port=8045)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $WorkerRoot).Path
$python = Join-Path $root '.local/main/venv/Scripts/python.exe'
$token = (Get-Content -Raw -LiteralPath (Join-Path $root '.local/main/service_token')).Trim()
if (!(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process -WindowStyle Hidden -FilePath $python -WorkingDirectory $root -ArgumentList "-B -m uvicorn worker.main_worker:app --host 127.0.0.1 --port $Port --no-access-log --no-proxy-headers" -RedirectStandardError (Join-Path $root '.local/main/v2-worker.log')
}
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    try {
        $ready = Invoke-RestMethod http://127.0.0.1:$Port/ready -Headers @{'X-Service-Token'=$token} -TimeoutSec 3 -MaximumRedirection 0
        if ($ready.vlm -and $ready.embedding) { Write-Output 'Local VLM ready'; return }
    } catch { Start-Sleep -Seconds 1 }
}
throw 'Local AI unavailable. Check the worker logs and model files.'
