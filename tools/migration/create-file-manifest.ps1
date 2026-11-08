param(
  [string]$Root = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)),
  [string]$Output = ''
)

$ErrorActionPreference = 'Stop'
$rootPath = (Resolve-Path -LiteralPath $Root).Path
if (-not $Output) {
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $Output = Join-Path $rootPath "output/migration/source-manifest-$stamp.json"
}
$outputPath = [IO.Path]::GetFullPath($Output)
if (-not $outputPath.StartsWith($rootPath + '\', [StringComparison]::OrdinalIgnoreCase)) {
  throw "Output must stay inside the project: $outputPath"
}

$include = @(
  'app.js', 'app.json', 'app.wxss', 'sitemap.json',
  'project.config.json', 'project.private.config.json',
  'AGENTS.md', 'README.md', '.gitignore',
  'pages', 'components', 'styles', 'images', 'licenses', 'utils',
  'cloudfunctions', 'tools', 'docs', 'tasks', '.agents'
)
$excludePattern = '\\node_modules\\|\\.git\\|\\output\\|\\tmp\\|\\.cache\\'
$files = New-Object System.Collections.Generic.List[object]

foreach ($entry in $include) {
  $path = Join-Path $rootPath $entry
  if (-not (Test-Path -LiteralPath $path)) { continue }
  $items = if (Test-Path -LiteralPath $path -PathType Leaf) {
    @(Get-Item -LiteralPath $path)
  } else {
    @(Get-ChildItem -LiteralPath $path -Recurse -File -Force |
      Where-Object { $_.FullName -notmatch $excludePattern })
  }
  foreach ($file in $items) {
    $relative = $file.FullName.Substring($rootPath.Length + 1).Replace('\', '/')
    $files.Add([pscustomobject]@{
      path = $relative
      bytes = [int64]$file.Length
      sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $file.FullName).Hash.ToLowerInvariant()
    })
  }
}

$sorted = @($files | Sort-Object path)
$document = [ordered]@{
  generatedAt = (Get-Date).ToString('o')
  root = $rootPath
  fileCount = $sorted.Count
  totalBytes = [int64](($sorted | Measure-Object -Property bytes -Sum).Sum)
  files = $sorted
}
$dir = Split-Path -Parent $outputPath
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$json = $document | ConvertTo-Json -Depth 5
[IO.File]::WriteAllText($outputPath, $json + "`n", (New-Object Text.UTF8Encoding($false)))
Write-Output "MANIFEST=$outputPath FILES=$($sorted.Count) BYTES=$($document.totalBytes)"
