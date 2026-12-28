param([string]$WorkerRoot = (Join-Path $PSScriptRoot '..'))
$ErrorActionPreference='Stop'
$root = (Resolve-Path $WorkerRoot).Path
$key = Join-Path $PSScriptRoot '../.local/summary-token'
if (!(Test-Path -LiteralPath $key)) {
    New-Item -Force -ItemType Directory (Split-Path $key) | Out-Null
    [IO.File]::WriteAllText($key, [guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'))
}
if (!(Get-NetTCPConnection -LocalPort 8046 -State Listen -ErrorAction SilentlyContinue)) {
    $dir=Join-Path $root '.local/vlm'
    $model=Join-Path $dir 'Qwen3VL-2B-Instruct-Q4_K_M.gguf'
    $options="-m `"$model`" --host 127.0.0.1 --port 8046 --api-key-file `"$key`" -ngl 0 -t 4 -np 1 -c 4096 --offline --no-webui --no-slots --no-cache-prompt --cache-ram 0 --log-disable"
    Start-Process -WindowStyle Hidden -FilePath (Join-Path $dir 'bin/llama-server.exe') -WorkingDirectory $dir -ArgumentList $options
}
for ($i=0;$i -lt 40;$i++) {
    try {
        $null=Invoke-RestMethod http://127.0.0.1:8046/v1/models -Headers @{Authorization="Bearer $([IO.File]::ReadAllText($key))"} -TimeoutSec 2 -MaximumRedirection 0
        Write-Output 'Qwen local ready'
        return
    } catch { Start-Sleep -Seconds 1 }
}
throw 'Local summary model unavailable.'
