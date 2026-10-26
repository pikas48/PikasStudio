#requires -Version 7.2
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference='Stop'
$archive=[IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Path).Path)
try {
 $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 $files=@(foreach ($entry in $archive.Entries) {
  $relative=$entry.FullName.Replace('\','/')
  if ($relative -match '(^/|^[A-Za-z]:|(^|/)\.\.(/|$))' -or $relative.Contains(':')) { throw 'Unsafe ZIP entry path' }
  if (-not $seen.Add($relative)) { throw 'Duplicate ZIP entry path' }
  if (($entry.ExternalAttributes -shr 16 -band 0xF000) -eq 0xA000) { throw 'Linked ZIP entries are not supported' }
  if ($relative.EndsWith('/')) { continue }
  if (-not $relative -or $relative.Split('/') -contains '.' -or $relative.Contains('//')) { throw 'Invalid ZIP entry path' }
  $stream=$entry.Open()
  try { $sha=[Security.Cryptography.SHA256]::Create();try { $digest=[Convert]::ToHexString($sha.ComputeHash($stream)).ToLowerInvariant() } finally { $sha.Dispose() } } finally { $stream.Dispose() }
  @{path=$relative;sha256=$digest;size=$entry.Length}
 })
 if (-not $files.Count) { throw 'Empty ZIP package' }
 @{files=$files} | ConvertTo-Json -Depth 5 -Compress
} finally { $archive.Dispose() }
