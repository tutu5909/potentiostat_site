# Eksport modeli 3D (GLB) i renderów (PNG) z projektu KiCad dla strony.
#
# Uruchom w folderze projektu KiCad (tam, gdzie są pliki .kicad_pcb):
#   powershell -ExecutionPolicy Bypass -File ścieżka\do\export-kicad.ps1
# Opcjonalnie: -Boards "potentiostat.kicad_pcb","dummy_cell.kicad_pcb"  -Width 2400
#
# Wymaga KiCad 9 lub nowszego (pcb render i flagi --include-* dla GLB są
# w dokumentacji KiCad 9.0 i 10.0: https://docs.kicad.org/9.0/en/cli/cli.html).
# Wynik: .\export-web\<nazwa płytki>\  (board.glb + render-*.png)

param(
  [string[]]$Boards = @(),
  [int]$Width = 2400,
  [int]$Height = 1800
)
$ErrorActionPreference = 'Stop'

# 1. kicad-cli: najnowsza wersja z C:\Program Files\KiCad\<wersja>\bin
$cli = Get-ChildItem 'C:\Program Files\KiCad' -Directory -ErrorAction SilentlyContinue |
  Sort-Object { [version]($_.Name -replace '[^\d\.]', '') } -Descending |
  ForEach-Object { Join-Path $_.FullName 'bin\kicad-cli.exe' } |
  Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $cli) { $cli = (Get-Command kicad-cli -ErrorAction SilentlyContinue).Source }
if (-not $cli) { throw 'Nie znalazłem kicad-cli.exe (C:\Program Files\KiCad\<wersja>\bin). Zainstaluj KiCad 9+.' }
Write-Host "kicad-cli: $cli"
& $cli version

# 2. Płytki: podane w -Boards albo wszystkie .kicad_pcb w tym folderze i podfolderach (bez kopii zapasowych)
if ($Boards.Count -eq 0) {
  $Boards = Get-ChildItem -Recurse -Filter *.kicad_pcb |
    Where-Object { $_.FullName -notmatch '\\(backups?|.*-backups)\\' -and $_.Name -notmatch '^_autosave' } |
    ForEach-Object { $_.FullName }
}
if ($Boards.Count -eq 0) { throw 'Brak plików .kicad_pcb w tym folderze.' }

# Czy ta wersja ma pcb render?
$hasRender = $true
& $cli pcb render --help *> $null
if ($LASTEXITCODE -ne 0) { $hasRender = $false; Write-Warning 'Ta wersja kicad-cli nie ma "pcb render" – zrobię tylko GLB.' }

$out = Join-Path (Get-Location) 'export-web'
New-Item -ItemType Directory -Force $out | Out-Null

# widoki: nazwa → argumenty
$views = [ordered]@{
  'top'    = @('--side', 'top')
  'bottom' = @('--side', 'bottom')
  'front'  = @('--side', 'front')
  'back'   = @('--side', 'back')
  'left'   = @('--side', 'left')
  'right'  = @('--side', 'right')
  'iso-a'  = @('--side', 'top', '--perspective', '--rotate', '-45,0,45')
  'iso-b'  = @('--side', 'top', '--perspective', '--rotate', '-35,0,-30')
}

foreach ($b in $Boards) {
  $name = [IO.Path]::GetFileNameWithoutExtension($b)
  $dir = Join-Path $out $name
  New-Item -ItemType Directory -Force $dir | Out-Null
  Write-Host "`n== $name =="

  # 3. GLB z elementami, ścieżkami, padami, strefami, sitodrukiem i soldermaską
  & $cli pcb export glb --force --subst-models --include-tracks --include-pads --include-zones `
    --include-silkscreen --include-soldermask --output (Join-Path $dir 'board.glb') $b
  if ($LASTEXITCODE -ne 0) { Write-Warning "GLB dla $name nie powstał (kod $LASTEXITCODE)" }

  # 3b. Osobno sama płytka i same elementy (na wypadek, gdyby GLB nie miał osobnych węzłów)
  & $cli pcb export glb --force --board-only --include-tracks --include-pads --include-silkscreen `
    --include-soldermask --output (Join-Path $dir 'board-only.glb') $b
  & $cli pcb export glb --force --subst-models --no-board-body --output (Join-Path $dir 'components.glb') $b

  # 4. Rendery PNG, przezroczyste tło
  if ($hasRender) {
    foreach ($v in $views.Keys) {
      $png = Join-Path $dir "render-$v.png"
      & $cli pcb render --quality high --background transparent --width $Width --height $Height `
        @($views[$v]) --output $png $b
      if ($LASTEXITCODE -ne 0) {
        Write-Warning "Render $v z przezroczystym tłem nie wyszedł – próbuję z jednolitym tłem"
        & $cli pcb render --quality high --background opaque --width $Width --height $Height `
          @($views[$v]) --output $png $b
      }
    }
  }
}

Write-Host "`nGotowe: $out"
Write-Host 'Spakuj folder export-web (zip) i wrzuć do repo potentiostat_site jako assets-src/kicad/ (albo podeślij w czacie).'
