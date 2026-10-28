#requires -Version 7.2
[CmdletBinding()]
param(
 [Parameter(Mandatory)][ValidateSet('create','inspect')][string]$Action,
 [Parameter(Mandatory)][string]$Archive,
 [string]$Source,
 [long]$MaximumBytes = 0
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
if($Action -eq 'create'){
 if(Test-Path -LiteralPath $Archive){throw 'Archive output already exists.'}
 [IO.Compression.ZipFile]::CreateFromDirectory($Source,$Archive,[IO.Compression.CompressionLevel]::Optimal,$false)
 Write-Output '{"ok":true}'
 return
}
if($MaximumBytes -lt 1){throw 'A positive candidate-derived expanded-size limit is required.'}
$zip=[IO.Compression.ZipFile]::OpenRead($Archive)
try{
 $results=[Collections.Generic.List[object]]::new()
 $names=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 $total=[long]0
 foreach($entry in $zip.Entries){
  $name=$entry.FullName
  $canonical=$name.TrimEnd('/')
  if($canonical.Contains('\') -or $canonical.Contains(':') -or $canonical.StartsWith('/') -or @($canonical.Split('/') | Where-Object {$_ -in @('','.', '..')}).Count -or -not $names.Add($canonical)){throw 'Unsafe or duplicate ZIP entry.'}
  $unixType=($entry.ExternalAttributes -shr 16) -band 0xF000
  if($unixType -notin @(0,0x8000,0x4000) -or ($entry.ExternalAttributes -band 0x400)){throw 'Linked or special ZIP entries are forbidden.'}
  if($name.EndsWith('/')){continue}
  if($entry.Length -gt $MaximumBytes -or $total+$entry.Length -gt $MaximumBytes){throw 'Archive exceeds candidate payload bounds.'}
  $stream=$entry.Open();$hash=[Security.Cryptography.IncrementalHash]::CreateHash([Security.Cryptography.HashAlgorithmName]::SHA256)
  try{
   $buffer=[byte[]]::new(65536);$length=[long]0
   while(($count=$stream.Read($buffer,0,$buffer.Length)) -gt 0){
    $length+=$count
    if($length -gt $entry.Length -or $total+$length -gt $MaximumBytes){throw 'Expanded archive exceeds declared candidate bounds.'}
    $hash.AppendData($buffer,0,$count)
   }
   if($length -ne $entry.Length){throw 'Archive stream was incomplete.'}
   $sha=[Convert]::ToHexString($hash.GetHashAndReset()).ToLowerInvariant()
  }finally{$hash.Dispose();$stream.Dispose()}
  $total+=$length
  $results.Add(@{path=$name;sha256=$sha;size=$length})
 }
 @{files=@($results.ToArray());total_bytes=$total} | ConvertTo-Json -Depth 6 -Compress
}finally{$zip.Dispose()}
