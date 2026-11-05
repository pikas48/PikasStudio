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
# Keep the containment root consistent with GetFullPath's expanded 8.3 names.
$root=[IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath((Resolve-Path -LiteralPath $ProjectPath).Path))
if (-not (Test-Path -LiteralPath $root -PathType Container)) { throw 'Select the Unreal project directory, not the .uproject file.' }
$descriptors=@(Get-ChildItem -LiteralPath $root -Filter '*.uproject' -File -Force)
if ($descriptors.Count -ne 1) { throw 'Not an Unreal project root with exactly one .uproject; select the intended project directory.' }
if ($descriptors[0].Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked .uproject descriptors are not supported.' }
$descriptor=Get-Content -Raw -LiteralPath $descriptors[0].FullName | ConvertFrom-Json -AsHashtable
if ($descriptor -isnot [System.Collections.IDictionary] -or ($descriptor.FileVersion -isnot [long] -and $descriptor.FileVersion -isnot [int]) -or $descriptor.FileVersion -lt 1) { throw 'Invalid Unreal project descriptor.' }
if ((Test-Path -LiteralPath (Join-Path $root 'Assets') -PathType Container) -and (Test-Path -LiteralPath (Join-Path $root 'Packages/manifest.json') -PathType Leaf) -and (Test-Path -LiteralPath (Join-Path $root 'ProjectSettings/ProjectVersion.txt') -PathType Leaf)) { throw 'Ambiguous Unity/Unreal project identity; resolve the selected engine before installation.' }
function Get-PhysicalDirectory([string]$Directory) {
 $full=[IO.Path]::GetFullPath($Directory);$resolved=[IO.Path]::GetPathRoot($full)
 foreach ($part in $full.Substring($resolved.Length).Split([IO.Path]::DirectorySeparatorChar,[StringSplitOptions]::RemoveEmptyEntries)) {
  $resolved=Join-Path $resolved $part;$entry=Get-Item -LiteralPath $resolved -Force
  if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
   $target=$entry.ResolveLinkTarget($true);if (-not $target) { throw 'Cannot safely resolve the selected directory.' };$resolved=$target.FullName
  }
 }
 return [IO.Path]::TrimEndingDirectorySeparator($resolved)
}
$physicalPackage=Get-PhysicalDirectory $package
$physicalProject=Get-PhysicalDirectory $root
foreach ($relation in @(@($physicalProject,$physicalPackage),@($physicalPackage,$physicalProject))) {
 $relative=[IO.Path]::GetRelativePath($relation[0],$relation[1])
 if ($relative -eq '.' -or -not [IO.Path]::IsPathRooted($relative) -and $relative -ne '..' -and -not $relative.StartsWith('..'+[IO.Path]::DirectorySeparatorChar)) { throw 'Keep the PikasStudio template repository separate from the game project; source and destination must not overlap.' }
}
# Keep destination planning and native copies on the resolved selected project.
$root=$physicalProject
$package=$physicalPackage
$template=Join-Path $package 'assets/unreal-project-template'
$skillsRoot=Join-Path $package 'skills'
foreach ($sourceRoot in @($template,$skillsRoot)) {
 $cursor=$package
 foreach ($part in ([IO.Path]::GetRelativePath($package,$sourceRoot)).Split([IO.Path]::DirectorySeparatorChar)) {
  $cursor=Join-Path $cursor $part
  $sourceEntry=Get-Item -LiteralPath $cursor -Force
  if ($sourceEntry.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked template sources are not supported; inspect the package before installation.' }
 }
 if (-not $sourceEntry.PSIsContainer) { throw 'Template sources must be directories.' }
 if (@(Get-ChildItem -LiteralPath $sourceRoot -Recurse -Force -Attributes ReparsePoint).Count) { throw 'Linked template sources are not supported; inspect the package before installation.' }
}
function Get-SafePath([string]$Relative) {
 if ([IO.Path]::IsPathRooted($Relative)) { throw 'Use a project-relative destination.' }
 $dest=[IO.Path]::GetFullPath((Join-Path $root $Relative))
 if (-not $dest.StartsWith($root.TrimEnd('\','/')+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Destination escaped project.' }
 $cursor=$dest
 while ($cursor -ne $root) {
  $entry=Get-Item -Force -LiteralPath $cursor -ErrorAction SilentlyContinue
  if ($entry -and -not $entry.PSIsContainer -and $entry.LinkType -eq 'HardLink') { throw "Refusing hardlinked destination: $cursor" }
  if ($entry -and ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Refusing linked destination: $cursor" }
  if ($entry -and $cursor -eq $dest -and $entry.PSIsContainer) { throw "Destination must be a file, but a directory exists: $cursor" }
  if ($entry -and $cursor -ne $dest -and -not $entry.PSIsContainer) { throw "Destination parent must be a directory: $cursor" }
  $cursor=Split-Path -Parent $cursor
 }
 return $dest
}
# Validate the release before any project write, including dry runs.
$metadataPath=Join-Path $package '.codex-plugin/plugin.json'
$metadataEntry=Get-Item -LiteralPath $metadataPath -Force
if ($metadataEntry.PSIsContainer -or ($metadataEntry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Invalid linked/nonregular release metadata.' }
$metadata=Get-Content -Raw -LiteralPath $metadataPath | ConvertFrom-Json -AsHashtable
if ($metadata -isnot [System.Collections.IDictionary] -or $metadata.version -isnot [string] -or $metadata.version -notmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') { throw 'Invalid release version metadata.' }
$version=$metadata.version
$inventoryFile=Join-Path $package '.codex-plugin/template-files.json'
$inventoryEntry=Get-Item -LiteralPath $inventoryFile -Force
if ($inventoryEntry.PSIsContainer -or ($inventoryEntry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Invalid release file inventory.' }
$inventory=Get-Content -Raw -LiteralPath $inventoryFile | ConvertFrom-Json -AsHashtable
if ($inventory.schema_version -ne 1 -or $inventory.version -cne $metadata.version) { throw 'Release file inventory version differs from package metadata.' }
$releaseSources=@{}
foreach ($section in @('unreal','skills')) {
 $sourceDirectory=if($section -eq 'skills'){$skillsRoot}else{$template}
 if ($inventory[$section] -isnot [array] -or -not $inventory[$section].Count) { throw 'Incomplete release file inventory.' }
 $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 foreach ($required in $inventory[$section]) {
  if ($required -isnot [string] -or -not $required -or [IO.Path]::IsPathRooted($required) -or $required.Contains(':') -or $required.Contains('\') -or @($required.Split('/') | Where-Object {$_ -in @('','.', '..')}).Count -or -not $seen.Add($required)) { throw 'Invalid or duplicate release inventory path.' }
  if (-not (Test-Path -LiteralPath (Join-Path $sourceDirectory $required) -PathType Leaf)) { throw "Incomplete template bundle: missing $section/$required" }
 }
 $actualSourceFiles=@(Get-ChildItem -LiteralPath $sourceDirectory -Recurse -File -Force)
 foreach($sourceFile in $actualSourceFiles){
  $sourceRelative=[IO.Path]::GetRelativePath($sourceDirectory,$sourceFile.FullName).Replace('\','/')
  if(-not $seen.Contains($sourceRelative)){throw "Stale release file inventory: unlisted source $section/$sourceRelative. Refresh the inventory before installation."}
 }
 if($actualSourceFiles.Count -ne $seen.Count){throw "Stale release file inventory: source file count differs for $section. Refresh the inventory before installation."}
 $releaseSources[$section]=$actualSourceFiles
}
$manifestRel='production/pikasstudio-install-manifest.json'
$manifestPath=Get-SafePath $manifestRel
$manifestHash=if(Test-Path -LiteralPath $manifestPath -PathType Leaf){(Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash}else{$null}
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
$sources=@($releaseSources.unreal)
if ($InstallSkills -or $previous.installSkills) { $sources+=@($releaseSources.skills) }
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
 $plan+=@{relative=$rel;source=$source.FullName;destination=$dest;hash=$newHash;previousHash=$oldHash;action=$action}
}
function Assert-InstallDestination([string]$Relative,$ExpectedHash) {
 $destination=Get-SafePath $Relative
 $actual=if(Test-Path -LiteralPath $destination -PathType Leaf){(Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash}else{$null}
 if($actual -ne $ExpectedHash){throw "Installation destination changed after preview; rerun to preserve the current file: $Relative"}
}
function Assert-InstallItem($Item) {
 Assert-InstallDestination $Item.relative $Item.previousHash
 if((Get-FileHash -LiteralPath $Item.source -Algorithm SHA256).Hash -ne $Item.hash){throw "Template source changed after preview; rerun installation: $($Item.relative)"}
}
$plan | ForEach-Object { '{0,-10} {1}' -f $_.action,$_.relative }
if($DryRun -or $WhatIfPreference){Write-Output 'Dry run only. No files or directories written.';return}
if(-not $PSCmdlet.ShouldProcess($root,'Install Unreal Engine PikasStudio guidance')){return}
Assert-InstallDestination $manifestRel $manifestHash
foreach($item in $plan){Assert-InstallItem $item}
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
  Assert-InstallItem $item
  $saved=Get-SafePath ("production/pikasstudio-install-backups/$run/"+$item.relative)
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $saved) | Out-Null
  Copy-Item -LiteralPath $item.destination -Destination $saved
 }
 if($item.action -in @('Add','Update')) {
  Assert-InstallItem $item
  $item.destination=Get-SafePath $item.relative
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $item.destination) | Out-Null
  if($item.action -eq 'Add'){[IO.File]::Copy($item.source,$item.destination,$false)}else{Copy-Item -LiteralPath $item.source -Destination $item.destination -Force}
  $files[$item.relative]=$item.hash
 } elseif($item.action -eq 'Unchanged') { $files[$item.relative]=$item.hash }
}
$manifestPath=Get-SafePath $manifestRel
Assert-InstallDestination $manifestRel $manifestHash
# Publish only a complete manifest; failed staging keeps the prior baseline.
$temporaryRel=$manifestRel+'.'+$run+'.tmp'
$temporaryPath=Get-SafePath $temporaryRel
try {
 @{version=$version;installedAt=[DateTime]::UtcNow.ToString('o');installSkills=[bool]($InstallSkills -or $previous.installSkills);files=$files} | ConvertTo-Json -Depth 8 | Out-File -LiteralPath $temporaryPath -Encoding utf8 -NoClobber
 Assert-InstallDestination $manifestRel $manifestHash
 $manifestPath=Get-SafePath $manifestRel
 [IO.File]::Move((Get-SafePath $temporaryRel),$manifestPath,($null -ne $manifestHash))
} finally {
 $temporaryPath=Get-SafePath $temporaryRel
 if(Test-Path -LiteralPath $temporaryPath){Remove-Item -LiteralPath $temporaryPath}
}
Write-Output "Installed Unreal guidance. User edits were preserved; incoming copies are under production/pikasstudio-install-conflicts/$run. Backups are under production/pikasstudio-install-backups/$run."
Write-Output 'This starter provides records, optional roles and fact helpers. It does not install Unreal/plugins or supply automatic Unreal build/gate certification.'
