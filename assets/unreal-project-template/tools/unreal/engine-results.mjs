import fs from 'node:fs';
import path from 'node:path';
import {boundedPath, fileHash} from './project-facts.mjs';
import {need, list, text} from './contract.mjs';
import {assertWin64} from './pe-payload.mjs';

export function matchesSnapshotTool(snapshot,action,tool) {
  if(!snapshot.inputs_complete)return true;
  if(!tool||!Array.isArray(tool.prefix))return false;
  const label='@tool/'+action+'/';
  const inputs=new Map(snapshot.files.filter(file=>file.path.startsWith(label)).map(file=>[file.path,file.sha256]));
  const hashes=[tool.executable_sha256,...tool.prefix.map(file=>file?.sha256)];
  return hashes.length===inputs.size&&hashes.every((hash,index)=>typeof hash==='string'&&hash===inputs.get(label+index));
}

// Epic Automation JSON, not NUnit/XML or a successful process exit alone.
export function automationResults(report, expected) {
  list(expected,'Required Automation tests');list(report?.tests,'Actual Automation tests');
  list(report.devices,'Actual Automation devices');
  const names=report.tests.map(test=>test.fullTestPath);
  need(names.every(name=>typeof name==='string'&&name.trim())&&new Set(names).size===names.length,'Automation test identities are missing or duplicated');
  const checks=report.tests.map(test=>{
    const errors=Number(test.errors), warnings=Number(test.warnings);
    const validCounts=Number.isInteger(errors)&&errors>=0&&Number.isInteger(warnings)&&warnings>=0;
    const errorEvent=test.entries?.some(entry=>entry.event?.type==='Error');
    return {id:test.fullTestPath,result:test.state==='Success'&&validCounts&&errors===0&&!errorEvent?'passed':'failed',observation:'Unreal state='+test.state+', errors='+test.errors+', warnings='+test.warnings};
  });
  const deviceIds=new Set(report.devices.map(device=>device.instance));
  const environmentOkay=report.devices.every(device=>device.platform==='WindowsEditor'&&typeof device.instance==='string'&&device.instance)&&report.tests.every(test=>Array.isArray(test.deviceInstance)&&test.deviceInstance.length&&test.deviceInstance.every(device=>deviceIds.has(device)));
  checks.push({id:'automation-environment',result:environmentOkay?'passed':'failed',observation:'Verified the actual report identifies WindowsEditor devices and test participants'});
  for(const name of expected)if(!names.includes(name))checks.push({id:name,result:'blocked',observation:'Required test is absent from the actual Unreal report'});
  const counters=['succeeded','succeededWithWarnings','failed','notRun','inProcess'];
  const valid=counters.every(key=>Number.isInteger(report[key])&&report[key]>=0);
  const successful=report.tests.filter(test=>test.state==='Success'&&test.errors===0), warningTests=successful.filter(test=>test.warnings>0);
  const countersOkay=valid&&report.failed===0&&report.notRun===0&&report.inProcess===0&&report.succeeded===successful.length-warningTests.length&&report.succeededWithWarnings===warningTests.length&&report.succeeded+report.succeededWithWarnings===report.tests.length;
  checks.push({id:'automation-completeness',result:countersOkay?'passed':'failed',observation:'Validated actual Unreal totals, terminal states and exact required test names'});
  return {ok:checks.every(check=>check.result==='passed'),checks};
}
export function receiptLocation(root,engineRoot,locator) {
  need(locator&&['project','engine'].includes(locator.scope),'Choose a project or selected-engine target receipt');
  text(locator.path,'Actual target receipt path');need(locator.path.toLowerCase().endsWith('.target'),'Use the actual UBT .target receipt');
  return boundedPath(locator.scope==='project'?root:engineRoot,locator.path);
}
function productFile(root,engineRoot,value) {
  text(value,'Build product path');
  const expanded=value.replaceAll('$(ProjectDir)',root).replaceAll('$(EngineDir)',path.join(engineRoot,'Engine')).replaceAll('\\',path.sep);
  need(!expanded.includes('$('),'Unresolved build-product variable');
  const absolute=path.resolve(root,expanded);
  for(const base of [root,engineRoot]){
    const relative=path.relative(base,absolute).replaceAll('\\','/');
    if(relative&&!relative.startsWith('../')&&relative!=='..'&&!path.isAbsolute(relative))return boundedPath(base,relative);
  }
  throw Error('Build product is outside reviewed project/engine inputs');
}
export function targetResults(root,engineRoot,raw,expected,inventory=null) {
  need(raw&&raw.TargetName===expected.name&&raw.Platform==='Win64'&&raw.Configuration===expected.configuration&&raw.TargetType===expected.type,'Actual UBT target receipt differs from requested target/type/configuration');
  const selected=JSON.parse(fs.readFileSync(boundedPath(engineRoot,'Engine/Build/Build.version'),'utf8').replace(/^\uFEFF/,''));
  need(raw.Version&&['MajorVersion','MinorVersion','PatchVersion'].every(key=>raw.Version[key]===selected[key]),'Actual target receipt was produced for a different or unknown engine version');
  list(raw.BuildProducts,'Actual target build products');
  const runtime=raw.BuildProducts.filter(product=>['Executable','DynamicLibrary'].includes(product.Type));
  need(runtime.some(product=>product.Type==='Executable'),'Target receipt contains no executable');
  const products=runtime.map(product=>{
    const file=productFile(root,engineRoot,product.Path);need(fs.statSync(file).isFile(),'Missing actual build product');assertWin64(file,{executable:product.Type==='Executable'});
    const sha256=fileHash(file),name=path.basename(file).toLowerCase();
    const extension=path.extname(file).toLowerCase(),staged=inventory?.files.filter(entry=>path.posix.extname(entry.path).toLowerCase()===extension&&entry.sha256===sha256)||[];
    if(inventory)need(staged.length,'Actual target runtime product is absent or changed in the package: '+name);
    return {name,type:product.Type,sha256,staged_paths:staged.map(entry=>entry.path)};
  });
  return {target:{name:raw.TargetName,platform:raw.Platform,configuration:raw.Configuration,type:raw.TargetType},products};
}
export function playerFolder(archiveFolder,products,explicit){
  if(explicit){need(typeof explicit==='string'&&explicit&&!explicit.includes('\\')&&!explicit.split('/').some(part=>!part||part==='.'||part==='..')&&!explicit.includes(':'),'Use an actual relative player subfolder');return archiveFolder+'/'+explicit;}
  const folders=new Set();
  for(const product of products.filter(product=>product.type==='Executable'))for(const file of product.staged_paths){
    const index=file.lastIndexOf('/Binaries/Win64/');
    const folder=index>=0?path.posix.dirname(file.slice(0,index)):path.posix.dirname(file);
    need(folder===archiveFolder||folder.startsWith(archiveFolder+'/'),'Actual staged player escaped the archive');folders.add(folder);
  }
  need(folders.size===1,'Actual player root is ambiguous; record its verified package_subfolder');return [...folders][0];
}
