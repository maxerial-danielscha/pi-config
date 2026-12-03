$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$prefix = Join-Path $HOME '.local'

if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) { throw 'Install Node.js >=22.19 before running this script.' }
$nodeVersion = [version]((& node.exe --version).TrimStart('v'))
if ($nodeVersion -lt [version]'22.19') { throw 'Node.js >=22.19 required.' }
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'npm is required.' }

$pi = Join-Path $prefix 'pi.cmd'
if (-not (Test-Path -LiteralPath $pi) -or (& $pi --version) -ne '1.7.0') {
    & npm.cmd install --global --prefix $prefix --ignore-scripts '@earendil-works/pi-coding-agent@1.7.0'
    if ($LASTEXITCODE -ne 0) { throw 'Pi installation failed.' }
}
foreach ($package in @('npm:pi-subagents@0.90.0', 'npm:pi-web-access@0.48.0', 'npm:@probabl/pi-ask-user-question@0.2.2')) {
    & $pi install $package
    if ($LASTEXITCODE -ne 0) { throw "Pi package installation failed: $package" }
}
& node.exe (Join-Path $scriptDir 'pi-config/apply.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Pi configuration failed.' }

$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($prefix -notin ($userPath -split ';')) {
    [Environment]::SetEnvironmentVariable('Path', (@($userPath, $prefix) | Where-Object { $_ }) -join ';', 'User')
}
if ($prefix -notin ($env:Path -split ';')) { $env:Path = "$env:Path;$prefix" }
& $pi --version
if ($LASTEXITCODE -ne 0) { throw 'Pi did not start.' }
Write-Host 'Run pi in Windows Terminal, then /login to select a provider.'
