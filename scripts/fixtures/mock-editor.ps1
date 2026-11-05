#requires -Version 7.2
# SIMULATED Unity launcher. Only for scripts/test-studio.mjs disposable fixtures.
$ErrorActionPreference='Stop'
function Arg([string]$Name) { $index=[Array]::IndexOf($argsFromCaller,$Name);if ($index -ge 0 -and $index+1 -lt $argsFromCaller.Count) { return $argsFromCaller[$index+1] };return $null }
$argsFromCaller=@($args)
$root=Arg '-projectPath'
if (-not (Split-Path -Leaf $root).StartsWith('codex-studio-test-')) { throw 'Mock may only operate on generated studio-test fixtures.' }
$log=Arg '-logFile';if ($log) { [IO.Directory]::CreateDirectory((Split-Path -Parent $log)) | Out-Null;[IO.File]::WriteAllText($log,'SIMULATED Editor invocation, not actual Unity.') }
if ($argsFromCaller -contains '-runTests') {
 $xml=Arg '-testResults'
 $body=if ($env:STUDIO_MOCK_ZERO_TESTS) {'<test-run total="0" passed="0" failed="0" result="Passed"></test-run>'} else {'<test-run total="1" passed="1" failed="0" result="Passed"><test-case name="SIMULATED" result="Passed" /></test-run>'}
 [IO.File]::WriteAllText($xml,$body);exit 0
}
$method=Arg '-executeMethod'
if ($method -eq 'CodexGameStudio.Editor.StudioBuild.Prepare') {
 [IO.File]::WriteAllText((Join-Path $root 'Assets/mock-import.meta'),'SIMULATED IMPORT GUID')
 $exportPath=Arg '-studioPackageReport'
 if ($exportPath) {
  $manifest=Get-Content -Raw -LiteralPath (Join-Path $root 'Packages/manifest.json') | ConvertFrom-Json -AsHashtable
  $lockPath=Join-Path $root 'Packages/packages-lock.json'
  $locked=if(Test-Path -LiteralPath $lockPath){(Get-Content -Raw -LiteralPath $lockPath | ConvertFrom-Json -AsHashtable).dependencies}else{@{}}
  $packages=@()
  foreach ($id in @($manifest.dependencies.Keys)) {
   $version=$manifest.dependencies[$id]
   $resolved=Join-Path $root "Library/PackageCache/$id@$version"
   [IO.Directory]::CreateDirectory($resolved) | Out-Null
   $actual=Join-Path $resolved 'package.json'
   if (-not (Test-Path -LiteralPath $actual)) { @{name=$id;version=$version;SIMULATED=$true} | ConvertTo-Json | Set-Content -LiteralPath $actual }
   $metadata=Join-Path (Split-Path -Parent $exportPath) "package-metadata/$id/package.json"
   [IO.Directory]::CreateDirectory((Split-Path -Parent $metadata)) | Out-Null
   Copy-Item -LiteralPath $actual -Destination $metadata
   $packages+=@{name=$id;version=$version;source='registry';git_hash=$null;resolved_path=$resolved;metadata=[IO.Path]::GetRelativePath($root,$metadata).Replace('\','/');metadata_sha256=(Get-FileHash -LiteralPath $metadata -Algorithm SHA256).Hash.ToLowerInvariant()}
  }
  @{schema_version=1;type='unity-package-export';editor_version='6000.fixture';captured_at=[DateTime]::UtcNow.ToString('o');manifest_sha256=(Get-FileHash -LiteralPath (Join-Path $root 'Packages/manifest.json') -Algorithm SHA256).Hash.ToLowerInvariant();lock_sha256=$(if(Test-Path -LiteralPath $lockPath){(Get-FileHash -LiteralPath $lockPath -Algorithm SHA256).Hash.ToLowerInvariant()}else{$null});packages=$packages} | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $exportPath
 }
 @{result='Succeeded';editor_version='6000.fixture'} | ConvertTo-Json | Set-Content -LiteralPath (Arg '-studioPrepareReport');exit 0
}
if ($method -ne 'CodexGameStudio.Editor.StudioBuild.Perform') { throw 'Unsupported mock operation' }
$output=Arg '-studioOutput';[IO.Directory]::CreateDirectory((Split-Path -Parent $output)) | Out-Null
# Structural x64 PE fixture only; never a real executable.
$image=[byte[]]::new(1024)
[Text.Encoding]::ASCII.GetBytes('MZ').CopyTo($image,0)
[BitConverter]::GetBytes([int]128).CopyTo($image,60)
([byte[]]@(80,69,0,0)).CopyTo($image,128)
[BitConverter]::GetBytes([uint16]0x8664).CopyTo($image,132)
[BitConverter]::GetBytes([uint16]1).CopyTo($image,134)
[BitConverter]::GetBytes([uint16]240).CopyTo($image,148)
[BitConverter]::GetBytes([uint16]2).CopyTo($image,150)
[BitConverter]::GetBytes([uint16]0x20b).CopyTo($image,152)
[BitConverter]::GetBytes([int]16).CopyTo($image,260)
[BitConverter]::GetBytes([int]512).CopyTo($image,408)
[BitConverter]::GetBytes([int]512).CopyTo($image,412)
[Text.Encoding]::ASCII.GetBytes('SIMULATED PE SHAPE - NOT A RUNNABLE GAME').CopyTo($image,512)
[IO.File]::WriteAllBytes($output,$image)
[IO.File]::WriteAllText((Join-Path (Split-Path -Parent $output) 'UnityPlayer.dll'),'SIMULATED COMPANION')
$configuration=if ($argsFromCaller -contains '-studioPrototypeScene') {'prototype'} elseif ($argsFromCaller -contains '-studioDevelopment') {'development'} else {'release'}
@{schema_version=1;type='build';target=(Arg '-studioTarget');source_hash=(Arg '-studioSourceHash');result='Succeeded';errors=0;configuration=$configuration;editor_version=$(if($env:STUDIO_MOCK_WRONG_EDITOR){'6000.SIMULATED-OTHER'}else{'6000.fixture'});scripting_backend=$(if($env:STUDIO_MOCK_WRONG_BACKEND){'IL2CPP'}else{Arg '-studioExpectedBackend'});architecture='x64';build_plan_hash=(Arg '-studioBuildPlanHash');asset_dependencies=@();plugin_dependencies=@();scenes=@('Assets/_Game/Main.unity');output=(Arg '-studioRelativeOutput');build_started_at=[DateTime]::UtcNow.ToString('o');built_at=[DateTime]::UtcNow.ToString('o')} | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Arg '-studioReport')
