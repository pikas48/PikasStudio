#requires -Version 7.2
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference='Stop'
$settings=[Xml.XmlReaderSettings]::new()
$settings.DtdProcessing=[Xml.DtdProcessing]::Prohibit
$settings.XmlResolver=$null
$reader=[Xml.XmlReader]::Create((Resolve-Path -LiteralPath $Path).Path,$settings)
try { $doc=[Xml.XmlDocument]::new();$doc.XmlResolver=$null;$doc.Load($reader) } finally { $reader.Dispose() }
$summary=$doc.DocumentElement
if ($summary.Name -ne 'test-run') { throw 'Expected NUnit test-run XML' }
$counts=@{}
foreach ($key in @('total','passed','failed')) {
 $value=0
 if (-not [int]::TryParse($summary.GetAttribute($key),[ref]$value) -or $value -lt 0) { throw "Invalid $key count" }
 $counts[$key]=$value
}
$cases=@($doc.SelectNodes('//test-case'))
$actualPassed=@($cases | Where-Object { $_.GetAttribute('result') -eq 'Passed' }).Count
$actualFailed=@($cases | Where-Object { $_.GetAttribute('result') -in @('Failed','Error','Cancelled') }).Count
if ($cases.Count -ne $counts.total -or $actualPassed -ne $counts.passed -or $actualFailed -ne $counts.failed) { throw 'Summary contradicts test case results' }
if ($cases | Where-Object { $_.GetAttribute('result') -notin @('Passed','Skipped','Inconclusive','Failed','Error','Cancelled') }) { throw 'Unknown test case result' }
@{total=$counts.total;passed=$counts.passed;failed=$counts.failed;result=$summary.GetAttribute('result');passed_cases=@($cases | Where-Object { $_.GetAttribute('result') -eq 'Passed' } | ForEach-Object { if ($_.GetAttribute('fullname')) { $_.GetAttribute('fullname') } else { $_.GetAttribute('name') } })} | ConvertTo-Json -Depth 5 -Compress
