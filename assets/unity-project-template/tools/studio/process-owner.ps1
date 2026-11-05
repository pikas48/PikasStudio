#requires -Version 5.1
param([Parameter(Mandatory)][int]$ProcessId)
$ErrorActionPreference='Stop'
try{$entry=[Diagnostics.Process]::GetProcessById($ProcessId)}catch [ArgumentException]{Write-Output '{"exists":false}';return}
try{@{exists=$true;created_at=$entry.StartTime.ToUniversalTime().ToString('o')} | ConvertTo-Json -Compress}finally{$entry.Dispose()}
