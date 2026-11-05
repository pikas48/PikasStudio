#requires -Version 7.2
[CmdletBinding()]
param([string]$ProjectPath=(Get-Location).Path,[Parameter(Mandatory)][string]$UnityPath,[string]$NodePath='',[ValidateRange(1,86400)][int]$TimeoutSeconds=1800,[string]$LeaseOwner='')
. "$PSScriptRoot/common.ps1"
$root=Get-StudioRoot $ProjectPath $LeaseOwner
$ownsLease=-not $LeaseOwner
if ($ownsLease) { $LeaseOwner='batch-prepare-'+[Guid]::NewGuid().ToString('N');$null=Invoke-StudioNode $root @('editor-lock','acquire','--owner',$LeaseOwner,'--ttl-seconds','86400') $NodePath }
try {
 $run='production/runs/prepare-'+[Guid]::NewGuid().ToString('N')
 New-Item -ItemType Directory -Path (Get-StudioPath $root $run) | Out-Null
 $report=Get-StudioPath $root "$run/prepare.json"
 $command="$run/command.json"
 @{schema_version=1;type='preparation-command';unity=$UnityPath;timeout_seconds=$TimeoutSeconds;created_at=[DateTime]::UtcNow.ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath (Get-StudioPath $root $command) -Encoding utf8
 $start=Write-StudioReceipt $root @{kind='preparation';target='project';owner='Unity preparation';status='draft';method='automated';result='pending';artifacts=@($command);inputs=@($command);details=@{report=$command};notes='Preparation started. An interrupted attempt remains blocking until a successful retry.'} $run $NodePath
 $started=[DateTime]::UtcNow.ToString('o');$failure=$null;$record=$null
 try {
  Invoke-StudioUnity $UnityPath @('-batchmode','-quit','-projectPath',$root,'-executeMethod','CodexGameStudio.Editor.StudioBuild.Prepare','-studioPrepareReport',$report,'-studioPackageReport',(Get-StudioPath $root "$run/packages.json"),'-logFile',(Get-StudioPath $root "$run/unity.log")) $TimeoutSeconds
  if (-not (Test-Path -LiteralPath $report -PathType Leaf)) { throw 'Unity did not confirm import/compile readiness; inspect the prepare log.' }
  $record=Get-Content -Raw -LiteralPath $report | ConvertFrom-Json
  if ($record.result -ne 'Succeeded' -or -not $record.editor_version) { throw 'Unity preparation failed.' }
  $null=Invoke-StudioNode $root @('import-package-export','--report',"$run/packages.json") $NodePath
 } catch { $failure=$_.Exception.Message }
 $summary="$run/completion.json"
 @{schema_version=1;type='preparation';target='project';result=$(if($failure){'Failed'}else{'Succeeded'});editor_version=$record.editor_version;started_at=$started;finished_at=[DateTime]::UtcNow.ToString('o');preparation_start=$start.receipt.id;command=$command;failure=$failure} | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Get-StudioPath $root $summary) -Encoding utf8
 $artifacts=@(Get-ChildItem -LiteralPath (Get-StudioPath $root $run) -Recurse -File | Where-Object { $_.Name -ne 'receipt-spec.json' } | ForEach-Object { [IO.Path]::GetRelativePath($root,$_.FullName).Replace('\','/') })
 $null=Write-StudioReceipt $root @{kind='preparation';target='project';owner='Unity preparation';status='completed';method='automated';result=$(if($failure){'failed'}else{'passed'});artifacts=$artifacts;inputs=@($command);details=@{report=$summary};notes='Actual preparation outcome. Does not certify a player build or human observation.'} $run $NodePath
 if ($failure) { throw $failure }
 return $record
} finally {
 if ($ownsLease) { $null=Invoke-StudioNode $root @('editor-lock','release','--owner',$LeaseOwner) $NodePath }
}
