param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 4174,
    [switch]$NoBuild,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$ProjectDirectory = Split-Path -Parent $PSScriptRoot
$RuntimeDirectory = Join-Path $PSScriptRoot '.runtime'
$PidFile = Join-Path $RuntimeDirectory 'server.pid'
$ServerLog = Join-Path $RuntimeDirectory 'server.log'
$ServerErrorLog = Join-Path $RuntimeDirectory 'server-error.log'
$ProfileDirectory = Join-Path $RuntimeDirectory 'browser-profile'
$BaseUrl = "http://127.0.0.1:$Port"

New-Item -ItemType Directory -Path $RuntimeDirectory -Force | Out-Null
New-Item -ItemType Directory -Path $ProfileDirectory -Force | Out-Null

Push-Location $ProjectDirectory
try {
    if (-not $NoBuild) {
        Write-Host 'Собираю актуальную веб-версию приложения...'
        & npm run build:web
        if ($LASTEXITCODE -ne 0) { throw 'Не удалось собрать веб-приложение.' }
    }

    try {
        $health = Invoke-RestMethod -Uri "$BaseUrl/health" -TimeoutSec 1
        if ($health.status -ne 'ok' -or $health.qa -ne '/manual-qa/' -or $health.app -ne '/synergy-notes-mobile/') {
            throw 'На порту отвечает неизвестный сервис.'
        }
        Write-Output "QA-сервер уже работает на $BaseUrl"
    }
    catch {
        try {
            $occupied = Test-NetConnection -ComputerName '127.0.0.1' -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue
        }
        catch { $occupied = $false }
        if ($occupied) { throw "Порт $Port уже занят другим сервисом. Выберите другой: -Port 4175" }

        $node = (Get-Command node -ErrorAction Stop).Source
        $server = Join-Path $PSScriptRoot 'server.mjs'
        $process = Start-Process -FilePath $node `
            -ArgumentList @($server, '--port', $Port) `
            -WorkingDirectory $ProjectDirectory `
            -RedirectStandardOutput $ServerLog `
            -RedirectStandardError $ServerErrorLog `
            -WindowStyle Hidden `
            -PassThru
        Set-Content -LiteralPath $PidFile -Value $process.Id -Encoding ascii

        $ready = $false
        for ($attempt = 0; $attempt -lt 40; $attempt++) {
            Start-Sleep -Milliseconds 250
            try {
                $health = Invoke-RestMethod -Uri "$BaseUrl/health" -TimeoutSec 1
                if ($health.status -eq 'ok') { $ready = $true; break }
            }
            catch { }
        }
        if (-not $ready) {
            $details = if (Test-Path $ServerErrorLog) { Get-Content -Raw $ServerErrorLog } else { '' }
            throw "QA-сервер не запустился. $details"
        }
        Write-Output "QA-сервер запущен: $BaseUrl"
    }

    if (-not $NoBrowser) {
        $browserCandidates = @(
            "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
            "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
            "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
            "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
        )
        $browser = $browserCandidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
        if ($browser) {
            Start-Process -FilePath $browser -ArgumentList @(
                "--user-data-dir=$ProfileDirectory",
                '--no-first-run',
                '--disable-sync',
                '--new-window',
                "$BaseUrl/manual-qa/",
                "$BaseUrl/synergy-notes-mobile/"
            ) | Out-Null
            Write-Output 'Открыт отдельный профиль браузера для ручного тестирования.'
        }
        else {
            Write-Warning "Chrome или Edge не найден. Откройте вручную: $BaseUrl/manual-qa/"
        }
    }

    Write-Output ''
    Write-Output "QA-панель:  $BaseUrl/manual-qa/"
    Write-Output "Приложение: $BaseUrl/synergy-notes-mobile/"
    Write-Output "Остановка:  powershell -ExecutionPolicy Bypass -File .\manual-qa\Stop-ManualQA.ps1"
}
finally {
    Pop-Location
}
