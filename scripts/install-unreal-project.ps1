#requires -Version 7.2
[CmdletBinding(SupportsShouldProcess)]
param(
 [Parameter(Mandatory)][string]$ProjectPath,
 [switch]$InstallSkills,
 [switch]$DryRun
)
$ErrorActionPreference='Stop'
$package=Split-Path -Parent $PSScriptRoot
$template=Join-Path $package 'assets/unreal-project-template'
$skillsRoot=Join-Path $package 'skills'
$root=[IO.Path]::TrimEndingDirectorySeparator((Resolve-Path -LiteralPath $ProjectPath).Path)
if (-not (Get-ChildItem -LiteralPath $root -Filter '*.uproject' -File | Select-Object -First 1)) { throw 'Not an Unreal project: no .uproject descriptor found at the project root.' }
function Get-SafePath([string]$Relative) {
 if ([IO.Path]::IsPathRooted($Relative)) { throw 'Use a project-relative destination.' }
 $dest=[IO.Path]::GetFullPath((Join-Path $root $Relative))
 if (-not $dest.StartsWith($root.TrimEnd('\','/')+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Destination escaped project.' }
 $cursor=$dest
 while ($cursor -ne $root) {
  $entry=Get-Item -Force -LiteralPath $cursor -ErrorAction SilentlyContinue
  if ($entry -and ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Refusing linked destination: $cursor" }
  if ($entry -and $cursor -eq $dest -and $entry.PSIsContainer) { throw "Destination must be a file, but a directory exists: $cursor" }
  if ($entry -and $cursor -ne $dest -and -not $entry.PSIsContainer) { throw "Destination parent must be a directory: $cursor" }
  $cursor=Split-Path -Parent $cursor
 }
 return $dest
}
$manifestRel='production/pikasstudio-install-manifest.json'
$manifestPath=Get-SafePath $manifestRel
$previous=@{}
if (Test-Path -LiteralPath $manifestPath) {
 try { $previous=Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json -AsHashtable -ErrorAction Stop }
 catch { Write-Warning 'Installation manifest is unreadable; existing project files will be preserved as conflicts.'; $previous=@{} }
}
if ($previous -isnot [System.Collections.IDictionary]) { $previous=@{} }
$baseline=@{}
if ($previous.files -is [System.Collections.IDictionary]) {
 foreach($k in $previous.files.Keys) { if ($previous.files[$k] -is [string] -and $previous.files[$k] -match '^[a-fA-F0-9]{64}$') { $baseline[$k]=$previous.files[$k] } }
}
$run=[Guid]::NewGuid().ToString('N')
$manifestBackup=Get-SafePath "production/pikasstudio-install-backups/$run/pikasstudio-install-manifest.json"
$sources=@(Get-ChildItem -LiteralPath $template -Recurse -File -Force)
if ($InstallSkills -or $previous.installSkills) { $sources+=@(Get-ChildItem -LiteralPath $skillsRoot -Recurse -File -Force) }
$plan=@()
foreach($source in $sources) {
 $rel=if ($source.FullName.StartsWith($template,[StringComparison]::OrdinalIgnoreCase)) { [IO.Path]::GetRelativePath($template,$source.FullName) } else { '.agents/skills/'+[IO.Path]::GetRelativePath($skillsRoot,$source.FullName) }
 $rel=$rel.Replace('\','/')
 $dest=Get-SafePath $rel
 $newHash=(Get-FileHash -LiteralPath $source.FullName -Algorithm SHA256).Hash
 $oldHash=if(Test-Path -LiteralPath $dest -PathType Leaf) {(Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash} else {$null}
 $action=if(-not $oldHash){'Add'} elseif($oldHash -eq $newHash){'Unchanged'} elseif($baseline[$rel] -eq $oldHash){'Update'} else {'Preserve'}
 $null=Get-SafePath ("production/pikasstudio-install-conflicts/$run/"+$rel)
 $null=Get-SafePath ("production/pikasstudio-install-backups/$run/"+$rel)
 $plan+=@{relative=$rel;source=$source.FullName;destination=$dest;hash=$newHash;action=$action}
}
$plan | ForEach-Object { '{0,-10} {1}' -f $_.action,$_.relative }
if($DryRun -or $WhatIfPreference){Write-Output 'Dry run only. No files or directories written.';return}
if(-not $PSCmdlet.ShouldProcess($root,'Install Unreal Engine PikasStudio guidance')){return}
if(Test-Path -LiteralPath $manifestPath) {
 $manifestBackup=Get-SafePath "production/pikasstudio-install-backups/$run/pikasstudio-install-manifest.json"
 New-Item -ItemType Directory -Force -Path (Split-Path -Parent $manifestBackup) | Out-Null
 Copy-Item -LiteralPath $manifestPath -Destination $manifestBackup
}
$files=@{}; foreach($k in $baseline.Keys){$files[$k]=$baseline[$k]}
foreach($item in $plan) {
 if($item.action -eq 'Preserve') {
  $incoming=Get-SafePath ("production/pikasstudio-install-conflicts/$run/"+$item.relative)
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $incoming) | Out-Null
  Copy-Item -LiteralPath $item.source -Destination $incoming
  continue
 }
 if($item.action -eq 'Update') {
  $saved=Get-SafePath ("production/pikasstudio-install-backups/$run/"+$item.relative)
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $saved) | Out-Null
  Copy-Item -LiteralPath $item.destination -Destination $saved
 }
 if($item.action -in @('Add','Update')) {
  $item.destination=Get-SafePath $item.relative
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $item.destination) | Out-Null
  Copy-Item -LiteralPath $item.source -Destination $item.destination -Force
  $files[$item.relative]=$item.hash
 } elseif($item.action -eq 'Unchanged') { $files[$item.relative]=$item.hash }
}
$version=(Get-Content -Raw -LiteralPath (Join-Path $package '.codex-plugin/plugin.json') | ConvertFrom-Json).version
$manifestPath=Get-SafePath $manifestRel
@{version=$version;installedAt=[DateTime]::UtcNow.ToString('o');installSkills=[bool]($InstallSkills -or $previous.installSkills);files=$files} | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $manifestPath -Encoding utf8
Write-Output "Installed Unreal guidance. User edits were preserved; incoming copies are under production/pikasstudio-install-conflicts/$run. Backups are under production/pikasstudio-install-backups/$run."
Write-Output 'This starter provides guidance and records, not Unreal engine tooling or plugin installation.'
