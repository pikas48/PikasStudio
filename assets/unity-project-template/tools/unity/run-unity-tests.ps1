#requires -Version 7.2
[CmdletBinding()]
param(
 [string]$ProjectPath=(Get-Location).Path,
 [Parameter(Mandatory)][string]$UnityPath,
 [string]$NodePath='',
 [ValidateSet('editmode','playmode','both')][string]$Mode='both',
 [ValidateRange(1,1000000)][int]$MinimumTests=1,
 [ValidateRange(1,86400)][int]$TimeoutSeconds=1800,
 [string]$Target='project',
 [string]$BuildId='',
 [string]$CoverageFile='production/test-coverage.json',
 [string[]]$Supersedes=@(),
 [switch]$Prepared,
 [string]$LeaseOwner=''
)
. "$PSScriptRoot/common.ps1"
$root=Get-StudioRoot $ProjectPath $LeaseOwner
$ownsLease=-not $LeaseOwner
if ($ownsLease) {
$LeaseOwner='batch-run-'+[Guid]::NewGuid().ToString('N')
$null=Invoke-StudioNode $root @('editor-lock','acquire','--owner',$LeaseOwner,'--ttl-seconds','86400') $NodePath
}
try {
if (-not $Prepared) { $null=& "$PSScriptRoot/prepare-unity.ps1" -ProjectPath $root -UnityPath $UnityPath -NodePath $NodePath -TimeoutSeconds $TimeoutSeconds -LeaseOwner $leaseOwner }
$run='production/runs/tests-'+[Guid]::NewGuid().ToString('N')
$dir=Get-StudioPath $root $run
New-Item -ItemType Directory -Path $dir | Out-Null
$snapshot=Invoke-StudioNode $root @('snapshot','--out',"$run/source.json") $NodePath
if ($Target -ne 'project' -and -not $BuildId) { throw 'Target-specific tests require -BuildId of the tested candidate.' }
if ($BuildId) {
 $build=Get-Content -Raw -LiteralPath (Get-StudioPath $root "production/evidence/$BuildId.json") | ConvertFrom-Json
 if ($build.kind -ne 'build' -or $build.result -ne 'passed' -or $build.source_hash -ne $snapshot.source_hash -or ($Target -ne 'project' -and $build.target -ne $Target)) { throw 'Tests and build must use identical source and target; rebuild after changes.' }
}
$coverage=@()
$coverageInput=$null
if ($CoverageFile -and (Test-Path -LiteralPath (Get-StudioPath $root $CoverageFile))) {
 $coverageDoc=Get-Content -LiteralPath (Get-StudioPath $root $CoverageFile) -Raw | ConvertFrom-Json
 if ($coverageDoc.schema_version -ne 1 -or $coverageDoc.entries -isnot [array]) { throw 'Expected test-coverage schema 1 entries array' }
 $coverage=@($coverageDoc.entries)
 foreach ($item in $coverage) {
  if ($item.mode -notin @('editmode','playmode') -or -not $item.test_case) { throw 'Coverage needs mode and exact NUnit test_case name' }
  foreach ($key in @('feature_ids','content_ids','defect_ids')) { if ($null -ne $item.$key -and $item.$key -isnot [array]) { throw "Coverage $key must be an array" } }
 }
 $coverageInput=@{path=$CoverageFile;sha256=(Get-FileHash -LiteralPath (Get-StudioPath $root $CoverageFile) -Algorithm SHA256).Hash.ToLowerInvariant()}
 # Keep the exact pre-run mapping even if its editable source changes or vanishes.
 Copy-Item -LiteralPath (Get-StudioPath $root $CoverageFile) -Destination (Get-StudioPath $root "$run/coverage.json")
}
$modes=if ($Mode -eq 'both') { @('editmode','playmode') } else { @($Mode) }
$kind=if ($Mode -eq 'both') { 'automated-tests' } else { "tests-$Mode" }
$actualCoverage=@($coverage | Where-Object { $_.mode -in $modes })
$coveredFeatures=@($actualCoverage | ForEach-Object { $_.feature_ids } | Where-Object { $null -ne $_ } | Sort-Object -Unique)
$coveredContent=@($actualCoverage | ForEach-Object { $_.content_ids } | Where-Object { $null -ne $_ } | Sort-Object -Unique)
$coveredDefects=@($actualCoverage | ForEach-Object { $_.defect_ids } | Where-Object { $null -ne $_ } | Sort-Object -Unique)
@{target=$Target;build_id=$(if($BuildId){$BuildId}else{$null});source_hash=$snapshot.source_hash;covered_feature_ids=$coveredFeatures;covered_content_ids=$coveredContent;covered_defect_ids=$coveredDefects;coverage_file=$coverageInput} | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Get-StudioPath $root "$run/planned-coverage.json") -Encoding utf8
$requirements=Invoke-StudioNode $root @('requirements-snapshot','--kind',$kind,'--report',"$run/planned-coverage.json",'--out',"$run/requirements.json") $NodePath
$artifacts=@("$run/source.json","$run/requirements.json");$failed=@();$modeReports=@()
$runStartedUtc=[DateTime]::UtcNow.ToString('o')
foreach ($testMode in $modes) {
 $xml=Get-StudioPath $root "$run/$testMode/results.xml"
 $log=Get-StudioPath $root "$run/$testMode/unity.log"
 New-Item -ItemType Directory -Path (Split-Path -Parent $xml) | Out-Null
 $started=[DateTime]::UtcNow
 try {
  # Do not pass -quit: Unity Test Framework owns process completion.
  Invoke-StudioUnity $UnityPath @('-batchmode','-projectPath',$root,'-runTests','-testPlatform',$testMode,'-testResults',$xml,'-logFile',$log) $TimeoutSeconds
  if (-not (Test-Path -LiteralPath $xml -PathType Leaf)) { throw 'Unity returned without NUnit results' }
  if ((Get-Item -LiteralPath $xml).LastWriteTimeUtc -lt $started.AddSeconds(-2)) { throw 'Stale NUnit results' }
  $summary=& "$PSScriptRoot/../studio/inspect-nunit.ps1" -Path $xml | ConvertFrom-Json
  if ($summary.total -lt $MinimumTests -or $summary.passed -lt $MinimumTests -or $summary.failed -gt 0 -or $summary.result -ne 'Passed') { throw 'Tests not passed or below minimum test count' }
  foreach ($item in $coverage | Where-Object mode -eq $testMode) { if ($summary.passed_cases -notcontains $item.test_case) { throw "Coverage names an unpassed or absent test: $($item.test_case)" } }
 } catch { $failed+="$testMode : $($_.Exception.Message)" }
 $modeReports+=@{mode=$testMode;xml="$run/$testMode/results.xml"}
 foreach ($candidate in @($xml,$log)) { if (Test-Path -LiteralPath $candidate -PathType Leaf) { $artifacts+=[IO.Path]::GetRelativePath($root,$candidate).Replace('\','/') } }
}
$sourceFailure=Get-StudioSourceFailure $root $snapshot.source_hash $run $NodePath
if ($sourceFailure) { $failed+=$sourceFailure }
$verificationFailure=Get-StudioVerificationFailure $root $run $NodePath
if ($verificationFailure) { $failed+=$verificationFailure }
if (Test-Path -LiteralPath (Get-StudioPath $root "$run/post-source.json")) { $artifacts+="$run/post-source.json" }
$summaryPath="$run/summary.json"
@{schema_version=1;type=$kind;requirements_snapshot="$run/requirements.json";requirements_hash=$requirements.requirements_hash;started_at=$runStartedUtc;finished_at=[DateTime]::UtcNow.ToString('o');coverage=$actualCoverage;covered_feature_ids=$coveredFeatures;covered_content_ids=$coveredContent;covered_defect_ids=$coveredDefects;target=$Target;build_id=$(if($BuildId){$BuildId}else{$null});modes=$modeReports;failures=$failed;minimumTests=$MinimumTests;source_hash=$snapshot.source_hash} | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Get-StudioPath $root $summaryPath) -Encoding utf8
$artifacts+=$summaryPath
$result=if ($failed.Count) { 'failed' } else { 'passed' }
$inputs=@("$run/source.json","$run/requirements.json")
$artifacts+="$run/planned-coverage.json";$inputs+="$run/planned-coverage.json"
if ($coverageInput) { $artifacts+="$run/coverage.json";$inputs+="$run/coverage.json" }
if (Test-Path -LiteralPath (Get-StudioPath $root "$run/post-requirements.json")) { $artifacts+="$run/post-requirements.json" }
$spec=@{kind=$kind;supersedes=@($Supersedes);target=$Target;owner='Unity Test Framework';status='completed';method='automated';details=@{report=$summaryPath};result=$result;artifacts=$artifacts;inputs=$inputs;source_hash=$snapshot.source_hash;build_id=$(if($BuildId){$BuildId}else{$null});notes="Editor NUnit evidence for source matching this candidate; modes: $($modes -join ','). This is not a player-binary test or human playthrough."}
$receipt=Write-StudioReceipt $root $spec $run $NodePath
Write-Output $receipt
if ($failed.Count) { throw ($failed -join [Environment]::NewLine) }

} finally {
 if ($ownsLease) { $null=Invoke-StudioNode $root @('editor-lock','release','--owner',$LeaseOwner) $NodePath }
}
