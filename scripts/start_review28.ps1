# Run from the repository root. Only take the evaluation key, never Supabase connection settings.
param([ValidateSet("luna","local")][string]$Mode="luna")
$ErrorActionPreference="Stop"
$previous=@{}
foreach ($name in "CONSULT_LUNA_KEY","CONSULT_GENERATOR","WEB_PORT","API_PORT") {
    $previous[$name]=[Environment]::GetEnvironmentVariable($name,"Process")
}
try {
    $env:CONSULT_GENERATOR=$Mode
    $env:WEB_PORT="13028"
    $env:API_PORT="18028"
    if ($Mode -eq "local") { $env:CONSULT_LUNA_KEY=$null }
    elseif (!$env:CONSULT_LUNA_KEY -and (Test-Path -LiteralPath ".env.supabase")) {
        $line=Get-Content -LiteralPath ".env.supabase" | Where-Object { $_ -match "^OPENAI_API_KEY=" } | Select-Object -First 1
        if ($line) { $env:CONSULT_LUNA_KEY=($line -split "=",2)[1].Trim().Trim('"').Trim("'") }
    }
    if ($Mode -eq "luna" -and !$env:CONSULT_LUNA_KEY) {
        Write-Warning "No Luna key. Only local text extraction is available."
    }
    docker compose -p vnmed24-review28 -f compose.yaml -f compose.review.yaml up -d --build --no-deps api web
    if ($LASTEXITCODE -ne 0) { throw "Review28 startup failed." }
} finally {
    foreach ($name in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($name,$previous[$name],"Process")
    }
}
