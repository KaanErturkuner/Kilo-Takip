<#
  Emulatorde telefon acar, istege bagli olarak APK kurar.

  Ornekler:
    .\tools\telefon.ps1                 # normal telefonu acar (Pixel 7)
    .\tools\telefon.ps1 kucuk           # kucuk ekran (Pixel 4a)
    .\tools\telefon.ps1 tablet          # tablet (Pixel Tablet)
    .\tools\telefon.ps1 samsung         # Galaxy S24+ olculeri (1440x3120)
    .\tools\telefon.ps1 normal -Kur     # acar ve son APK'yi kurar
    .\tools\telefon.ps1 -Listele        # kurulu telefon profillerini gosterir

  Expo ile gelistirirken emulator acikken "npx expo start" calistirip
  terminalde "a" tusuna basmak yeterli; uygulama emulatore kendiliginden duser.
#>
param(
  [ValidateSet('kucuk', 'normal', 'tablet', 'samsung')]
  [string]$Cihaz = 'normal',
  [switch]$Kur,
  [switch]$Listele,
  [string]$Apk = ''
)

$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$env:JAVA_HOME = Join-Path $env:LOCALAPPDATA 'Android\jdk17'
$env:ANDROID_SDK_ROOT = $sdk
$env:ANDROID_HOME = $sdk
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emu = Join-Path $sdk 'emulator\emulator.exe'

$profiller = @{ kucuk = 'Kucuk_Pixel_4a'; normal = 'Normal_Pixel_7'; tablet = 'Tablet_Pixel'; samsung = 'Samsung_S24_Plus' }

if ($Listele) {
  & $emu -list-avds
  exit 0
}

$avd = $profiller[$Cihaz]

# adb sunucusu kapaliysa cihazi goremez
& $adb start-server 2>$null | Out-Null

# Zaten acik bir emulator var mi?
$acik = (& $adb devices | Out-String) -match 'emulator-\d+\s+device'
if (-not $acik) {
  # Emulator zorla kapatildiysa kilit dosyalari kalir ve acilisi engeller.
  # Calisan emulator yokken bunlari temizlemek guvenli.
  if (-not (Get-Process qemu-system-x86_64*, emulator* -ErrorAction SilentlyContinue)) {
    $avdDir = Join-Path $env:USERPROFILE ".android\avd\$avd.avd"
    Get-ChildItem $avdDir -Filter '*.lock' -Force -ErrorAction SilentlyContinue |
      ForEach-Object { Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
  }

  Write-Host "$avd aciliyor..." -ForegroundColor Cyan
  Start-Process -FilePath $emu -ArgumentList '-avd', $avd, '-netdelay', 'none', '-netspeed', 'full'

  $sw = [Diagnostics.Stopwatch]::StartNew()
  while ($sw.Elapsed.TotalSeconds -lt 420) {
    if ((& $adb devices | Out-String) -match 'emulator-\d+\s+device') {
      if ((& $adb shell getprop sys.boot_completed 2>$null | Out-String).Trim() -eq '1') { break }
    }
    Start-Sleep -Seconds 5
  }
  Write-Host "Telefon hazir ($([int]$sw.Elapsed.TotalSeconds) sn)" -ForegroundColor Green
} else {
  Write-Host 'Zaten acik bir emulator var, onu kullaniyorum.' -ForegroundColor Yellow
}

if ($Kur) {
  if (-not $Apk) {
    $klasor = Join-Path $env:LOCALAPPDATA 'Android\apk'
    $Apk = (Get-ChildItem $klasor -Filter *.apk | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
  }
  if (-not $Apk) { Write-Host 'APK bulunamadi.' -ForegroundColor Red; exit 1 }

  Write-Host "Kuruluyor: $Apk" -ForegroundColor Cyan
  & $adb install -r $Apk
  & $adb shell am start -n com.kaanerturkuner.kilotakip/.MainActivity | Out-Null
  Write-Host 'Uygulama acildi.' -ForegroundColor Green
}
