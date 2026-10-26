#requires -Version 7.2
param([string]$ProjectPath=(Get-Location).Path,[string]$NodePath='')
$node=if($NodePath){(Resolve-Path -LiteralPath $NodePath).Path}else{'node'}
& $node (Join-Path $PSScriptRoot '../studio/studio.mjs') doctor --project $ProjectPath
if ($LASTEXITCODE -ne 0) { throw 'Project validation failed' }
