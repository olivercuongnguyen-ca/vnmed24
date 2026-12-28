# Run from the repository root. Downloads public dependencies only.
$ErrorActionPreference = 'Stop'
$dest = Join-Path $PWD '.local/vlm'
$python = Join-Path $dest 'env/Scripts/python.exe'
if (!(Test-Path $python)) {
    uv venv --python 3.12 "$dest/env"
    if ($LASTEXITCODE) { throw 'Cannot create environment' }
}
uv pip install --python $python -r vlm/requirements.txt
if ($LASTEXITCODE) { throw 'Package installation failed' }

function Get-VerifiedAsset($base, $name, $hash) {
    $target = Join-Path $dest $name
    if (!(Test-Path -LiteralPath $target)) {
        curl.exe -fsSL --retry 2 "$base/$name" -o "$target.partial"
        if ($LASTEXITCODE) { throw "Download failed: $name" }
        if ((Get-FileHash "$target.partial").Hash -ne $hash) { throw "Invalid download: $name" }
        Move-Item -LiteralPath "$target.partial" -Destination $target
    }
    if ((Get-FileHash $target).Hash -ne $hash) { throw "Unexpected digest: $name" }
}
$model = 'https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct-GGUF/resolve/52d6c8ffea26cc873ac5ad116f8631268d7eb503'
Get-VerifiedAsset $model 'Qwen3VL-2B-Instruct-Q4_K_M.gguf' '089d75c52f4b7ffc56ba998ffc50aae89fcafc755f9e7208aacca281dca6c2ae'
Get-VerifiedAsset $model 'mmproj-Qwen3VL-2B-Instruct-Q8_0.gguf' 'f9a68fabba69c3b81e153367b2c7521030b0fa8bb0de400c9599c8e6725f9c82'
Get-VerifiedAsset 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main' 'vie.traineddata' '79df64caf7bcfb2a27df5042ecb6121e196eada34da774956995747636d5bfa1'
$runtime = 'https://github.com/ggml-org/llama.cpp/releases/download/b13689'
Get-VerifiedAsset $runtime 'llama-b13689-bin-win-cuda-12.4-x64.zip' 'f389291623dfdc36f42696112aa26e68e70a27a183c82307827df29c296a202d'
Get-VerifiedAsset $runtime 'cudart-llama-bin-win-cuda-12.4-x64.zip' '8c79a9b226de4b3cacfd1f83d24f962d0773be79f1e7b75c6af4ded7e32ae1d6'
if (!(Test-Path "$dest/bin")) { New-Item -ItemType Directory "$dest/bin" | Out-Null }
foreach ($name in 'llama-b13689-bin-win-cuda-12.4-x64.zip','cudart-llama-bin-win-cuda-12.4-x64.zip') {
    tar -xf "$dest/$name" -C "$dest/bin"
    if ($LASTEXITCODE) { throw "Cannot extract $name" }
}
