# Run the read-only collection permission probe.
# ASCII comments only; the Chinese install path is discovered by wildcard
# (see docs/90 pitfall 1 - never hardcode non-ASCII in scripts).
#
# The simulator may still be cold right after `auto` starts: the first few
# wx.cloud calls time out. tools/probe-collections.js now warms up and retries
# (todo A-12), so a cold start is reported as such instead of a fake UNKNOWN.
# The sleep below only shortens that window; it is not what makes the probe pass.

$cli  = (Get-Item 'C:\Program Files (x86)\Tencent\*\cli.bat' | Select-Object -First 1).FullName
$proj = Split-Path -Parent $PSScriptRoot

Write-Output '--- starting automation mode ---'
& $cli auto --project $proj --auto-port 9420 --trust-project 2>&1 | Select-Object -Last 5

Start-Sleep -Seconds 8

Write-Output '--- probe (read-only) ---'
& node (Join-Path $PSScriptRoot 'probe-collections.js') 2>&1
exit $LASTEXITCODE
