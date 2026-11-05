#requires -Version 7.2
$ErrorActionPreference='Stop'
function Get-StudioPhysicalDirectory([string]$Directory) {
 $full=[IO.Path]::GetFullPath($Directory);$resolved=[IO.Path]::GetPathRoot($full)
 foreach ($part in $full.Substring($resolved.Length).Split([IO.Path]::DirectorySeparatorChar,[StringSplitOptions]::RemoveEmptyEntries)) {
  $resolved=Join-Path $resolved $part;$entry=Get-Item -LiteralPath $resolved -Force -ErrorAction Stop
  if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
   $target=$entry.ResolveLinkTarget($true);if (-not $target) { throw 'Cannot resolve the Editor project directory.' };$resolved=$target.FullName
  }
 }
 return [IO.Path]::TrimEndingDirectorySeparator($resolved)
}
function Test-StudioEditorProject([string]$CommandLine,[string]$ProjectRoot) {
 # A lock plus an unidentifiable running Editor is not proof of a stale lock.
 if (-not $CommandLine) { return $true }
 $match=[regex]::Match($CommandLine,'(?i)(?:^|\s)-projectPath(?:\s+|=)(?:"([^"]+)"|''([^'']+)''|(\S+))')
 if (-not $match.Success) { return $true }
 $candidate=($match.Groups | Select-Object -Skip 1 | Where-Object {$_.Success} | Select-Object -First 1).Value
 if (-not [IO.Path]::IsPathRooted($candidate)) { return $true }
 try {
  $actual=Get-StudioPhysicalDirectory $candidate
  return $actual.Equals((Get-StudioPhysicalDirectory $ProjectRoot),[StringComparison]::OrdinalIgnoreCase)
 } catch { return $true }
}
function Get-StudioRoot([string]$ProjectPath,[string]$LeaseOwner='') {
 $root=[IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath((Resolve-Path -LiteralPath $ProjectPath).Path))
 $root=Get-StudioPhysicalDirectory $root
 foreach ($rel in @('Assets','Packages/manifest.json','ProjectSettings/ProjectVersion.txt','tools/studio/studio.mjs')) {
  if (-not (Test-Path -LiteralPath (Join-Path $root $rel))) { throw "Missing project dependency: $rel" }
 }
 $lock=Join-Path $root 'Temp/UnityLockfile'
 if (Test-Path -LiteralPath $lock) {
  $active=if ($IsWindows) { Get-CimInstance Win32_Process -Filter "Name='Unity.exe'" -ErrorAction Stop | Where-Object { Test-StudioEditorProject $_.CommandLine $root } } else { $true }
  if ($active) { throw 'Project is open in Unity, or a running Editor project could not be verified. Use the connected Editor MCP test/build tools, or close the Editor before batch mode. Do not remove its lock file.' }
  Write-Warning 'A stale UnityLockfile exists but no Unity process owns this project; leaving the lock untouched and continuing.'
 }
 $writerLock=Join-Path $root 'production/.editor-writer.lock'
 if (Test-Path -LiteralPath $writerLock) {
  $writer=Get-Content -Raw -LiteralPath $writerLock | ConvertFrom-Json
  if (-not $LeaseOwner -or $writer.owner -cne $LeaseOwner) { throw 'An Editor writer lease exists. Release it only after confirming no MCP/Editor writer is active before batch tests or builds.' }
 } elseif ($LeaseOwner) { throw 'The parent batch writer lease is missing.' }
 return $root
}
function Get-StudioNode([string]$NodePath='') {
 $exe=if ($NodePath) { (Resolve-Path -LiteralPath $NodePath).Path } else { (Get-Command node -ErrorAction Stop).Source }
 $version=& $exe --version
 if ($LASTEXITCODE -ne 0 -or $version -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 20) { throw 'Node.js 20+ is required on PATH or via -NodePath.' }
 return $exe
}
function Get-StudioPath([string]$Root,[string]$Relative) {
 $Root=[IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Root))
 if ([IO.Path]::IsPathRooted($Relative) -or $Relative.Contains(':') -or $Relative -match '[\x00-\x1f]') { throw 'Use a portable project-relative output path; alternate data streams are forbidden' }
 $full=[IO.Path]::GetFullPath((Join-Path $Root $Relative))
 if (-not $full.StartsWith($Root.TrimEnd('\','/')+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Path escapes project' }
 $cursor=$full
 while ($cursor -ne $Root) {
  $entry=Get-Item -Force -LiteralPath $cursor -ErrorAction SilentlyContinue
  if ($entry -and (($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) -or (-not $entry.PSIsContainer -and $entry.LinkType -eq 'HardLink'))) { throw 'Linked paths, including hardlinks, are not supported' }
  $cursor=Split-Path -Parent $cursor
 }
 return $full
}
function Invoke-StudioUnity([string]$UnityPath,[string[]]$Arguments,[int]$TimeoutSeconds) {
 $exe=(Resolve-Path -LiteralPath $UnityPath).Path
 $info=[Diagnostics.ProcessStartInfo]::new()
 $info.UseShellExecute=$false
 $info.CreateNoWindow=$true
 if ([IO.Path]::GetExtension($exe) -eq '.ps1') {
  # Allows a user-supplied launcher and the test suite's isolated mock Editor.
  $info.FileName=(Get-Process -Id $PID).Path
  foreach ($arg in @('-NoProfile','-File',$exe)) { $info.ArgumentList.Add($arg) }
 } else { $info.FileName=$exe }
 foreach ($arg in $Arguments) { $info.ArgumentList.Add($arg) }
 $process=[Diagnostics.Process]::Start($info)
 if (-not $process.WaitForExit($TimeoutSeconds*1000)) {
  $process.Kill($true);$process.WaitForExit()
  throw "Unity timed out after $TimeoutSeconds seconds. Logs remain in the run directory."
 }
 if ($process.ExitCode -ne 0) { throw "Unity exited with code $($process.ExitCode). Inspect the preserved log." }
}
function Invoke-StudioNode([string]$Root,[string[]]$Arguments,[string]$NodePath='') {
 $output=& (Get-StudioNode $NodePath) (Join-Path $Root 'tools/studio/studio.mjs') @Arguments --project $Root
 if ($LASTEXITCODE -ne 0) { throw ($output -join [Environment]::NewLine) }
 return ($output -join [Environment]::NewLine | ConvertFrom-Json)
}
function Write-StudioReceipt([string]$Root,[hashtable]$Spec,[string]$RunDir,[string]$NodePath='') {
 $specPath="$RunDir/receipt-spec.json"
 $Spec | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Get-StudioPath $Root $specPath) -Encoding utf8
 return Invoke-StudioNode $Root @('receipt','--spec',$specPath) $NodePath
}
function Get-StudioSourceFailure([string]$Root,[string]$Expected,[string]$RunDir,[string]$NodePath='') {
 try {
  $after=Invoke-StudioNode $Root @('snapshot','--out',"$RunDir/post-source.json") $NodePath
  if ($after.source_hash -ne $Expected) { return 'Game source changed during execution. This run cannot certify the candidate; reimport, rebuild and repeat the affected checks.' }
 } catch { return "Could not verify source after execution. Reimport, rebuild and repeat the affected checks: $($_.Exception.Message)" }
 return $null
}
function Get-StudioVerificationFailure([string]$Root,[string]$RunDir,[string]$NodePath='') {
 try {
  $check=Invoke-StudioNode $Root @('verification-inputs','--snapshot',"$RunDir/requirements.json",'--report',"$RunDir/planned-coverage.json") $NodePath
  $check | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Get-StudioPath $Root "$RunDir/post-requirements.json") -Encoding utf8
 } catch { return "Could not confirm unchanged verification inputs after execution. Preserve this attempt and repeat the affected checks: $($_.Exception.Message)" }
 return $null
}
