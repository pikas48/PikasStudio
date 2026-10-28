#requires -Version 5.1
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference='Stop'
if([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT){throw 'Use the actual Windows verification environment.'}
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$file=(Resolve-Path -LiteralPath $Path).Path
Import-Module (Join-Path $PSHOME 'Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1') -ErrorAction Stop
$signature=Get-AuthenticodeSignature -LiteralPath $file
$algorithm=[Security.Cryptography.SHA256]::Create();$stream=[IO.File]::OpenRead($file)
try{$sha256=([BitConverter]::ToString($algorithm.ComputeHash($stream))).Replace('-','').ToLowerInvariant()}finally{$stream.Dispose();$algorithm.Dispose()}
[ordered]@{
 schema_version=1;type='windows-authenticode';path=$file
 file_sha256=$sha256
 checked_at=[DateTime]::UtcNow.ToString('o');tool='Get-AuthenticodeSignature'
 status=$signature.Status.ToString();signature_type=$signature.SignatureType.ToString()
 signer_thumbprint=$(if($signature.SignerCertificate){$signature.SignerCertificate.Thumbprint.ToLowerInvariant()}else{$null})
 timestamped=[bool]$signature.TimeStamperCertificate
} | ConvertTo-Json
