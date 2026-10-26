#requires -Version 7.2
param([Parameter(Mandatory)][string]$Source,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $Output) { throw 'Archive already exists; use a new delivery folder' }
[IO.Compression.ZipFile]::CreateFromDirectory($Source,$Output,[IO.Compression.CompressionLevel]::Optimal,$false)
