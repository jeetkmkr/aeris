param([string]$ProjectRoot = $env:AERIS_PROJECT_ROOT)
$ErrorActionPreference = 'Stop'
if (!$ProjectRoot -and (Test-Path "$PSScriptRoot/project-root.local")) {
    $ProjectRoot = (Get-Content "$PSScriptRoot/project-root.local" -Raw).Trim()
}
if (!$ProjectRoot) { throw 'Pass -ProjectRoot pointing to the external model and weather workspace.' }
$env:AERIS_DATA_DIR = Join-Path $ProjectRoot 'Model_training\data\national\processed'
$env:AERIS_LOCATIONS = Join-Path $ProjectRoot 'Data_acquisition\AERIS_Dataset\locations.csv'
Push-Location "$PSScriptRoot\..\ml\service"
try {
    python install_models.py (Join-Path $ProjectRoot 'Model_training\models\national\N19\AERIS_N19.zip')
    if ($LASTEXITCODE) { throw 'Model verification failed' }
    python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1
} finally { Pop-Location }
