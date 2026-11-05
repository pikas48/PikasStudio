#requires -Version 7.2
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference='Stop'
$archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Path).Path)
try {
 $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 $filePaths=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 $directoryPaths=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 $files=@(foreach ($entry in $archive.Entries) {
  $relative=$entry.FullName.Replace('\','/')
  if ($relative -match '(^/|^[A-Za-z]:|(^|/)\.\.(/|$))' -or $relative.Contains(':')) { throw 'Unsafe ZIP entry path' }
  $directory=$relative.EndsWith('/');$canonical=$relative.TrimEnd('/')
  if (-not $canonical -or @($canonical.Split('/') | Where-Object {$_ -in @('','.', '..')}).Count -or ($directory -and $relative -ne $canonical+'/')) { throw 'Invalid ZIP entry path' }
  if (-not $seen.Add($canonical)) { throw 'Duplicate ZIP entry path' }
  # Directory entries and implicit parents cannot occupy a regular file path.
  $parts=$canonical.Split('/')
  if(@($parts | Where-Object {$_.EndsWith('.')}).Count){throw 'Noncanonical Windows ZIP path: trailing-dot segments are forbidden.'}
  if(@($parts | Where-Object {$_.Length -gt 255 -or $_ -match '[. ]$|[<>:"\\|?*\x00-\x1f]' -or $_ -match '^(CON|PRN|AUX|NUL|COM[1-9\u00b9\u00b2\u00b3]|LPT[1-9\u00b9\u00b2\u00b3])(\.|$)'}).Count){throw 'Noncanonical Windows ZIP path: unsupported name segment.'}
  for($index=1;$index -lt $parts.Length;$index++) {
   $parent=$parts[0..($index-1)] -join '/'
   if($filePaths.Contains($parent)){throw 'ZIP file/directory hierarchy conflicts.'}
   $null=$directoryPaths.Add($parent)
  }
  if($directory){if($filePaths.Contains($canonical)){throw 'ZIP file/directory hierarchy conflicts.'};$null=$directoryPaths.Add($canonical)}
  else{if($directoryPaths.Contains($canonical)){throw 'ZIP file/directory hierarchy conflicts.'};$null=$filePaths.Add($canonical)}
  if (($entry.ExternalAttributes -shr 16 -band 0xF000) -eq 0xA000) { throw 'Linked ZIP entries are not supported' }
  if ($directory) { if($entry.Length -ne 0){throw 'ZIP directory entries must not contain file data.'};continue }
  if (-not $relative -or $relative.Split('/') -contains '.' -or $relative.Contains('//')) { throw 'Invalid ZIP entry path' }
  $stream=$entry.Open()
  try { $sha=[Security.Cryptography.SHA256]::Create();try { $digest=[Convert]::ToHexString($sha.ComputeHash($stream)).ToLowerInvariant() } finally { $sha.Dispose() } } finally { $stream.Dispose() }
  @{path=$relative;sha256=$digest;size=$entry.Length}
 })
 if (-not $files.Count) { throw 'Empty ZIP package' }
 @{files=$files} | ConvertTo-Json -Depth 5 -Compress
} finally { $archive.Dispose() }
