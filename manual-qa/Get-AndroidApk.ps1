param(
    [switch]$Install
)

$ErrorActionPreference = 'Stop'
$RuntimeDirectory = Join-Path $PSScriptRoot '.runtime\android'
$ApiUrl = 'https://api.github.com/repos/StringerDM/synergy-notes-mobile/releases/latest'
$Headers = @{ 'User-Agent' = 'Synergy-Notes-Manual-QA' }

New-Item -ItemType Directory -Path $RuntimeDirectory -Force | Out-Null
$release = Invoke-RestMethod -Uri $ApiUrl -Headers $Headers
$apkAsset = $release.assets | Where-Object name -eq 'synergy-notes-mobile-preview.apk' | Select-Object -First 1
$sumAsset = $release.assets | Where-Object name -eq 'synergy-notes-mobile-preview.apk.sha256' | Select-Object -First 1
if (-not $apkAsset -or -not $sumAsset) { throw 'В последнем выпуске не найдены APK и его контрольная сумма.' }

$apkPath = Join-Path $RuntimeDirectory $apkAsset.name
$sumPath = Join-Path $RuntimeDirectory $sumAsset.name
if ((-not (Test-Path -LiteralPath $apkPath)) -or ((Get-Item -LiteralPath $apkPath).Length -ne [long]$apkAsset.size)) {
    Invoke-WebRequest -Uri $apkAsset.browser_download_url -Headers $Headers -OutFile $apkPath
}
if ((-not (Test-Path -LiteralPath $sumPath)) -or ((Get-Item -LiteralPath $sumPath).Length -ne [long]$sumAsset.size)) {
    Invoke-WebRequest -Uri $sumAsset.browser_download_url -Headers $Headers -OutFile $sumPath
}

$actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $apkPath).Hash.ToLowerInvariant()
$expected = ((Get-Content -Raw -LiteralPath $sumPath).Trim() -split '\s+')[0].ToLowerInvariant()
if ($actual -ne $expected) { throw 'SHA-256 APK не совпал с опубликованной контрольной суммой.' }

Write-Host "APK проверен: $apkPath"
Write-Host "Версия: $($release.tag_name)"
Write-Host "SHA-256: $actual"

if ($Install) {
    $adb = Get-Command adb -ErrorAction SilentlyContinue
    if (-not $adb) { throw 'ADB не найден. Установите Android Platform Tools либо передайте APK на телефон вручную.' }
    $devices = @(& $adb.Source devices | Select-Object -Skip 1 | Where-Object { $_ -match '\sdevice$' })
    if ($devices.Count -ne 1) { throw "Для установки должно быть подключено ровно одно разрешённое устройство; найдено: $($devices.Count)." }
    & $adb.Source install -r $apkPath
    if ($LASTEXITCODE -ne 0) { throw 'ADB не смог установить APK.' }
    Write-Host 'APK установлен на подключённое устройство.'
}
