#requires -Version 7.2
[CmdletBinding()]
param([Parameter(Mandatory)][string]$ProjectPath,[string]$UnityCliPath='unity',[switch]$SkipOnline)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/common.ps1"
$root=[IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath((Resolve-Path -LiteralPath $ProjectPath).Path))
$root=Get-StudioPhysicalDirectory $root
$result=[ordered]@{project_path=$root;checked_at=[DateTime]::UtcNow.ToString('o');cli_available=$false;cli_path=$null;cli_version=$null;channel=$null;latest_version=$null;latest_status='unknown';latest_source='https://docs.unity.com/en-us/unity-cli/release-notes';editor_connected=$false;editor_status=$null;next_path='mcp-or-batch';notes=@()}
function Invoke-CliRead([string[]]$Arguments) {
 $info=[Diagnostics.ProcessStartInfo]::new()
 $info.UseShellExecute=$false;$info.CreateNoWindow=$true;$info.RedirectStandardOutput=$true;$info.RedirectStandardError=$true
 if ([IO.Path]::GetExtension($script:cliExe) -eq '.ps1') {
  $info.FileName=(Get-Process -Id $PID).Path
  foreach ($a in @('-NoProfile','-File',$script:cliExe)) { $info.ArgumentList.Add($a) }
 } else { $info.FileName=$script:cliExe }
 foreach ($a in $Arguments) { $info.ArgumentList.Add($a) }
 $proc=[Diagnostics.Process]::Start($info)
 $stdout=$proc.StandardOutput.ReadToEndAsync();$stderr=$proc.StandardError.ReadToEndAsync()
 if (-not $proc.WaitForExit(30000)) { $proc.Kill($true);throw 'CLI read timed out.' }
 $raw=$stdout.GetAwaiter().GetResult();$null=$stderr.GetAwaiter().GetResult()
 $json=$null;try { $json=$raw | ConvertFrom-Json -Depth 30 } catch {}
 $ok=$proc.ExitCode -eq 0 -and $json.success -ne $false -and -not $json.error
 $data=if ($null -ne $json.data) { $json.data } else { $json }
 return @{ok=$ok;raw=$raw;data=$data;exit_code=$proc.ExitCode}
}
function Find-ConnectedProject($Value) {
 if ($null -eq $Value) { return $false }
 if ($Value -is [array]) { foreach ($v in $Value) { if (Find-ConnectedProject $v) { return $true } };return $false }
 if ($Value -isnot [pscustomobject]) { return $false }
 $project=if ($Value.projectPath) { $Value.projectPath } elseif ($Value.project_path) { $Value.project_path } elseif ($Value.project.path) { $Value.project.path } else { $null }
 if ($project) {
  try { $same=$project -is [string] -and [IO.Path]::IsPathRooted($project) -and (Get-StudioPhysicalDirectory $project).Equals($root,[StringComparison]::OrdinalIgnoreCase) } catch { $same=$false }
  $unready=$Value.connected -eq $false -or $Value.ready -eq $false -or $Value.reachable -eq $false -or $Value.pipelineInstalled -eq $false -or $Value.pipeline_installed -eq $false -or $Value.safeMode -eq $true -or $Value.safe_mode -eq $true -or $Value.status -in @('disconnected','unavailable','error','safe-mode')
  # A PID/port proves discovery, not a working command connection. Unknown readiness falls back safely.
  if ($same -and -not $unready -and $Value.connected -eq $true -and ($Value.ready -eq $true -or $Value.reachable -eq $true)) { return $true }
 }
 foreach ($p in $Value.PSObject.Properties) { if (Find-ConnectedProject $p.Value) { return $true } }
 return $false
}
try {
 $script:cliExe=(Get-Command $UnityCliPath -ErrorAction Stop).Source
 $result.cli_available=$true;$result.cli_path=$script:cliExe
 $version=Invoke-CliRead @('version','--format','json')
 if ($version.ok -and $version.data.version) { $result.cli_version=[string]$version.data.version;$result.channel=$version.data.channel }
 else {
  $version=Invoke-CliRead @('--version')
  if ($version.ok -and $version.raw.Trim() -match '^v?(\d+\.\d+\.\d+[^\s]*)$') { $result.cli_version=$Matches[1] }
  else { $result.notes+='Installed CLI version could not be parsed.' }
 }
 if (-not $SkipOnline) {
  # Never invoke an update verb without a supported read-only preview flag.
  $help=Invoke-CliRead @('upgrade','--help')
  if ($help.ok -and $help.raw -match '--changelog\b') {
   $latest=Invoke-CliRead @('upgrade','--changelog','--format','json')
   if ($latest.ok) {
    $value=if ($latest.data.latest_version) { $latest.data.latest_version } elseif ($latest.data.latestVersion) { $latest.data.latestVersion } else { $null }
    if (-not $value -and $latest.raw -match '(?im)latest(?: available)?(?: version| release)?\s*[:=]\s*v?(\d+\.\d+\.\d+[^\s]*)') { $value=$Matches[1] }
    if ($value) {
     $result.latest_version=[string]$value
     $result.latest_status=if (-not $result.cli_version) {'unknown'} elseif ($result.cli_version.TrimStart('v') -eq $result.latest_version.TrimStart('v')) {'current'} else {'different-review-upgrade'}
     $result.latest_source='Installed CLI read-only upgrade preview; verify selected channel'
    }
   }
  }
 }
 if ($result.latest_status -eq 'unknown') { $result.notes+='Latest version/channel is unknown: consult current official release notes; do not assume installed is latest.' }
 $status=Invoke-CliRead @('status','--project-path',$root,'--format','json','--no-banner')
 $result.editor_status=if ($status.ok) { $status.data } else { @{status='failed';exit_code=$status.exit_code} }
 $result.editor_connected=$status.ok -and (Find-ConnectedProject $status.data)
 if ($result.editor_connected) { $result.next_path='cli' }
 else { $result.notes+='No confirmed ready Editor for this exact project. Check MCP or use batch with Editor closed.' }
} catch { $result.notes+=$_.Exception.Message }
$result.status=if ($result.editor_connected) {'connected'} elseif ($result.cli_available) {'installed-not-connected'} else {'missing'}
$result | ConvertTo-Json -Depth 30
