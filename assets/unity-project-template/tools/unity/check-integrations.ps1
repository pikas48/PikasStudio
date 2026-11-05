#requires -Version 7.2
[CmdletBinding()]
param([Parameter(Mandatory)][string]$ProjectPath,[string]$UnityCliPath='unity',[switch]$SkipOnline)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/common.ps1"
$root=[IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath((Resolve-Path -LiteralPath $ProjectPath).Path))
$root=Get-StudioPhysicalDirectory $root
$manifest=Get-Content -Raw -LiteralPath (Join-Path $root 'Packages/manifest.json') | ConvertFrom-Json -AsHashtable
$lockFile=Join-Path $root 'Packages/packages-lock.json'
$locked=if (Test-Path -LiteralPath $lockFile) { (Get-Content -Raw -LiteralPath $lockFile | ConvertFrom-Json -AsHashtable).dependencies } else { @{} }
$editor=(Get-Content -Raw -LiteralPath (Join-Path $root 'ProjectSettings/ProjectVersion.txt')) -replace '(?s).*?m_EditorVersion:\s*([^\r\n]+).*','$1'
$cli=& "$PSScriptRoot/check-cli.ps1" -ProjectPath $root -UnityCliPath $UnityCliPath -SkipOnline:$SkipOnline | ConvertFrom-Json
$pipeline=[ordered]@{status='missing';installed_version=$manifest.dependencies['com.unity.pipeline'];latest_version=$null;latest_status='unknown';source='https://packages.unity.com/com.unity.pipeline';compatibility='requires Unity 6+; verify package metadata for this Editor'}
if ($pipeline.installed_version) { $pipeline.status='installed-not-connection-proof' }
$mcp=[ordered]@{status='missing';project_path=$null;package_reference=$manifest.dependencies['com.coplaydev.unity-mcp'];package_version=$null;server_version=$null;latest_version=$null;latest_status='unknown';source='https://github.com/CoplayDev/unity-mcp/releases';connection='unverified-use-Codex-session-handshake';compatibility='unverified-check-current-package-and-server-requirements'}
if ($mcp.package_reference) { $mcp.status='package-present-not-connection-proof' }
if ($locked['com.coplaydev.unity-mcp']) { $mcp.locked_reference=$locked['com.coplaydev.unity-mcp'].version }
# Resolve embedded/local or the exact locked cache. Never pick the first stale cache.
$locations=@()
$embedded=Join-Path $root 'Packages/com.coplaydev.unity-mcp/package.json'
$mcpLock=$locked['com.coplaydev.unity-mcp']
$cache=Join-Path $root 'Library/PackageCache'
if (Test-Path -LiteralPath $embedded) { $locations=@($embedded) }
elseif ($mcp.package_reference -like 'file:*') {
 $local=[IO.Path]::GetFullPath((Join-Path "$root/Packages" $mcp.package_reference.Substring(5)))
 if ($local.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath "$local/package.json")) { $locations=@("$local/package.json") }
}
elseif (Test-Path -LiteralPath $cache) {
 foreach ($folder in Get-ChildItem -LiteralPath $cache -Directory | Where-Object Name -Like 'com.coplaydev.unity-mcp@*') {
  $file=Join-Path $folder.FullName 'package.json';if (-not (Test-Path -LiteralPath $file)) { continue }
  try { $metadata=Get-Content -Raw -LiteralPath $file | ConvertFrom-Json } catch { continue }
  $suffix=$folder.Name.Substring('com.coplaydev.unity-mcp@'.Length)
  $matches=if ($mcpLock.hash) { $suffix -eq $mcpLock.hash -or ($suffix.Length -ge 7 -and $mcpLock.hash.StartsWith($suffix,[StringComparison]::OrdinalIgnoreCase)) } else { $mcpLock.source -ne 'git' -and $metadata.version -eq $mcpLock.version -and $mcpLock.version }
  if ($matches) { $locations+=@($file) }
 }
}
$mcp.metadata_status='unknown-active-package'
if ($locations.Count -eq 1) {
 try { $package=Get-Content -Raw -LiteralPath $locations[0] | ConvertFrom-Json
  if ($package.name -eq 'com.coplaydev.unity-mcp' -and $package.version) { $mcp.package_version=$package.version;$mcp.unity_minimum=$package.unity;$mcp.metadata_status='resolved-active-package';$mcp.metadata_path=[IO.Path]::GetRelativePath($root,$locations[0]).Replace('\','/') }
 } catch { $mcp.metadata_status='unknown-unreadable-metadata' }
} elseif ($locations.Count -gt 1) { $mcp.metadata_status='unknown-ambiguous-active-package' }
if (-not $SkipOnline) {
 try {
  $releases=Invoke-RestMethod -Uri 'https://api.github.com/repos/CoplayDev/unity-mcp/releases' -Headers @{'User-Agent'='Codex-Game-Studio'} -TimeoutSec 20
  $latest=$releases | Where-Object { -not $_.draft -and -not $_.prerelease } | Sort-Object published_at -Descending | Select-Object -First 1
  if ($latest.tag_name) { $mcp.latest_version=$latest.tag_name;$mcp.latest_status=if (-not $mcp.package_version) {'unknown-installed-version'} elseif ($mcp.package_version.TrimStart('v') -eq $latest.tag_name.TrimStart('v')) {'current-package-server-unverified'} else {'different-review-upgrade'} }
 } catch { $mcp.latest_status='unknown-release-lookup-failed' }
 try {
  $registry=Invoke-RestMethod -Uri $pipeline.source -TimeoutSec 20
  $pipeline.latest_version=$registry.'dist-tags'.latest
  if ($pipeline.latest_version) { $pipeline.latest_status=if (-not $pipeline.installed_version) {'missing'} elseif ($pipeline.installed_version -eq $pipeline.latest_version) {'current'} else {'different-review-compatible-version'} }
 } catch { $pipeline.latest_status='unknown-registry-lookup-failed' }
}
[ordered]@{schema_version=1;checked_at=[DateTime]::UtcNow.ToString('o');editor_version=$editor.Trim();cli=$cli;pipeline=$pipeline;mcp=$mcp;selected_path=$cli.next_path;notes=@('Read-only discovery: no software or package was installed.','Confirm MCP server identity/version/project through its live handshake; configuration alone is not a connection.','If latest or compatibility is unknown, follow the canonical source during setup-engine.','Suggest missing tools and compatible upgrades, but proceed with batch if user declines.')} | ConvertTo-Json -Depth 30
