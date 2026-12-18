$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$managedDir = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.pi\agent'
$nodeDir = Join-Path $env:LOCALAPPDATA 'pi-node\current'
$legacyDir = Join-Path $HOME '.local'

# Let the official installer find a standalone runtime or a legacy Pi from this repo.
if (Test-Path -LiteralPath (Join-Path $nodeDir 'node.exe')) { $env:Path = "$nodeDir;$env:Path" }
if (Test-Path -LiteralPath (Join-Path $legacyDir 'pi.cmd')) { $env:Path = "$env:Path;$legacyDir" }
$installer = Join-Path ([IO.Path]::GetTempPath()) "pi-install-$([guid]::NewGuid()).ps1"
try {
    Invoke-WebRequest -UseBasicParsing -Uri 'https://pi.dev/install.ps1' -OutFile $installer
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $installer
    if ($LASTEXITCODE -ne 0) { throw 'Pi installation failed.' }
} finally {
    Remove-Item -LiteralPath $installer -ErrorAction SilentlyContinue
}

# Use the managed launcher directly. Do not fall back to an old npm shim on PATH.
$pi = Join-Path $managedDir 'bin\pi.cmd'
$marker = Join-Path $managedDir 'install\managed-install.json'
if (-not (Test-Path -LiteralPath $pi -PathType Leaf) -or -not (Test-Path -LiteralPath $marker -PathType Leaf)) {
    throw 'Managed Pi was not found. Run the installer again and accept the install or migration.'
}
if (Test-Path -LiteralPath (Join-Path $nodeDir 'node.exe')) { $env:Path = "$nodeDir;$env:Path" }
& $pi --version
if ($LASTEXITCODE -ne 0) { throw 'Pi did not start.' }
foreach ($package in @(
    'npm:pi-subagents@0.90.0'
    'npm:pi-web-access@0.48.0'
    'npm:@probabl/pi-ask-user-question@0.2.2'
    'npm:@pi-plugins/fast-mode@0.2.1'
    'npm:pi-lens'
)) {
    & $pi install $package
    if ($LASTEXITCODE -ne 0) { throw "Pi package installation failed: $package" }
}
& npm.cmd install --global hunkdiff
if ($LASTEXITCODE -ne 0) { throw 'Hunk installation failed.' }
& npx.cmd --yes skills add modem-dev/hunk -g --skill hunk-review -a pi --yes
if ($LASTEXITCODE -ne 0) { throw 'Hunk review skill installation failed.' }
& node.exe (Join-Path $scriptDir 'pi-config/apply.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Pi configuration failed.' }

Write-Host 'Run pi in Windows Terminal, then /login to select a provider.'
