#requires -Version 7.2
[CmdletBinding()]
param(
 [string]$ProjectPath=(Get-Location).Path,
 [Parameter(Mandatory)][string]$SpecPath,
 [string]$NodePath=''
)
$ErrorActionPreference='Stop'
# The JSON spec explicitly names real artifacts, inputs, result, owner and optional build_id.
$node=if($NodePath){(Resolve-Path -LiteralPath $NodePath).Path}else{'node'}
& $node (Join-Path $PSScriptRoot '../studio/studio.mjs') receipt --project $ProjectPath --spec $SpecPath
if ($LASTEXITCODE -ne 0) { throw 'Evidence registration failed' }
