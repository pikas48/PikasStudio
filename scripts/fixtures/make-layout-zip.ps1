#requires -Version 7.2
# Rebuild tiny SIMULATED test archives; never a real delivery operation.
param(
 [Parameter(Mandatory)][string]$ProjectPath,
 [Parameter(Mandatory)][string]$Archive,
 [Parameter(Mandatory)][string]$Output,
 [Parameter(Mandatory)][string]$EntryPoint,
 [ValidateSet('file-directory','file-descendant','directory-data','trailing-dot','trailing-space','reserved-name','invalid-name','superscript-device','overlong-name','empty-directory')][string]$Mode,
 [switch]$DirectoryFirst,
 [string]$ExtractTo=''
)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath($ProjectPath)
if(-not ($root -match '[\\/](?:codex-studio-test-|pikas-unreal-studio-)[^\\/]+(?:[\\/]Game)?$')){throw 'Use disposable SIMULATED project fixtures only.'}
foreach($file in @($Archive,$Output)){
 if(-not ([IO.Path]::GetFullPath($file)).StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Archive paths must stay inside the test fixture.'}
}
if($ExtractTo -and -not ([IO.Path]::GetFullPath($ExtractTo)).StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Extraction must stay inside the test fixture.'}
$entries=@();$source=[IO.Compression.ZipFile]::OpenRead($Archive)
try {
 foreach($entry in $source.Entries){
  $inputStream=$entry.Open();$buffer=[IO.MemoryStream]::new()
  try{$inputStream.CopyTo($buffer);$entries+=@{name=$entry.FullName;bytes=$buffer.ToArray()}}finally{$inputStream.Dispose();$buffer.Dispose()}
 }
}finally{$source.Dispose()}
$folder=switch($Mode){'file-directory'{$EntryPoint.ToUpperInvariant()+'/'};'file-descendant'{$EntryPoint.ToUpperInvariant()+'/SIMULATED-child/'};'directory-data'{'SIMULATED-directory-data/'};'trailing-dot'{$EntryPoint.ToUpperInvariant()+'./SIMULATED-child/'};'trailing-space'{$EntryPoint.ToUpperInvariant()+' /SIMULATED-child/'};'reserved-name'{'NUL/SIMULATED-child/'};'invalid-name'{'Bad?/SIMULATED-child/'};'superscript-device'{"COM$([char]0x00b9)/SIMULATED-child/"};'empty-directory'{'.SIMULATED-empty/nested/'}}
$directory=@{name=$folder;bytes=[byte[]]@()}
if($Mode -eq 'overlong-name'){$directory.name=('x'*256)+'/SIMULATED-child/'}
if($Mode -eq 'directory-data'){$directory.bytes=[Text.Encoding]::UTF8.GetBytes('SIMULATED unexpected directory data')}
if($DirectoryFirst){$entries=@($directory)+$entries}else{$entries+=@($directory)}
$stream=[IO.File]::Open($Output,[IO.FileMode]::CreateNew)
try{
 $zip=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create,$true)
 try{foreach($item in $entries){$entry=$zip.CreateEntry($item.name);$entryStream=$entry.Open();try{$entryStream.Write($item.bytes,0,$item.bytes.Length)}finally{$entryStream.Dispose()}}}finally{$zip.Dispose()}
}finally{$stream.Dispose()}
if($ExtractTo){[IO.Compression.ZipFile]::ExtractToDirectory($Output,$ExtractTo)}
