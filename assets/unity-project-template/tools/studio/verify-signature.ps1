#requires -Version 7.2
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference='Stop'
if (-not $IsWindows) { throw 'Authenticode verification needs the actual Windows release PC.' }
$file=(Resolve-Path -LiteralPath $Path).Path
$signature=Get-AuthenticodeSignature -LiteralPath $file
[ordered]@{
 schema_version=1; type='windows-authenticode'; path=$file
 file_sha256=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
 checked_at=[DateTime]::UtcNow.ToString('o'); tool='Get-AuthenticodeSignature'
 status=$signature.Status.ToString(); signature_type=$signature.SignatureType.ToString()
 signer_thumbprint=$(if($signature.SignerCertificate){$signature.SignerCertificate.Thumbprint.ToLowerInvariant()}else{$null})
 timestamped=[bool]$signature.TimeStamperCertificate
} | ConvertTo-Json
