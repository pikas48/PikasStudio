#requires -Version 5.1
# Standalone clean-Windows file inspection. No Unreal, Node, SDK, installation,
# game launch or save-file mutation is required. Existing output is preserved.
[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Manifest,
 [Parameter(Mandatory)][string]$Artifact,
 [Parameter(Mandatory)][string]$Install,
 [Parameter(Mandatory)][string]$Source,
 [Parameter(Mandatory)][string]$EntryPoint,
 [Parameter(Mandatory)][string]$EnvironmentId,
 [Parameter(Mandatory)][string]$UserData,
 [Parameter(Mandatory)][string]$Out
)
$ErrorActionPreference='Stop'
function Hash([string]$File){
 $algorithm=[Security.Cryptography.SHA256]::Create();$stream=[IO.File]::OpenRead($File)
 try{return ([BitConverter]::ToString($algorithm.ComputeHash($stream))).Replace('-','').ToLowerInvariant()}finally{$stream.Dispose();$algorithm.Dispose()}
}
function LocalHostId {
 $identity=[Environment]::MachineName
 if([Environment]::OSVersion.Platform -eq [PlatformID]::Win32NT){
  $registry=[Microsoft.Win32.RegistryKey]::OpenBaseKey([Microsoft.Win32.RegistryHive]::LocalMachine,[Microsoft.Win32.RegistryView]::Registry64)
  try {
   $key=$registry.OpenSubKey('SOFTWARE\Microsoft\Cryptography')
   if(-not $key){throw 'Cannot identify the local Windows installation.'}
   try{$identity=$key.GetValue('MachineGuid')}finally{$key.Dispose()}
  }finally{$registry.Dispose()}
 }
 if(-not $identity){throw 'Cannot identify the local host.'}
 $algorithm=[Security.Cryptography.SHA256]::Create()
 try{
  $bytes=[Text.Encoding]::UTF8.GetBytes($identity.Trim().ToLowerInvariant())
  return ([BitConverter]::ToString($algorithm.ComputeHash($bytes))).Replace('-','').ToLowerInvariant()
 }finally{$algorithm.Dispose()}
}
function PhysicalFolder([string]$Value){
 $full=[IO.Path]::GetFullPath($Value);$cursor=[IO.Path]::GetPathRoot($full)
 foreach($part in $full.Substring($cursor.Length).Split([IO.Path]::DirectorySeparatorChar,[StringSplitOptions]::RemoveEmptyEntries)){
  $cursor=Join-Path $cursor $part;$entry=Get-Item -LiteralPath $cursor -Force
  if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Use a physical folder; linked ancestors are not accepted by this standalone collector.'}
 }
 if(-not (Test-Path -LiteralPath $full -PathType Container)){throw 'Select an existing physical directory.'}
 return (Get-Item -LiteralPath $full).FullName.TrimEnd('\','/')
}
function Files([string]$Root){
 $result=[Collections.Generic.List[object]]::new()
 function Walk([string]$Directory){
  foreach($entry in (Get-ChildItem -LiteralPath $Directory -Force)){
   if($entry.Name.Length -gt 255 -or $entry.Name -match '[. ]$|[<>:"/\\|?*\x00-\x1f]' -or $entry.Name -match '^(CON|PRN|AUX|NUL|COM[1-9\u00b9\u00b2\u00b3]|LPT[1-9\u00b9\u00b2\u00b3])(\.|$)'){throw 'Unsupported Windows payload name.'}
   if(($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) -or (-not $entry.PSIsContainer -and $entry.LinkType -eq 'HardLink')){throw 'Linked payloads are not accepted (including hardlinks).'}
   if($entry.PSIsContainer){Walk $entry.FullName}else{$result.Add(@{path=$entry.FullName.Substring($Root.Length+1).Replace('\','/');sha256=(Hash $entry.FullName);size=[long]$entry.Length})}
  }
 }
 Walk $Root
 return @($result.ToArray())
}
function Same($Actual,$Expected){
 if(@($Actual).Count -ne @($Expected).Count){throw 'Payload file count differs from the selected delivery.'}
 $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 foreach($file in $Actual){
  if(-not $seen.Add($file.path)){throw 'Windows case-colliding paths.'}
  $match=@($Expected | Where-Object {$_.path -ieq $file.path -and $_.sha256 -ceq $file.sha256 -and $_.size -eq $file.size})
  if($match.Count -ne 1){throw 'Payload path/hash/size differs from the selected delivery.'}
 }
}
$manifestData=Get-Content -Raw -Encoding UTF8 -LiteralPath $Manifest | ConvertFrom-Json
if($manifestData.schema_version -ne 1 -or $manifestData.type -ne 'unreal-delivery'){throw 'Use the actual portable delivery manifest.'}
$installedRoot=PhysicalFolder $Install;$sourceRoot=PhysicalFolder $Source
if(-not $manifestData.candidate_physical_root -or -not $manifestData.delivery_physical_root){throw 'Repackage to retain source/delivery provenance.'}
$hostId=LocalHostId
$localOrigin=-not $manifestData.host_id -or $manifestData.host_id -ceq $hostId
if($localOrigin){
 foreach($origin in @($manifestData.candidate_physical_root,$manifestData.delivery_physical_root)){
  $origin=[IO.Path]::GetFullPath($origin).TrimEnd('\','/')
  if($installedRoot.Equals($origin,[StringComparison]::OrdinalIgnoreCase) -or $installedRoot.StartsWith($origin+'\',[StringComparison]::OrdinalIgnoreCase) -or $origin.StartsWith($installedRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Installation overlaps the captured candidate/delivery source.'}
 }
}
if($installedRoot.Equals($sourceRoot,[StringComparison]::OrdinalIgnoreCase) -or $installedRoot.StartsWith($sourceRoot+'\',[StringComparison]::OrdinalIgnoreCase) -or $sourceRoot.StartsWith($installedRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Installation must be physically separate from its source.'}
if($manifestData.format -eq 'zip'){
 if((Hash $Artifact) -ne $manifestData.artifact_sha256){throw 'Actual archive differs from the selected delivery.'}
}elseif($manifestData.format -eq 'directory'){Same (Files (PhysicalFolder $Artifact)) $manifestData.files}else{throw 'Unsupported delivery format.'}
$sourceFiles=Files $sourceRoot;Same $sourceFiles $manifestData.files
$artifactRoot=$null
if($manifestData.format -eq 'directory'){
 $artifactRoot=PhysicalFolder $Artifact
 if($installedRoot.Equals($artifactRoot,[StringComparison]::OrdinalIgnoreCase) -or $installedRoot.StartsWith($artifactRoot+'\',[StringComparison]::OrdinalIgnoreCase) -or $artifactRoot.StartsWith($installedRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Installation must be physically separate from the delivery artifact.'}
}
$files=Files $installedRoot;Same $files $manifestData.files
if($manifestData.entry_point -and $EntryPoint -cne $manifestData.entry_point){throw 'Installation must launch the approved signed entry point.'}
if(-not @($files | Where-Object {$_.path -ceq $EntryPoint -and $_.path -match '\.exe$'}).Count){throw 'Select the actual installed bootstrap executable.'}
$report=[ordered]@{schema_version=1;type='unreal-installation';delivery_id=$manifestData.id;build_id=$manifestData.build_id;artifact_sha256=$manifestData.artifact_sha256;environment_id=$EnvironmentId;user_data_identity=$UserData;entry_point=$EntryPoint;host_id=$hostId;requested_install_root=$installedRoot;candidate_physical_root=$sourceRoot;physical_root=$installedRoot;source_files=@($sourceFiles);files=@($files);recorded_at=[DateTime]::UtcNow.ToString('o');note='File inspection only; prerequisite delivery and actual player behaviour need separate observed evidence.'}
if($artifactRoot){$report.artifact_physical_root=$artifactRoot}
$pathPart=$Out -replace '^[A-Za-z]:[\\/]',''
if($pathPart -match '[:\x00-\x1f]'){throw 'Use a regular report filename; alternate data streams are forbidden.'}
$output=[IO.Path]::GetFullPath($Out);$null=PhysicalFolder (Split-Path -Parent $output)
$protectedRoots=@($installedRoot,$sourceRoot)
if($manifestData.format -eq 'directory'){$protectedRoots+=PhysicalFolder $Artifact}
if($localOrigin){
 foreach($origin in @($manifestData.candidate_physical_root,$manifestData.delivery_physical_root)){
  if(Test-Path -LiteralPath $origin -PathType Container){$protectedRoots+=PhysicalFolder $origin}
 }
}
foreach($origin in $protectedRoots){if($output.Equals($origin,[StringComparison]::OrdinalIgnoreCase) -or $output.StartsWith($origin.TrimEnd('\','/')+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Keep report output outside the inspected candidate, delivery and installed payloads.'}}
$stream=[IO.FileStream]::new($output,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
try{$writer=[IO.StreamWriter]::new($stream,[Text.UTF8Encoding]::new($false));try{$writer.Write(($report | ConvertTo-Json -Depth 8))}finally{$writer.Dispose()}}finally{$stream.Dispose()}
Write-Output 'Retained installation inventory. No game was launched or readiness approved.'
