# Run from the repository root. Only take the evaluation key, never Supabase connection settings.
param([ValidateSet("luna")][string]$Mode="luna")
$ErrorActionPreference="Stop"
$previous=@{}
foreach ($name in "CONSULT_LUNA_KEY","WEB_PORT","API_PORT") {
    $previous[$name]=[Environment]::GetEnvironmentVariable($name,"Process")
}
try {
    $env:WEB_PORT="13028"
    $env:API_PORT="18028"
    if (!$env:CONSULT_LUNA_KEY -and (Test-Path -LiteralPath ".env.supabase")) {
        $line=Get-Content -LiteralPath ".env.supabase" | Where-Object { $_ -match "^OPENAI_API_KEY=" } | Select-Object -First 1
        if ($line) { $env:CONSULT_LUNA_KEY=($line -split "=",2)[1].Trim().Trim('"').Trim("'") }
    }
    if (!$env:CONSULT_LUNA_KEY) {
        throw "No Luna key. Review28 requires CONSULT_LUNA_KEY."
    }
    if (!(Get-Command ollama -ErrorAction SilentlyContinue)) {
        Write-Warning "Ollama unavailable. Intent recognition will use local rules."
    } else {
        ollama show qwen2.5:1.5b | Out-Null
        if ($LASTEXITCODE -ne 0) {
            Write-Warning "Intent model missing. Run ollama pull qwen2.5:1.5b to enable CPU classification."
        }
    }
    docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml up -d --build --no-deps api web
    if ($LASTEXITCODE -ne 0) { throw "Review28 startup failed." }
} finally {
    foreach ($name in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($name,$previous[$name],"Process")
    }
}
