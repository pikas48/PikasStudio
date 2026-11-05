#requires -Version 7.2
[CmdletBinding()]
param(
 [string]$ProjectPath=(Get-Location).Path,
 [Parameter(Mandatory)][string]$UnityPath,
 [string]$NodePath='',
 [Parameter(Mandatory)][ValidateSet('StandaloneWindows64')][string]$BuildTarget,
 [Parameter(Mandatory)][string]$OutputPath,
 [ValidateRange(1,86400)][int]$TimeoutSeconds=3600,
 [switch]$Development,
 [string]$PrototypeScene='',
 [switch]$Prepared,
 [string]$LeaseOwner=''
)
. "$PSScriptRoot/common.ps1"
$root=Get-StudioRoot $ProjectPath $LeaseOwner
$ownsLease=-not $LeaseOwner
if ($ownsLease) {
$LeaseOwner='batch-build-'+[Guid]::NewGuid().ToString('N')
$null=Invoke-StudioNode $root @('editor-lock','acquire','--owner',$LeaseOwner,'--ttl-seconds','86400') $NodePath
}
try {
if (-not $Prepared) { $null=& "$PSScriptRoot/prepare-unity.ps1" -ProjectPath $root -UnityPath $UnityPath -NodePath $NodePath -TimeoutSeconds $TimeoutSeconds -LeaseOwner $leaseOwner }
$recipe=Invoke-StudioNode $root @('build-plan','--target',$BuildTarget) $NodePath
$approvedState=Get-Content -Raw -LiteralPath (Get-StudioPath $root 'production/studio-state.json') | ConvertFrom-Json
if (-not $PrototypeScene -and $recipe.plan.configuration -ne $(if ($Development) {'development'} else {'release'})) { throw 'Requested build configuration differs from production/build-targets.json. Resolve the plan, not the check.' }
if (-not $PrototypeScene -and [IO.Path]::GetFileName($OutputPath) -ne [IO.Path]::GetFileName($recipe.plan.output)) { throw 'Player filename differs from the approved build plan; fresh run folders may vary.' }
if ($OutputPath.Replace('\','/') -notmatch '^Builds/[^/]+/.+') { throw 'Use a fresh Builds/<run-or-version>/<player filename or folder> output path' }
$output=Get-StudioPath $root $OutputPath
if (Test-Path -LiteralPath $output) { throw 'Build output already exists. Choose a fresh output path; never overwrite a release artifact.' }
if (Test-Path -LiteralPath (Split-Path -Parent $output)) { throw 'Use a fresh player folder as well as a fresh executable name.' }
$run='production/runs/build-'+[Guid]::NewGuid().ToString('N')
New-Item -ItemType Directory -Path (Get-StudioPath $root $run) | Out-Null
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $output) | Out-Null
$snapshot=Invoke-StudioNode $root @('snapshot','--out',"$run/source.json") $NodePath
$report=Get-StudioPath $root "$run/build-report.json"
$log=Get-StudioPath $root "$run/unity.log"
$nativeTargets=@{StandaloneWindows64='Win64'}
$arguments=@('-batchmode','-quit','-projectPath',$root,'-buildTarget',$nativeTargets[$BuildTarget],'-executeMethod','CodexGameStudio.Editor.StudioBuild.Perform','-studioTarget',$BuildTarget,'-studioOutput',$output,'-studioRelativeOutput',$OutputPath.Replace('\','/'),'-studioSourceHash',$snapshot.source_hash,'-studioReport',$report,'-studioBuildPlanHash',$recipe.build_plan_hash,'-studioExpectedEditor',$approvedState.project.engine_version,'-studioExpectedBackend',$recipe.plan.scripting_backend,'-studioExpectedScenes',($recipe.plan.scenes -join '|'),'-logFile',$log)
if ($Development) { $arguments+='-studioDevelopment' }
if ($PrototypeScene) { $arguments+=@('-studioPrototypeScene',$PrototypeScene) }
$failure=$null
try {
 Invoke-StudioUnity $UnityPath $arguments $TimeoutSeconds
 if (-not (Test-Path -LiteralPath $report -PathType Leaf)) { throw 'Unity returned without BuildReport' }
 $record=Get-Content -Raw -LiteralPath $report | ConvertFrom-Json
 if ($record.result -ne 'Succeeded' -or $record.target -ne $BuildTarget -or $record.output -ne $OutputPath.Replace('\','/') -or $record.source_hash -ne $snapshot.source_hash -or -not $record.scenes.Count) { throw 'BuildReport failed or does not match invocation' }
 if ($record.editor_version -ne $approvedState.project.engine_version -or $record.scripting_backend -ne $recipe.plan.scripting_backend -or $record.architecture -ne $recipe.plan.architecture -or $record.build_plan_hash -ne $recipe.build_plan_hash) { throw 'Actual Unity version/backend/architecture/build recipe differs from the approved plan' }
 if (-not $PrototypeScene -and ($record.configuration -ne $recipe.plan.configuration -or ($record.scenes -join '|') -ne ($recipe.plan.scenes -join '|'))) { throw 'Actual build configuration or scene order differs from the approved plan' }
 if (-not (Test-Path -LiteralPath $output)) { throw 'Build artifact is missing' }
} catch { $failure=$_.Exception.Message }
$artifacts=@("$run/source.json")
foreach ($candidate in @($report,$log)) { if (Test-Path -LiteralPath $candidate -PathType Leaf) { $artifacts+=[IO.Path]::GetRelativePath($root,$candidate).Replace('\','/') } }
# Include Windows companions such as *_Data and UnityPlayer.dll.
$outputFiles=@(Get-ChildItem -LiteralPath (Split-Path -Parent $output) -File -Recurse -Force)
if (-not $outputFiles.Count) { $failure='No build files were produced' }
$artifacts+=@($outputFiles | ForEach-Object { [IO.Path]::GetRelativePath($root,$_.FullName).Replace('\','/') })
$sourceFailure=Get-StudioSourceFailure $root $snapshot.source_hash $run $NodePath
if ($sourceFailure) { $failure=(@($failure,$sourceFailure) | Where-Object { $_ }) -join [Environment]::NewLine }
if (Test-Path -LiteralPath (Get-StudioPath $root "$run/post-source.json")) { $artifacts+="$run/post-source.json" }
if (-not $failure) {
 $record | Add-Member -NotePropertyName files -NotePropertyValue @($outputFiles | ForEach-Object { [IO.Path]::GetRelativePath($root,$_.FullName).Replace('\','/') }) -Force
 $record | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $report -Encoding utf8
}
@{failure=$failure;target=$BuildTarget;output=$OutputPath;development=[bool]$Development;sourceHash=$snapshot.source_hash} | ConvertTo-Json | Set-Content -LiteralPath (Get-StudioPath $root "$run/invocation.json") -Encoding utf8
$artifacts+="$run/invocation.json"
$spec=@{kind='build';target=$BuildTarget;owner='Unity BuildPipeline';status='completed';method='automated';details=@{report=$(if($failure){"$run/invocation.json"}else{"$run/build-report.json"})};result=$(if($failure){'failed'}else{'passed'});artifacts=$artifacts;inputs=@("$run/source.json");source_hash=$snapshot.source_hash;notes='Build invocation and artifact hashes. Not proof of deterministic binary reproduction, player smoke test, signing or publication.'}
$receipt=Write-StudioReceipt $root $spec $run $NodePath
Write-Output $receipt
if ($failure) { throw $failure }

} finally {
 if ($ownsLease) { $null=Invoke-StudioNode $root @('editor-lock','release','--owner',$LeaseOwner) $NodePath }
}
