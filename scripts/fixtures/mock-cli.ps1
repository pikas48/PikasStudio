#requires -Version 7.2
# Read-only simulated CLI, never delegates to a real unity executable.
$argsFromCaller=@($args)
switch ($argsFromCaller[0]) {
 'version' { @{success=$true;data=@{version='1.2.3';channel='stable'}} | ConvertTo-Json -Depth 5;exit 0 }
 '--version' { '1.2.3';exit 0 }
 'upgrade' {
  if ($argsFromCaller -contains '--help') { 'Read-only preview: --changelog';exit 0 }
  if ($argsFromCaller -notcontains '--changelog') { throw 'Mock refuses mutation' }
  @{success=$true;data=@{latest_version='1.2.4'}} | ConvertTo-Json -Depth 5;exit 0
 }
 'status' {
  if ($env:STUDIO_MOCK_CLI_FAILURE) { '{"success":false,"error":"SIMULATED connection failure"}';exit 3 }
  $project=$argsFromCaller[[Array]::IndexOf($argsFromCaller,'--project-path')+1]
  if ($env:STUDIO_MOCK_WRONG_PROJECT) { $project=Join-Path $project 'different' }
  @{success=$true;data=@{editors=@(@{projectPath=$project;connected=$true;ready=$true;pipelineInstalled=$true;port=1234})}} | ConvertTo-Json -Depth 6;exit 0
 }
 default { throw 'Mock refuses unsupported command' }
}
