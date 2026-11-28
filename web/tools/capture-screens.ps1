<#
  Toma las capturas de la web desde un celular Android conectado por USB.

  Necesita la app de la rama `develop` instalada (con el modo demo abierto, para que las
  capturas muestren datos de ejemplo y no los de una cuenta real) y `adb` del SDK de Android.

    pwsh web/tools/capture-screens.ps1

  Recorta la barra de estado (hora, batería, avisos) y la de navegación, y guarda cada
  pantalla en web/assets/img/screens/<nombre>.jpg, de 720 px de ancho.
  Los recortes (-Top, -Bottom) están medidos en un teléfono de 1280 × 2772; ajústalos si el tuyo es otro.
#>
param(
  [int]$Top = 120,
  [int]$Bottom = 2600,
  [int]$Width = 720,
  [int]$Wait = 5
)
$ErrorActionPreference = 'Stop'
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
if (-not (Test-Path $adb)) { throw "No encuentro adb en $adb" }
$out = Join-Path $PSScriptRoot '..\assets\img\screens'
New-Item -ItemType Directory -Force $out | Out-Null
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) "mimain-shots-$PID"
New-Item -ItemType Directory -Force $tmp | Out-Null

Add-Type -AssemblyName System.Drawing
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = [System.Drawing.Imaging.EncoderParameters]::new(1)
$params.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]86)

try {
  foreach ($screen in 'login', 'home', 'history', 'stress', 'pet') {
    & $adb shell am start -a android.intent.action.VIEW -d "mimain://$screen" com.mimain.app | Out-Null
    Start-Sleep -Seconds $Wait
    $raw = Join-Path $tmp "$screen.png"
    & $adb exec-out screencap -p > $raw

    $img = [System.Drawing.Image]::FromFile($raw)
    try {
      $cropH = [Math]::Min($Bottom, $img.Height) - $Top
      $h = [int][Math]::Round($cropH * $Width / $img.Width)
      $bmp = [System.Drawing.Bitmap]::new($Width, $h)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.DrawImage($img, [System.Drawing.Rectangle]::new(0, 0, $Width, $h), [System.Drawing.Rectangle]::new(0, $Top, $img.Width, $cropH), [System.Drawing.GraphicsUnit]::Pixel)
      $g.Dispose()
      $bmp.Save((Join-Path $out "$screen.jpg"), $codec, $params)
      $bmp.Dispose()
    } finally {
      $img.Dispose()
    }
    '{0}.jpg listo' -f $screen
  }
} finally {
  Remove-Item -Recurse -Force $tmp
}
