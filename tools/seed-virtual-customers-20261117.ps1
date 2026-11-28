param(
  [string]$Project = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$OutputRoot = (Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..')).Path 'output\account-phone-only-20261117'),
  [switch]$Execute
)

$ErrorActionPreference = 'Stop'
$projectPath = (Resolve-Path -LiteralPath $Project).Path
$outputPath = [IO.Path]::GetFullPath($OutputRoot)
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null

# Keep the evaluated source free of quote characters. The WeChat IDE bridge
# normalizes quoted --fn-source values before evaluating them.
$checkSource = @'
function(){var a=(getApp().globalData||{}).auth||{};var o=String.fromCharCode(111,119,110,101,114);var ad=String.fromCharCode(97,100,109,105,110);var rd=String.fromCharCode(114,101,97,100,121);return {hasSessionToken:!!a.sessionToken,hasContextToken:!!a.contextToken,isOwner:a.identity===o,isAdmin:a.role===ad,isReady:a.routeState===rd,tenantId:(a.tenant||{}).tenantId};}
'@

$executeSource = @'
function(){var a=(getApp().globalData||{}).auth||{};var o=String.fromCharCode(111,119,110,101,114);var ad=String.fromCharCode(97,100,109,105,110);var rd=String.fromCharCode(114,101,97,100,121);if(!a.contextToken||a.identity!==o||a.role!==ad||a.routeState!==rd){return Promise.resolve({blocked:true,code:1,hasSessionToken:!!a.sessionToken,hasContextToken:!!a.contextToken});}var n=String.fromCharCode(117,115,101,114,76,105,115,116);var action=String.fromCharCode(115,101,101,100,86,105,114,116,117,97,108,67,117,115,116,111,109,101,114,115);function request(){var data={schemaVersion:2,contextToken:a.contextToken,clientRequestId:Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)};data.action=action;return wx.cloud.callFunction({name:n,data:data}).then(function(r){return r.result;});}return request().then(function(first){return request().then(function(second){return {blocked:false,first:first,second:second};});});}
'@

function Invoke-Evaluate([string]$Source) {
  $oldPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $raw = (& wechatide.cmd -c Codex automation_evaluate --project $projectPath --fn-source $Source 2>&1 | Out-String)
  $exitCode = $LASTEXITCODE
  $ErrorActionPreference = $oldPreference
  if ($exitCode -ne 0) { throw "WECHATIDE_EXIT_$exitCode" }
  $start = $raw.IndexOf('{')
  if ($start -lt 0) { throw 'WECHATIDE_NO_JSON' }
  $response = $raw.Substring($start) | ConvertFrom-Json
  if (-not $response.ok -or -not $response.result -or -not $response.result.success) {
    throw ('WECHATIDE_EVALUATE_FAILED: ' + ($response.message -join '; '))
  }
  return $response.result.result.result
}

$checkedAt = (Get-Date).ToUniversalTime().ToString('o')
$status = Invoke-Evaluate $checkSource
$result = [ordered]@{
  checkedAt = $checkedAt
  project = $projectPath
  execute = [bool]$Execute
  auth = $status
}

if (-not $Execute) {
  $result.state = 'DRY_RUN'
} elseif ($status.hasContextToken -ne $true -or $status.isOwner -ne $true -or $status.isAdmin -ne $true -or $status.isReady -ne $true) {
  $result.state = 'AUTH_REQUIRED'
} else {
  $seed = Invoke-Evaluate $executeSource
  $result.seed = $seed
  if ($seed.blocked -eq $true) {
    $result.state = 'AUTH_REQUIRED'
  } elseif ($seed.first -and $seed.second -and $seed.first.code -eq 0 -and $seed.second.code -eq 0) {
    $result.state = 'SEEDED_OR_IDEMPOTENT'
  } else {
    $result.state = 'CALL_FAILED'
  }
}

$json = ConvertTo-Json -InputObject $result -Depth 16
[IO.File]::WriteAllText((Join-Path $outputPath 'seed-result.json'), $json + "`n", (New-Object System.Text.UTF8Encoding($false)))
$json
if ($result.state -notin @('DRY_RUN', 'SEEDED_OR_IDEMPOTENT')) { exit 2 }
