$ErrorActionPreference = 'Stop'
$RuntimeDirectory = Join-Path $PSScriptRoot '.runtime'
$PidFile = Join-Path $RuntimeDirectory 'server.pid'

if (-not (Test-Path -LiteralPath $PidFile)) {
    Write-Host 'PID-файл отсутствует: QA-сервер уже остановлен либо запущен вручную.'
    exit 0
}

$serverPid = [int](Get-Content -Raw -LiteralPath $PidFile).Trim()
$process = Get-CimInstance Win32_Process -Filter "ProcessId = $serverPid" -ErrorAction SilentlyContinue
if (-not $process) {
    Remove-Item -LiteralPath $PidFile -Force
    Write-Host 'QA-сервер уже остановлен.'
    exit 0
}

if ($process.CommandLine -notmatch 'manual-qa[\\/]server\.mjs') {
    throw "PID $serverPid принадлежит другому процессу; автоматическая остановка отменена."
}

Stop-Process -Id $serverPid -Force
Remove-Item -LiteralPath $PidFile -Force
Write-Host 'QA-сервер остановлен. Отдельное окно браузера можно закрыть.'
