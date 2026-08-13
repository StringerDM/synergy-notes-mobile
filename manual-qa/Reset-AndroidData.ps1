param(
    [switch]$Confirm
)

$ErrorActionPreference = 'Stop'
if (-not $Confirm) {
    throw 'Сброс удалит все заметки тестового приложения. Повторите команду с параметром -Confirm.'
}

$adb = Get-Command adb -ErrorAction SilentlyContinue
if (-not $adb) { throw 'ADB не найден в PATH.' }
$devices = @(& $adb.Source devices | Select-Object -Skip 1 | Where-Object { $_ -match '\sdevice$' })
if ($devices.Count -ne 1) { throw "Должно быть подключено ровно одно разрешённое устройство; найдено: $($devices.Count)." }

& $adb.Source shell pm clear ru.synergy.practice.notes
if ($LASTEXITCODE -ne 0) { throw 'Не удалось очистить данные приложения.' }
Write-Host 'Данные приложения «Деловые заметки» очищены.'
