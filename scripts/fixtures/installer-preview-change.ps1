# SIMULATED test fixture only. Run against a disposable copied bundle/project.
param([string]$Installer,[string]$ProjectPath,[string]$Engine,[string]$NodePath,[string]$MutationPath,[string]$MutationText,[ValidateSet('preview','copy')][string]$Barrier='preview')
$ErrorActionPreference='Stop'
$script:changed=$false
function Invoke-SimulatedEdit {
 if(-not $script:changed){[IO.File]::WriteAllText($MutationPath,$MutationText);$script:changed=$true}
}
function ForEach-Object {
 [CmdletBinding()]
 param([Parameter(ValueFromPipeline)]$InputObject,[Parameter(Position=0)][scriptblock]$Process)
 begin { $previewItems=[Collections.Generic.List[object]]::new() }
 process { $previewItems.Add($InputObject) }
 end {
  $previewItems | Microsoft.PowerShell.Core\ForEach-Object -Process $Process
  if($Barrier -eq 'preview'){Invoke-SimulatedEdit}
 }
}
function Copy-Item {
 [CmdletBinding()]
 param([string]$LiteralPath,[string]$Destination,[switch]$Force)
 if($Barrier -eq 'copy'){Invoke-SimulatedEdit}
 Microsoft.PowerShell.Management\Copy-Item @PSBoundParameters
}
$options=@{ProjectPath=$ProjectPath;Confirm=$false}
if($Engine -eq 'Unity'){$options.Mode='Update';$options.NodePath=$NodePath}
& $Installer @options
