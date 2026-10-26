#requires -Version 7.2
# Deliberately invalid SIMULATED archives for disposable regression fixtures only.
param([Parameter(Mandatory)][string]$ProjectPath,[Parameter(Mandatory)][string]$Output,[ValidateSet('traversal','duplicate')][string]$Mode)
$ErrorActionPreference='Stop'
$resolved=[IO.Path]::GetFullPath($ProjectPath)
$destination=[IO.Path]::GetFullPath($Output)
if (-not (Split-Path -Leaf $resolved).StartsWith('codex-studio-test-') -or -not $destination.StartsWith($resolved+[IO.Path]::DirectorySeparatorChar) ) { throw 'Use generated fixture paths only' }
$stream=[IO.File]::Open($destination,[IO.FileMode]::CreateNew)
try {
 $zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create,$true)
 try {
  foreach ($name in $(if ($Mode -eq 'traversal') { @('Game.exe','../escape.bin') } else { @('Game.exe','GAME.EXE') })) {
   $entry=$zip.CreateEntry($name);$entryStream=$entry.Open()
   try { $bytes=[Text.Encoding]::UTF8.GetBytes('MZ SIMULATED');$entryStream.Write($bytes,0,$bytes.Length) } finally { $entryStream.Dispose() }
  }
 } finally { $zip.Dispose() }
} finally { $stream.Dispose() }
