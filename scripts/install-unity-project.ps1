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
$package=[IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$template=Join-Path $package 'assets/unity-project-template'
# Resolve-Path can retain Windows 8.3 names while GetFullPath expands them.
# Compare the same representation without following destination junctions.
$root=[IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath((Resolve-Path -LiteralPath $ProjectPath).Path))
function Get-InstallPath([string]$Relative,[ValidateSet('File','Directory')][string]$PathType='File') {
 if ([IO.Path]::IsPathRooted($Relative)) { throw 'Use a project-relative installation path' }
 $dest=[IO.Path]::GetFullPath((Join-Path $root $Relative))
 if (-not $dest.StartsWith($root.TrimEnd('\','/')+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Destination escaped project' }
 $cursor=$dest
 while ($cursor -ne $root) {
  $entry=Get-Item -Force -LiteralPath $cursor -ErrorAction SilentlyContinue
  if ($entry -and -not $entry.PSIsContainer -and $entry.LinkType -eq 'HardLink') { throw "Refusing hardlinked destination: $cursor" }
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
if (@(Get-ChildItem -LiteralPath $root -Filter '*.uproject' -File -Force).Count) { throw 'Ambiguous Unity/Unreal project identity; resolve the selected engine before installation.' }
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
# Use the selected directory itself for every later path/native copy, rather
# than traversing a mutable project junction again during installation.
$root=$physicalProject
$package=$physicalPackage
$template=Join-Path $package 'assets/unity-project-template'
$skillsRoot=Join-Path $package 'skills'
foreach ($sourceRoot in @($template,$skillsRoot)) {
 $cursor=$package
 foreach ($part in ([IO.Path]::GetRelativePath($package,$sourceRoot)).Split([IO.Path]::DirectorySeparatorChar)) {
  $cursor=Join-Path $cursor $part;$sourceEntry=Get-Item -LiteralPath $cursor -Force
  if ($sourceEntry.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked template sources are not supported; inspect the package before installation.' }
 }
 if (-not $sourceEntry.PSIsContainer) { throw 'Template sources must be directories.' }
 if (@(Get-ChildItem -LiteralPath $sourceRoot -Recurse -Force -Attributes ReparsePoint).Count) { throw 'Linked template sources are not supported; inspect the package before installation.' }
}
# Validate the release before any project write, including dry runs.
$metadataPath=Join-Path $package '.codex-plugin/plugin.json'
$metadataEntry=Get-Item -LiteralPath $metadataPath -Force
if ($metadataEntry.PSIsContainer -or ($metadataEntry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Invalid linked/nonregular release metadata.' }
$metadata=Get-Content -Raw -LiteralPath $metadataPath | ConvertFrom-Json -AsHashtable
if ($metadata -isnot [System.Collections.IDictionary] -or $metadata.version -isnot [string] -or $metadata.version -notmatch '^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$') { throw 'Invalid release version metadata.' }
$templateVersion=$metadata.version
$inventoryFile=Join-Path $package '.codex-plugin/template-files.json'
$inventoryEntry=Get-Item -LiteralPath $inventoryFile -Force
if ($inventoryEntry.PSIsContainer -or ($inventoryEntry.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Invalid release file inventory.' }
$inventory=Get-Content -Raw -LiteralPath $inventoryFile | ConvertFrom-Json -AsHashtable
if ($inventory.schema_version -ne 1 -or $inventory.version -cne $metadata.version) { throw 'Release file inventory version differs from package metadata.' }
$releaseSources=@{}
foreach ($section in @('unity','skills')) {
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
$manifestPath=Get-InstallPath 'tools/studio/install-manifest.json'
$manifestHash=if(Test-Path -LiteralPath $manifestPath -PathType Leaf){(Get-FileHash -LiteralPath $manifestPath -Algorithm SHA256).Hash}else{$null}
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
$sources=@($releaseSources.unity)
if ($InstallSkills -or $previous.installSkills) { $sources+=@($releaseSources.skills) }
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
 $plan+=@{relative=$rel;source=$source.FullName;destination=$dest;hash=$newHash;previousHash=$oldHash;action=$action}
}
function Assert-InstallDestination([string]$Relative,$ExpectedHash) {
 $destination=Get-InstallPath $Relative
 $actual=if(Test-Path -LiteralPath $destination -PathType Leaf){(Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash}else{$null}
 if($actual -ne $ExpectedHash){throw "Installation destination changed after preview; rerun to preserve the current file: $Relative"}
}
function Assert-InstallItem($Item) {
 Assert-InstallDestination $Item.relative $Item.previousHash
 if((Get-FileHash -LiteralPath $Item.source -Algorithm SHA256).Hash -ne $Item.hash){throw "Template source changed after preview; rerun installation: $($Item.relative)"}
}
$plan | ForEach-Object { '{0,-10} {1}' -f $_.action,$_.relative }
if ($DryRun -or $WhatIfPreference) { Write-Output 'Dry run only. No files or directories written.'; return }
if (-not $PSCmdlet.ShouldProcess($root,"$Mode Codex Game Studio")) { return }
# Revalidate the whole preview before the first write, then each replacement.
Assert-InstallDestination 'tools/studio/install-manifest.json' $manifestHash
foreach($item in $plan){Assert-InstallItem $item}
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
  Assert-InstallItem $item
  $saved=Get-InstallPath ("production/install-backups/$run/"+$item.relative)
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $saved) | Out-Null
  Copy-Item -LiteralPath $item.destination -Destination $saved
 }
 if ($item.action -in @('Add','Update')) {
  Assert-InstallItem $item
  $item.destination=Get-InstallPath $item.relative
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $item.destination) | Out-Null
  if($item.action -eq 'Add'){[IO.File]::Copy($item.source,$item.destination,$false)}else{Copy-Item -LiteralPath $item.source -Destination $item.destination -Force}
 }
 $files[$item.relative]=$item.hash
}
$manifest=@{version=$templateVersion;installedAt=[DateTime]::UtcNow.ToString('o');installSkills=[bool]($InstallSkills -or $previous.installSkills);files=$files}
$manifestPath=Get-InstallPath 'tools/studio/install-manifest.json'
Assert-InstallDestination 'tools/studio/install-manifest.json' $manifestHash
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $manifestPath) | Out-Null
# Publish only a complete manifest. A caught write failure must leave the
# previous baseline (or absence on initialization) intact for a normal retry.
$temporaryRel='tools/studio/install-manifest.json.'+$run+'.tmp'
$temporaryPath=Get-InstallPath $temporaryRel
try {
 $manifest | ConvertTo-Json -Depth 10 | Out-File -LiteralPath $temporaryPath -Encoding utf8 -NoClobber
 Assert-InstallDestination 'tools/studio/install-manifest.json' $manifestHash
 $manifestPath=Get-InstallPath 'tools/studio/install-manifest.json'
 [IO.File]::Move((Get-InstallPath $temporaryRel),$manifestPath,($null -ne $manifestHash))
} finally {
 $temporaryPath=Get-InstallPath $temporaryRel
 if(Test-Path -LiteralPath $temporaryPath){Remove-Item -LiteralPath $temporaryPath}
}
Write-Output "Installed. Conflicts preserved under production/install-conflicts/$run. Backups under production/install-backups/$run when needed."
Write-Output 'Review hooks before trusting. Run node tools/studio/studio.mjs doctor from the Unity root.'
Write-Output 'Start with $game-foundation setup-engine. For legacy v1/v2 state read docs/studio-operations.md and explicitly migrate. No gameplay scenes or packages were installed.'
