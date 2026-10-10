# One-shot bootstrap for Windows. Run from an elevated PowerShell if winget needs it.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Have($cmd) { $null -ne (Get-Command $cmd -ErrorAction SilentlyContinue) }

if (-not (Have node))   { winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements }
if (-not (Have ffmpeg)) { winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements }
if (-not (Have whisper-cli)) {
  Write-Host "whisper-cli not found. Install whisper.cpp from https://github.com/ggml-org/whisper.cpp/releases"
  Write-Host "and put whisper-cli.exe on your PATH. Transcription will not work until you do."
}

# refresh PATH so tools winget just installed are visible in this session
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + $env:Path
if (-not (Have node)) { Write-Host "node not found on PATH yet: open a new terminal and re-run setup.ps1"; exit 1 }

npm install
npx puppeteer browsers install chrome-headless-shell
node scripts/setup.js --no-install
Write-Host "`nready. Run: npm run image"
