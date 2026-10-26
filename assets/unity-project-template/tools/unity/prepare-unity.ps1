#requires -Version 7.2
[CmdletBinding()]
param([string]$ProjectPath=(Get-Location).Path,[Parameter(Mandatory)][string]$UnityPath,[string]$NodePath='',[ValidateRange(1,86400)][int]$TimeoutSeconds=1800)
. "$PSScriptRoot/common.ps1"
$root=Get-StudioRoot $ProjectPath
$run='production/runs/prepare-'+[Guid]::NewGuid().ToString('N')
New-Item -ItemType Directory -Path (Get-StudioPath $root $run) | Out-Null
$report=Get-StudioPath $root "$run/prepare.json"
Invoke-StudioUnity $UnityPath @('-batchmode','-quit','-projectPath',$root,'-executeMethod','CodexGameStudio.Editor.StudioBuild.Prepare','-studioPrepareReport',$report,'-studioPackageReport',(Get-StudioPath $root "$run/packages.json"),'-logFile',(Get-StudioPath $root "$run/unity.log")) $TimeoutSeconds
if (-not (Test-Path -LiteralPath $report)) { throw 'Unity did not confirm import/compile readiness; inspect the prepare log.' }
$record=Get-Content -Raw -LiteralPath $report | ConvertFrom-Json
if ($record.result -ne 'Succeeded' -or -not $record.editor_version) { throw 'Unity preparation failed.' }
$null=Invoke-StudioNode $root @('import-package-export','--report',"$run/packages.json") $NodePath
return $record
