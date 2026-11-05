#requires -Version 7.2
[CmdletBinding()]
param(
 [string]$ProjectPath=(Get-Location).Path,
 [Parameter(Mandatory)][string]$UnityPath,
 [string]$NodePath='',
 [ValidateSet('StandaloneWindows64')][string]$BuildTarget='StandaloneWindows64',
 [string]$OutputPath='',
 [switch]$Development,
 [switch]$SkipTests,
 [switch]$SkipBuild,
 [string]$BuildId='',
 [string]$CoverageFile='production/test-coverage.json',
 [string[]]$Supersedes=@()
)
. "$PSScriptRoot/common.ps1"
$root=Get-StudioRoot $ProjectPath
$leaseOwner='batch-verify-'+[Guid]::NewGuid().ToString('N')
$null=Invoke-StudioNode $root @('editor-lock','acquire','--owner',$leaseOwner,'--ttl-seconds','86400') $NodePath
try {
$null=Invoke-StudioNode $root @('validate') $NodePath
# A new build makes old completion links stale. Rebind only after verifying it.
$null=& "$PSScriptRoot/prepare-unity.ps1" -ProjectPath $root -UnityPath $UnityPath -NodePath $NodePath -LeaseOwner $leaseOwner
if (-not $SkipBuild) {
 if (-not $OutputPath) {
  $recipe=Invoke-StudioNode $root @('build-plan','--target',$BuildTarget) $NodePath
  $OutputPath="Builds/verification-$([Guid]::NewGuid().ToString('N'))/$([IO.Path]::GetFileName($recipe.plan.output))"
 }
 $built=& "$PSScriptRoot/build-unity.ps1" -ProjectPath $root -UnityPath $UnityPath -NodePath $NodePath -BuildTarget $BuildTarget -OutputPath $OutputPath -Development:$Development -Prepared -LeaseOwner $leaseOwner
 $BuildId=$built.receipt.id
 $null=Invoke-StudioNode $root @('candidate','--target',$BuildTarget,'--id',$BuildId) $NodePath
}
if (-not $SkipTests -and -not $BuildId) { throw '-SkipBuild requires -BuildId of a fresh matching candidate, or also -SkipTests.' }
$tested=$null
if (-not $SkipTests) {
 $tested=& "$PSScriptRoot/run-unity-tests.ps1" -ProjectPath $root -UnityPath $UnityPath -NodePath $NodePath -Mode both -Target $BuildTarget -BuildId $BuildId -CoverageFile $CoverageFile -Supersedes $Supersedes -Prepared -LeaseOwner $leaseOwner
}
[pscustomobject]@{build_id=$BuildId;tests_id=$tested.receipt.id;target=$BuildTarget;remaining=@('Player-binary smoke test','Human playtest','Target-device/performance checks','Package clean-install verification','Refresh feature/content links for this candidate');shipment_ready=$false} | ConvertTo-Json -Depth 6

} finally {
 $null=Invoke-StudioNode $root @('editor-lock','release','--owner',$leaseOwner) $NodePath
}
