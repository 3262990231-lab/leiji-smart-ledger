# tools/selfcheck.ps1 -- offline self-check for the miniprogram-7 repository.
#
# WHY THIS FILE IS ASCII-ONLY:
#   Windows PowerShell 5.1 reads BOM-less UTF-8 files as GBK. Non-ASCII text in
#   the first lines can silently break parsing (variables end up empty, exit code 0).
#   See docs/90-lessons-learned.md, pitfall 1.
#
# USAGE:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\selfcheck.ps1
#
# WHAT IT CHECKS (all offline, no WeChat DevTools, no cloud env needed):
#   1. JS syntax            (node --check)
#   2. JSON validity        (ConvertFrom-Json)
#   3. Route files          (every page in app.json has .js and .wxml)
#   4. Doc references       (every NN-*.md mentioned in docs actually exists)
#   5. Cloud functions      (index.js exports main, package.json has wx-server-sdk)
#   6. Secret scan          (no appsecret / api key in the mini program code)
#   7. WXML class coverage  (every class used in .wxml is defined in some .wxss)
#   8. project.config.json  (cloudfunctionRoot present)
#
# EXIT CODE: 0 = all passed, 1 = at least one FAIL.
# NOTE: this can NOT verify "it compiles in WeChat DevTools" or "it works in the
#       cloud". Those must be done by hand -- see docs/60-runbook.md step 4.
#
# READER WARNING (learned the hard way while writing this script):
#   Do NOT read repo files with Get-Content -Raw here. On Windows PowerShell 5.1
#   that decodes BOM-less UTF-8 as GBK, so files containing Chinese text may come
#   back mangled -- and only SOME of them fail, which looks like "2 of the 4
#   package.json are invalid" when they are perfectly valid.
#   Always use the ReadText helper below ([IO.File]::ReadAllText with UTF8).
#   This is the same root cause as docs/90-lessons-learned.md pitfall 1.

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $scriptDir
Set-Location $root

$script:failures = 0
$script:warnings = 0

function Section([string]$title) { Write-Host ''; Write-Host "== $title ==" }
function Pass([string]$msg) { Write-Host "  [PASS] $msg" }
function Fail([string]$msg) { Write-Host "  [FAIL] $msg"; $script:failures++ }
function Warn([string]$msg) { Write-Host "  [WARN] $msg"; $script:warnings++ }

# UTF-8 safe file reader. Use this instead of Get-Content -Raw (see warning above).
function ReadText([string]$path) {
  return [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
}

# X 2026-10-11: tmp/, output/ and design-preview are non-shipped artifact dirs (never in the
# repo). Walking them was slow and tripped sandbox ACLs on vendored python files, which made
# selfcheck unable to finish inside a restricted sandbox (C01 environment blocker).
$skip = '\\node_modules\\|\\.git\\|\\.cache\\|\\tmp\\|\\output\\|\\design-preview\\'

# X 2026-10-11: a single denied directory used to abort the whole run, because -Recurse emits a
# terminating error (C01 hit this on tmp\pdfs\jade-v2-python\... under a restricted sandbox).
# All root-wide walks go through this helper: denied reads are collected instead of thrown, and
# any denied path OUTSIDE the excluded dirs is surfaced as a WARN at the end of section 1, so a
# silently skipped check can never look like a passed one.
$walkErrors = New-Object System.Collections.Generic.List[string]
function GetTreeFiles([string]$pattern) {
  $errs = $null
  $items = Get-ChildItem -Recurse -File -Filter $pattern -ErrorAction SilentlyContinue -ErrorVariable errs |
    Where-Object { $_.FullName -notmatch $skip }
  foreach ($e in @($errs)) { [void]$walkErrors.Add([string]$e.Exception.Message) }
  return @($items)
}

# ---------- 1. JS syntax ----------
Section '1. JS syntax (node --check)'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Warn 'node not found on PATH; skipped'
}
else {
  $jsFiles = GetTreeFiles '*.js'
  $bad = @()
  foreach ($f in $jsFiles) {
    & node --check $f.FullName 2>$null
    if ($LASTEXITCODE -ne 0) { $bad += $f.FullName }
  }
  if ($bad.Count -gt 0) { Fail "syntax errors in: $($bad -join ', ')" }
  else { Pass "checked $($jsFiles.Count) files, 0 failed" }
}

# ---------- 2. JSON validity ----------
Section '2. JSON validity'
$jsonFiles = GetTreeFiles '*.json'
$badJson = @()
foreach ($f in $jsonFiles) {
  try { ReadText $f.FullName | ConvertFrom-Json | Out-Null }
  catch { $badJson += $f.FullName }
}
if ($badJson.Count -gt 0) { Fail "invalid JSON: $($badJson -join ', ')" }
else { Pass "checked $($jsonFiles.Count) files, 0 invalid" }

# ---------- 3. Route files ----------
Section '3. Route files declared in app.json'
$appJson = Get-Content -Raw app.json | ConvertFrom-Json
$missingRoute = @()
$noWxss = @()
foreach ($p in $appJson.pages) {
  foreach ($ext in @('.js', '.wxml')) {
    if (-not (Test-Path -LiteralPath ($p + $ext))) { $missingRoute += ($p + $ext) }
  }
  if (-not (Test-Path -LiteralPath ($p + '.wxss'))) { $noWxss += $p }
}
if ($missingRoute.Count -gt 0) { Fail "missing required files: $($missingRoute -join ', ')" }
else { Pass "all $($appJson.pages.Count) pages have .js and .wxml" }
if ($noWxss.Count -gt 0) {
  Warn "no per-page .wxss (styles must come from app.wxss): $($noWxss.Count) pages"
}

# ---------- 4. Document references ----------
Section '4. Document references (numbered docs and round task books)'
$mdFiles = GetTreeFiles '*.md'
$refs = New-Object System.Collections.Generic.HashSet[string]
# Match the complete basename, not the numeric suffix inside a task-book name.
# A hyphen belongs to a filename: line-b-b15-review-task.md is not 15-review-task.md.
# Keep both legacy round-N names and the new round-jade-N task books enforceable.
$docRefPattern = '(?<![A-Za-z0-9_-])(?:round-(?:jade-)?[0-9]+|[0-9]{2})-[a-z0-9-]+\.md(?![A-Za-z0-9_.-])'
foreach ($f in $mdFiles) {
  $text = ReadText $f.FullName
  foreach ($m in [regex]::Matches($text, $docRefPattern)) { [void]$refs.Add($m.Value) }
}
$docsDir = Join-Path $root 'docs'
$tasksDir = Join-Path $root 'tasks'
$redesignDir = Join-Path $docsDir 'ui-redesign'
$missingRefs = @()
foreach ($r in $refs) {
  $found = (Test-Path -LiteralPath (Join-Path $docsDir $r)) -or
           (Test-Path -LiteralPath (Join-Path $tasksDir $r)) -or
           (Test-Path -LiteralPath (Join-Path $tasksDir ('round-' + $r))) -or
           (Test-Path -LiteralPath (Join-Path $redesignDir $r))
  if (-not $found) { $missingRefs += $r }
}
if ($missingRefs.Count -gt 0) { Fail "dangling doc references: $($missingRefs -join ', ')" }
else { Pass "all $($refs.Count) referenced docs exist" }

# ---------- 5. Cloud functions ----------
Section '5. Cloud functions'
$fnDir = Join-Path $root 'cloudfunctions'
if (-not (Test-Path -LiteralPath $fnDir)) { Fail 'cloudfunctions/ not found' }
else {
  $fns = Get-ChildItem -Directory -LiteralPath $fnDir
  $badFn = @()
  foreach ($fn in $fns) {
    $idx = Join-Path $fn.FullName 'index.js'
    $pkg = Join-Path $fn.FullName 'package.json'
    if (-not (Test-Path -LiteralPath $idx)) { $badFn += "$($fn.Name): no index.js"; continue }
    if (-not (Select-String -Path $idx -Pattern 'exports\.main' -Quiet)) { $badFn += "$($fn.Name): no exports.main" }
    if (-not (Test-Path -LiteralPath $pkg)) { $badFn += "$($fn.Name): no package.json" }
    elseif (-not (Select-String -Path $pkg -Pattern 'wx-server-sdk' -Quiet)) { $badFn += "$($fn.Name): package.json without wx-server-sdk" }
  }
  if ($badFn.Count -gt 0) { Fail "cloud function problems: $($badFn -join '; ')" }
  else { Pass "checked $($fns.Count) functions, all have index.js + exports.main + package.json" }

  # Admin identity must stay single-sourced (docs/73 B0 contract).
  # History: the ADMIN_OPENIDS whitelist existed as a copy in login / shiftList / userList;
  # editing one and forgetting the others silently changes who is an admin.
  # The single source of truth is now users.role === 'admin' -- so ANY reappearance is a FAIL,
  # not a warning. Negative sample verified: re-adding the constant turns this check red.
  $whitelistFiles = @()
  foreach ($fn in $fns) {
    $idx = Join-Path $fn.FullName 'index.js'
    if ((Test-Path -LiteralPath $idx) -and (ReadText $idx).Contains('ADMIN_OPENIDS')) { $whitelistFiles += $fn.Name }
  }
  if ($whitelistFiles.Count -gt 0) {
    Fail "ADMIN_OPENIDS reappeared in $($whitelistFiles.Count) function(s) ($($whitelistFiles -join ', ')); admin check must stay single-sourced on users.role - see docs/73 B0 contract"
  }
  else { Pass 'no ADMIN_OPENIDS whitelist in cloud functions (admin check single-sourced)' }
}

# ---------- 6. Secret scan ----------
Section '6. Secret scan (mini program side)'
# C-07 fix (2026-09-28): this check used to be rg-only, and when rg was missing it just
# printed a WARN -- so on a machine without ripgrep the secret scan silently did not run
# while the summary still said "offline checks passed". A skipped check must not look like
# a passing check. Now: rg when available, otherwise the same scan through Select-String.
$secretPattern = 'appsecret|api_?key|secretkey|private_?key'
$scanTargets = @()
foreach ($t in @('pages', 'utils')) {
  if (Test-Path -LiteralPath (Join-Path $root $t)) { $scanTargets += (Join-Path $root $t) }
}
$appJs = Join-Path $root 'app.js'
if (Test-Path -LiteralPath $appJs) { $scanTargets += $appJs }
if (Get-Command rg -ErrorAction SilentlyContinue) {
  $hits = & rg -n -i $secretPattern $scanTargets 2>$null
  if ($hits) { Fail "possible secret in mini program code:`n$hits" } else { Pass 'no secret-like strings in pages/ utils/ app.js (rg)' }
}
else {
  $hits = @()
  foreach ($t in $scanTargets) {
    $items = Get-ChildItem -LiteralPath $t -Recurse -File -ErrorAction SilentlyContinue
    foreach ($f in $items) {
      $m = Select-String -LiteralPath $f.FullName -Pattern $secretPattern -AllMatches -ErrorAction SilentlyContinue
      foreach ($x in $m) { $hits += "$($f.FullName):$($x.LineNumber): $($x.Line.Trim())" }
    }
  }
  if ($hits.Count -gt 0) { Fail "possible secret in mini program code:`n$($hits -join "`n")" }
  else { Pass 'no secret-like strings in pages/ utils/ app.js (Select-String fallback, no rg)' }
}

# ---------- 7. WXML class coverage ----------
Section '7. WXML class coverage'
$wxssFiles = GetTreeFiles '*.wxss'
$defined = New-Object System.Collections.Generic.HashSet[string]
foreach ($f in $wxssFiles) {
  $t = [IO.File]::ReadAllText($f.FullName)
  foreach ($m in [regex]::Matches($t, '\.([a-zA-Z][\w-]*)')) { [void]$defined.Add($m.Groups[1].Value) }
}
$wxmlFiles = GetTreeFiles '*.wxml'
$missingClasses = @()
foreach ($f in $wxmlFiles) {
  $t = [IO.File]::ReadAllText($f.FullName)
  $used = New-Object System.Collections.Generic.HashSet[string]
  foreach ($m in [regex]::Matches($t, 'class="([^"]*)"')) {
    $v = $m.Groups[1].Value
    $lit = ([regex]::Matches($v, "'([^']*)'") | ForEach-Object { $_.Groups[1].Value }) -join ' '
    $plain = [regex]::Replace($v, '\{\{[^}]*\}\}', ' ')
    foreach ($tok in (($plain + ' ' + $lit) -split '\s+')) {
      if ($tok -match '^[a-zA-Z][\w-]*$') { [void]$used.Add($tok) }
    }
  }
  foreach ($c in $used) { if (-not $defined.Contains($c)) { $missingClasses += "$($f.Name):$c" } }
}
if ($missingClasses.Count -gt 0) { Warn "classes with no style rule: $($missingClasses -join ', ')" }
else { Pass "checked $($wxmlFiles.Count) wxml files, every class is defined in some wxss" }

# ---------- 8. project.config.json ----------
Section '8. project.config.json'
$pc = ReadText (Join-Path $root 'project.config.json') | ConvertFrom-Json
if (-not $pc.cloudfunctionRoot) { Fail 'cloudfunctionRoot missing: DevTools cannot deploy cloudfunctions/' }
else { Pass "cloudfunctionRoot = $($pc.cloudfunctionRoot)" }
if ($pc.libVersion -eq 'trial') { Warn 'libVersion = trial; pin a stable base library before submitting for review' }

# ---------- 9. Local cloud-function cases (mock) ----------
Section '9. Local cloud-function cases (mock)'
$runner = Join-Path $scriptDir 'local-test\run-cases.js'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Warn 'node not found; skipped' }
else {
  foreach ($suite in @(
      @{ File = 'local-test\run-cases.js'; Label = 'privilege/boundary' },
      @{ File = 'local-test\run-features.js'; Label = 'features' },
      @{ File = 'local-test\run-pages.js'; Label = 'pages' },
      @{ File = 'local-test\run-services.js'; Label = 'services' },
      @{ File = 'local-test\run-requests.js'; Label = 'requests' },
      @{ File = 'local-test\run-records.js'; Label = 'records' },
      @{ File = 'local-test\run-ledger.js'; Label = 'round-13 ledger' },
      @{ File = 'local-test\run-session.js'; Label = 'round-13 session state' },
      @{ File = 'local-test\run-probe.js'; Label = 'probe retry' },
      @{ File = 'local-test\run-consistency.js'; Label = 'config/cloud contracts' },
      @{ File = 'local-test\run-migration-admin.js'; Label = 'migration admin policy' },
      @{ File = 'local-test\run-migration-gate.js'; Label = 'migration read-only gate' },
      @{ File = 'local-test\run-migration-pages.js'; Label = 'migration pages' },
      @{ File = 'local-test\run-migration-tools.js'; Label = 'migration data tools' },
      @{ File = 'local-test\run-migration-activation.js'; Label = 'migration owner activation' },
      @{ File = 'local-test\jade-v2-1\run-r5-contracts.js'; Label = 'R5/R6 backend contracts' },
      @{ File = 'local-test\jade-v2-1\run-r6-client-ledger-reminder.js'; Label = 'R6 client/reminder contracts' }
    )) {
    $path = Join-Path $scriptDir $suite.File
    if (-not (Test-Path -LiteralPath $path)) { Warn "$($suite.File) not found; skipped"; continue }
    $caseOut = & node $path 2>&1
    $caseCode = $LASTEXITCODE
    $caseSummary = ($caseOut | Select-String -Pattern '^(PASS=|FEATURE PASS=|PAGE PASS=|R5-CONTRACTS PASS=|R6-CLIENT-LEDGER-REMINDER PASS=)' | Select-Object -First 1)
    if ($caseCode -ne 0) { Fail "$($suite.Label) suite reported FAIL: $caseSummary" }
    elseif ($caseSummary) { Pass "$($suite.Label): $($caseSummary.Line)" }
    else { Warn "$($suite.Label) suite produced no summary line" }
  }
}

# ---------- 10. Compile-risk static checks ----------
# These three are the most common "file-level" reasons a mini program fails to
# compile in DevTools. They cannot PROVE compilation, but they remove the usual
# suspects before the human opens the IDE.
Section '10. Compile-risk static checks (WXML / WXSS / usingComponents)'

$tagRe = @'
<(/?)([a-zA-Z][\w\-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(/?)>
'@
$tagRe = $tagRe.Trim()

$wxmlAll = GetTreeFiles '*.wxml'
$wxmlProblems = @()
foreach ($f in $wxmlAll) {
  $t = [regex]::Replace((ReadText $f.FullName), '<!--.*?-->', '', 'Singleline')
  $stack = New-Object System.Collections.ArrayList
  $problem = $null
  foreach ($m in [regex]::Matches($t, $tagRe)) {
    $isClose = $m.Groups[1].Value -eq '/'
    $tag = $m.Groups[2].Value
    $selfClose = $m.Groups[4].Value -eq '/'
    if ($selfClose) { continue }
    if ($isClose) {
      if ($stack.Count -eq 0) { $problem = "unexpected </$tag>"; break }
      $top = $stack[$stack.Count - 1]
      if ($top -ne $tag) { $problem = "expected </$top> but found </$tag>"; break }
      $stack.RemoveAt($stack.Count - 1)
    }
    else { [void]$stack.Add($tag) }
  }
  if (-not $problem -and $stack.Count -gt 0) { $problem = 'unclosed tag(s): ' + ($stack -join ',') }
  if ($problem) { $wxmlProblems += "$($f.Name): $problem" }
}
if ($wxmlProblems.Count -gt 0) { Fail "WXML not well-formed -> $($wxmlProblems -join '; ')" }
else { Pass "checked $($wxmlAll.Count) wxml files, all tags balanced" }

$wxssAll2 = GetTreeFiles '*.wxss'
$wxssProblems = @()
foreach ($f in $wxssAll2) {
  $t = [regex]::Replace((ReadText $f.FullName), '/\*.*?\*/', '', 'Singleline')
  $open = ([regex]::Matches($t, '\{')).Count
  $close = ([regex]::Matches($t, '\}')).Count
  if ($open -ne $close) { $wxssProblems += "$($f.Name): {=$open }=$close" }
}
if ($wxssProblems.Count -gt 0) { Fail "WXSS brace mismatch -> $($wxssProblems -join '; ')" }
else { Pass "checked $($wxssAll2.Count) wxss files, braces balanced" }

$compProblems = @()
$compCount = 0
foreach ($f in $jsonFiles) {
  $j = $null
  try {
    $jsonText = ReadText $f.FullName
    # Evidence arrays are not component maps, even when the pipeline unwraps one item.
    if (-not $jsonText.TrimStart().StartsWith('{')) { continue }
    $j = $jsonText | ConvertFrom-Json
  } catch { continue }
  if ($j -isnot [PSCustomObject]) { continue }
  $componentProperty = $j.PSObject.Properties['usingComponents']
  if ($null -eq $componentProperty) { continue }
  $componentMap = $componentProperty.Value
  if ($componentMap -isnot [PSCustomObject]) {
    $compProblems += "$($f.Name): usingComponents must be an object"
    continue
  }
  foreach ($p in $componentMap.PSObject.Properties) {
    if ($p.Value -isnot [string] -or [string]::IsNullOrWhiteSpace($p.Value)) {
      $compProblems += "$($f.Name): component '$($p.Name)' must have a nonempty string path"
      continue
    }
    $rel = [string]$p.Value
    if ($rel -like 'plugin://*') { continue }
    $compCount++
    if ($rel.StartsWith('/')) { $base = Join-Path $root $rel.TrimStart('/') }
    else { $base = Join-Path $f.DirectoryName $rel }
    foreach ($ext in @('.js', '.json', '.wxml')) {
      if (-not (Test-Path -LiteralPath ($base + $ext))) { $compProblems += "$($f.Name): $rel$ext missing" }
    }
  }
}
if ($compProblems.Count -gt 0) { Fail "usingComponents -> $($compProblems -join '; ')" }
elseif ($compCount -eq 0) { Pass 'no custom components declared (nothing to check)' }
else { Pass "checked $compCount component references, all files present" }

# ---------- 11. Front-end call actions vs cloud function actions ----------
# The most common silent breakage: a page calls { action: 'x' } that the cloud
# function never implemented -> the button does nothing but nothing "errors".
Section '11. Front-end -> cloud function action mapping'

$callReSrc = @'
(?s)call\(\s*'([A-Za-z]+)'.{0,200}?action:\s*'([A-Za-z]+)'
'@
$actionReSrc = @'
(?s)action\s*===\s*'([A-Za-z]+)'
'@
# X migration (2026-10-11): allow-guard idioms also count as implementation evidence.
#   1) action !== 'x'  -> the guard only admits the enumerated actions (ledgerBook list/create).
#   2) ['a','b'].indexOf(action) allowlist -> (ledgerExport create/status/download).
# Such an action is then served by an explicit branch or by a trailing fallthrough handler.
# A name admitted by the guard but served by neither is still missed here, so prefer an
# explicit action === 'x' branch when adding actions (strict form stays the primary evidence).
# NOTE: keep this file ASCII-only - Windows PowerShell 5.1 reads BOM-less UTF-8 as GBK.
$allowReSrc = @'
(?s)(?<!typeof\s)action\s*!==\s*'([A-Za-z]+)'
'@
$listReSrc = @'
\[([^\[\]]*?)\]\.indexOf\(\s*action\s*\)
'@
$nameReSrc = "'([A-Za-z]+)'"
$callRe = [regex]$callReSrc.Trim()
$actionRe = [regex]$actionReSrc.Trim()
$allowRe = [regex]$allowReSrc.Trim()
$listRe = [regex]$listReSrc.Trim()
$nameRe = [regex]$nameReSrc.Trim()
# X migration (2026-10-14, A02): `<mod>.actions.includes(action)` also counts as implementation
# evidence (B02 registers the six correction actions through this idiom). Resolve <mod> via its
# require() binding, then read the exported actions array literal. A name admitted but served by
# neither a strict branch nor the module handler is still missed here.
$memberReSrc = @'
([A-Za-z_$][A-Za-z0-9_$]*)\.actions\s*\.includes\(\s*action\s*\)
'@
$memberRe = [regex]$memberReSrc.Trim()
$exportsArrRe = [regex]'actions\s*:\s*([A-Za-z_$][A-Za-z0-9_$]*)'

$pageDir = Join-Path $root 'pages'
$pageJs = @()
if (Test-Path -LiteralPath $pageDir) {
  $pageJs = Get-ChildItem -Recurse -File -Filter *.js -Path $pageDir | Where-Object { $_.FullName -notmatch $skip }
}

$fePairs = New-Object System.Collections.Generic.HashSet[string]
foreach ($f in $pageJs) {
  foreach ($m in $callRe.Matches((ReadText $f.FullName))) {
    [void]$fePairs.Add($m.Groups[1].Value + '|' + $m.Groups[2].Value)
  }
}

$implPairs = New-Object System.Collections.Generic.HashSet[string]
if (Test-Path -LiteralPath $fnDir) {
  foreach ($fn in (Get-ChildItem -Directory -LiteralPath $fnDir)) {
    $idx = Join-Path $fn.FullName 'index.js'
    if (-not (Test-Path -LiteralPath $idx)) { continue }
    $implSrc = ReadText $idx
    foreach ($m in $actionRe.Matches($implSrc)) {
      [void]$implPairs.Add($fn.Name + '|' + $m.Groups[1].Value)
    }
    foreach ($m in $allowRe.Matches($implSrc)) {
      [void]$implPairs.Add($fn.Name + '|' + $m.Groups[1].Value)
    }
    foreach ($m in $listRe.Matches($implSrc)) {
      foreach ($n in $nameRe.Matches($m.Groups[1].Value)) {
        [void]$implPairs.Add($fn.Name + '|' + $n.Groups[1].Value)
      }
    }
    foreach ($m in $memberRe.Matches($implSrc)) {
      $varName = $m.Groups[1].Value
      $reqMatch = ([regex]("\b" + [regex]::Escape($varName) + "\s*=\s*require\(\s*'([^']+)'\s*\)")).Match($implSrc)
      if (-not $reqMatch.Success) { continue }
      $modRel = $reqMatch.Groups[1].Value -replace '^\./', ''
      $modPath = Join-Path $fn.FullName $modRel
      if (-not (Test-Path -LiteralPath $modPath)) { $modPath = $modPath + '.js' }
      if (-not (Test-Path -LiteralPath $modPath)) { continue }
      $modSrc = ReadText $modPath
      $expMatch = $exportsArrRe.Match($modSrc)
      if (-not $expMatch.Success) { continue }
      $arrRe = [regex]("(?:const|let|var)\s+" + [regex]::Escape($expMatch.Groups[1].Value) + "\s*=\s*\[([^\]]*)\]")
      $arrMatch = $arrRe.Match($modSrc)
      if (-not $arrMatch.Success) { continue }
      foreach ($n in $nameRe.Matches($arrMatch.Groups[1].Value)) {
        [void]$implPairs.Add($fn.Name + '|' + $n.Groups[1].Value)
      }
    }
  }
}

$unmatched = @($fePairs | Where-Object { -not $implPairs.Contains($_) })
if ($unmatched.Count -gt 0) {
  Fail "page calls an action that is not implemented: $($unmatched -join ', ')"
}
else {
  Pass "checked $($fePairs.Count) front-end call actions, every one is implemented"
}

$unused = @($implPairs | Where-Object { -not $fePairs.Contains($_) })
if ($unused.Count -gt 0) {
  Warn "implemented but never called by a page (dead feature?): $($unused -join ', ')"
}

  Section '12. Image asset naming'

  # Rule (see docs/10 section 1.4): lowercase ASCII, hyphen-separated,
  # no Chinese, no spaces, no brackets, no underscores, no @2x suffix.
  # WeChat mini programs do NOT pick density variants automatically, so an
  # '@2x' in the name only creates confusion.
  $imgRoot = Join-Path (Get-Location) 'images'
  if (-not (Test-Path -LiteralPath $imgRoot)) {
    Pass 'no images/ directory yet; nothing to check'
  }
  else {
    $nameRe = '^[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|jpeg|gif|svg|webp)$'
    $badNames = @()
    $imgCount = 0
    foreach ($f in (Get-ChildItem -LiteralPath $imgRoot -Recurse -File)) {
      $imgCount++
      if ($f.Name -notmatch $nameRe) {
        $badNames += $f.FullName.Replace((Get-Location).Path + '\', '')
      }
    }
    if ($badNames.Count -gt 0) {
      Fail "image names break the rule (lowercase + hyphens only; no Chinese/space/brackets/@2x): $($badNames -join ', ')"
    }
    else {
      Pass "checked $imgCount image files, all follow the naming rule"
    }
  }

# Denied reads inside the by-design excluded dirs are expected under a restricted sandbox;
# anything else is reported so the run cannot silently cover less than it claims.
$foreignDenied = @()
foreach ($m in $walkErrors) {
  if ($m -notmatch $skip -and $m -match 'Access to the path') { $foreignDenied += $m }
}
if ($foreignDenied.Count -gt 0) {
  Warn "$($foreignDenied.Count) path(s) denied while walking the tree (outside the excluded dirs): $($foreignDenied -join ' ; ')"
}

  # ---------- summary ----------
Write-Host ''
Write-Host '========================================'
Write-Host "FAIL=$($script:failures)  WARN=$($script:warnings)"
if ($script:failures -gt 0) { Write-Host 'RESULT: NOT READY (fix FAIL items)'; exit 1 }
Write-Host 'RESULT: offline checks passed'
Write-Host 'Still NOT verified: DevTools compile, cloud deploy, real device,'
Write-Host 'and the docs/50 cases that need a live cloud environment.'
exit 0
