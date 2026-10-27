#requires -Version 7.2
[CmdletBinding(SupportsShouldProcess)]
param(
 [Parameter(Mandatory)][string]$ProjectPath,
 [ValidateSet('Initialize','Update')][string]$Mode='Initialize',
 [switch]$InstallSkills,
 [switch]$DryRun,
 [switch]$Force,
 [string]$NodePath=''
)
$ErrorActionPreference='Stop'
if ($Force) { throw '-Force was removed: use -Mode Update. Modified files are preserved for manual merging.' }
if ($NodePath) { $nodeCommand=(Resolve-Path -LiteralPath $NodePath).Path } elseif (Get-Command node -ErrorAction SilentlyContinue) { $nodeCommand=(Get-Command node).Source } else { throw 'Node.js 20+ must be on PATH, or provide -NodePath to a compatible node.exe. No machine-specific runtime is embedded in this template.' }
$nodeMajor = [int]((& $nodeCommand -p 'process.versions.node.split(".")[0]') | Select-Object -Last 1)
if ($nodeMajor -lt 20) { throw 'Node.js 20+ required' }
$package=Split-Path -Parent $PSScriptRoot
$template=Join-Path $package 'assets/unity-project-template'
$root=[IO.Path]::TrimEndingDirectorySeparator((Resolve-Path -LiteralPath $ProjectPath).Path)
function Get-InstallPath([string]$Relative,[ValidateSet('File','Directory')][string]$PathType='File') {
 if ([IO.Path]::IsPathRooted($Relative)) { throw 'Use a project-relative installation path' }
 $dest=[IO.Path]::GetFullPath((Join-Path $root $Relative))
 if (-not $dest.StartsWith($root.TrimEnd('\','/')+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Destination escaped project' }
 $cursor=$dest
 while ($cursor -ne $root) {
  $entry=Get-Item -Force -LiteralPath $cursor -ErrorAction SilentlyContinue
  if ($entry -and ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Refusing linked destination: $cursor" }
  if ($entry -and $cursor -eq $dest -and (($PathType -eq 'File' -and $entry.PSIsContainer) -or ($PathType -eq 'Directory' -and -not $entry.PSIsContainer))) { throw "Destination must be a ${PathType}: $cursor" }
  if ($entry -and $cursor -ne $dest -and -not $entry.PSIsContainer) { throw "Destination parent must be a directory: $cursor" }
  $cursor=Split-Path -Parent $cursor
 }
 return $dest
}
foreach ($rel in @('Assets','Packages/manifest.json','ProjectSettings/ProjectVersion.txt')) {
 if (-not (Test-Path -LiteralPath (Join-Path $root $rel))) { throw "Not a Unity project: missing $rel" }
}
$manifestPath=Get-InstallPath 'tools/studio/install-manifest.json'
$previous=@{}
if (Test-Path -LiteralPath $manifestPath) { $previous=(Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json -AsHashtable) }
if ($previous -isnot [System.Collections.IDictionary]) { Write-Warning 'Unknown installation metadata; preserving existing files without baseline hashes.'; $previous=@{} }
if ($Mode -eq 'Initialize' -and $previous.Count) { throw 'Already initialized. Use -Mode Update.' }
if ($Mode -eq 'Update' -and -not $previous.Count) { Write-Warning 'Legacy installation: existing files will be preserved as conflicts; no baseline hashes are assumed.' }
$baseline=@{}
if ($previous.files -is [System.Collections.IDictionary]) {
 foreach ($key in $previous.files.Keys) { if ($previous.files[$key] -is [string] -and $previous.files[$key] -match '^[a-fA-F0-9]{64}$') { $baseline[$key]=$previous.files[$key] } }
}
$run=[Guid]::NewGuid().ToString('N')
$backup=Get-InstallPath "production/install-backups/$run" 'Directory'
$conflicts=Get-InstallPath "production/install-conflicts/$run" 'Directory'
$skillsRoot=Join-Path $package 'skills'
$sources=@(Get-ChildItem -LiteralPath $template -Recurse -File -Force)
if ($InstallSkills -or $previous.installSkills) { $sources+=@(Get-ChildItem -LiteralPath $skillsRoot -Recurse -File -Force) }
$plan=@()
foreach ($source in $sources) {
 $rel=if ($source.FullName.StartsWith($template,[StringComparison]::OrdinalIgnoreCase)) { [IO.Path]::GetRelativePath($template,$source.FullName) } else { '.agents/skills/'+[IO.Path]::GetRelativePath($skillsRoot,$source.FullName) }
 $rel=$rel.Replace('\','/')
 $dest=Get-InstallPath $rel
 $newHash=(Get-FileHash -LiteralPath $source.FullName -Algorithm SHA256).Hash
 $oldHash=if (Test-Path -LiteralPath $dest) { (Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash } else { $null }
 $owned=$rel -match '^(production|design)/' -or $rel -eq 'docs/architecture/technical-design.md'
 $action=if (-not $oldHash) { 'Add' } elseif ($oldHash -eq $newHash) { 'Unchanged' } elseif ($owned) { 'Preserve' } elseif ($Mode -eq 'Update' -and $baseline[$rel] -eq $oldHash) { 'Update' } else { 'Conflict' }
 # Preflight every auxiliary destination before the first project write.
 $null=Get-InstallPath ("production/install-conflicts/$run/"+$rel)
 $null=Get-InstallPath ("production/install-backups/$run/"+$rel)
 $plan+=@{relative=$rel;source=$source.FullName;destination=$dest;hash=$newHash;action=$action}
}
$plan | ForEach-Object { '{0,-10} {1}' -f $_.action,$_.relative }
if ($DryRun -or $WhatIfPreference) { Write-Output 'Dry run only. No files or directories written.'; return }
if (-not $PSCmdlet.ShouldProcess($root,"$Mode Codex Game Studio")) { return }
$files=@{}
foreach ($key in $baseline.Keys) { $files[$key]=$baseline[$key] }
# Preserve the previous manifest as well as every overwritten template file.
if (Test-Path -LiteralPath $manifestPath) {
 $savedManifest=Get-InstallPath "production/install-backups/$run/tools/studio/install-manifest.json"
 New-Item -ItemType Directory -Force -Path (Split-Path -Parent $savedManifest) | Out-Null
 Copy-Item -LiteralPath $manifestPath -Destination $savedManifest
}
foreach ($item in $plan) {
 if ($item.action -eq 'Conflict') {
  $incoming=Get-InstallPath ("production/install-conflicts/$run/"+$item.relative)
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $incoming) | Out-Null
  Copy-Item -LiteralPath $item.source -Destination $incoming
  continue
 }
 if ($item.action -eq 'Preserve') { continue }
 if ($item.action -eq 'Update') {
  $saved=Get-InstallPath ("production/install-backups/$run/"+$item.relative)
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $saved) | Out-Null
  Copy-Item -LiteralPath $item.destination -Destination $saved
 }
 if ($item.action -in @('Add','Update')) {
  $item.destination=Get-InstallPath $item.relative
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $item.destination) | Out-Null
  Copy-Item -LiteralPath $item.source -Destination $item.destination -Force
 }
 $files[$item.relative]=$item.hash
}
$templateVersion=(Get-Content -Raw -LiteralPath "$PSScriptRoot/../.codex-plugin/plugin.json" | ConvertFrom-Json).version
$manifest=@{version=$templateVersion;installedAt=[DateTime]::UtcNow.ToString('o');installSkills=[bool]($InstallSkills -or $previous.installSkills);files=$files}
$manifestPath=Get-InstallPath 'tools/studio/install-manifest.json'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $manifestPath) | Out-Null
$manifest | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $manifestPath -Encoding utf8
Write-Output "Installed. Conflicts preserved under production/install-conflicts/$run. Backups under production/install-backups/$run when needed."
Write-Output 'Review hooks before trusting. Run node tools/studio/studio.mjs doctor from the Unity root.'
Write-Output 'Start with $game-foundation setup-engine. For legacy v1/v2 state read docs/studio-operations.md and explicitly migrate. No gameplay scenes or packages were installed.'
