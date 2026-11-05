import fs from 'node:fs';
import {validUtc} from './utc.mjs';
import path from 'node:path';
import {inspectFile} from './inspect.mjs';
import {separateInstallation} from './paths.mjs';
import {payloadFiles} from './payload-files.mjs';
const safe=relative=>typeof relative==='string'&&!!relative&&!relative.includes('\\')&&!relative.includes(':')&&!relative.startsWith('/')&&!relative.split('/').some(part=>!part||part==='.'||part==='..');
const absoluteWindows=value=>typeof value==='string'&&/^(?:[a-z]:[\\/]|\\\\[^\\/]+[\\/][^\\/]+)/i.test(value)&&path.win32.isAbsolute(value);
export function validateDelivery(root,receipt,report,ctx,requireArtifact,fail){
 if(ctx.fresh&&receipt.kind==='distribution-verification'){
  const state=ctx.read(ctx.inside(root,'production/studio-state.json')),delivery=report.delivery;
  if(!delivery||!state.profile.storefronts.includes(delivery.channel)||['release_id','download_identity'].some(key=>typeof delivery[key]!=='string'||!delivery[key].trim())||!validUtc(delivery.delivered_at))fail('customer delivery must identify the selected channel, actual release/download and delivery time');
  if(!requireArtifact(delivery?.receipt))fail('customer delivery needs a hashed download/store receipt, with secrets removed');
  else {
   const downloaded=ctx.read(ctx.inside(root,delivery.receipt));
   if(downloaded.schema_version!==1||downloaded.type!=='customer-delivery'||downloaded.build_id!==receipt.build_id||['channel','release_id','download_identity'].some(key=>downloaded[key]!==delivery[key])||downloaded.downloaded_at!==delivery.delivered_at||downloaded.downloaded_sha256!==report.tested_sha256)fail('download/store receipt identity does not match the actual tested delivery');
  }
  const authorization=publicationAuthorization(state);
  if(!authorization||Date.parse(delivery?.delivered_at)<Date.parse(authorization.recorded_at)||Date.parse(report.observed_at)<Date.parse(delivery?.delivered_at))fail('customer delivery must follow explicit publication authorization for this candidate and channel');
 }
 const build=ctx.read(ctx.inside(root,'production/evidence/'+receipt.build_id+'.json'));
 const built=ctx.read(ctx.inside(root,build.details.report));
 // Legacy records remain historical; fresh gates require actual package inventory.
 if(!ctx.fresh&&!report.package_manifest){
  for(const file of built.files||[]){const payload=report.payload_files?.find(p=>p.build_path===file),expected=build.artifacts.find(p=>p.path===file)?.sha256;if(!payload||!requireArtifact(payload.installed_path)||ctx.hash(ctx.inside(root,payload.installed_path))!==expected)fail('historical installed payload differs from candidate: '+file);}
  return;
 }
 if(!requireArtifact(report.package_manifest))return;
 const manifest=ctx.read(ctx.inside(root,report.package_manifest));
 if(manifest.schema_version!==1||manifest.type!=='windows-package'||manifest.build_id!==receipt.build_id||manifest.target!==receipt.target||manifest.source_hash!==receipt.source_hash||!['zip','directory'].includes(manifest.format))fail('package manifest identity or format is wrong');
 const prefix=path.posix.dirname(built.output)+'/',expected=new Map();
 for(const file of built.files||[]){if(!file.startsWith(prefix))fail('candidate files are outside its player folder');const relative=file.slice(prefix.length);if(!safe(relative)||expected.has(relative.toLowerCase()))fail('invalid/duplicate candidate layout');expected.set(relative.toLowerCase(),{path:relative,sha256:build.artifacts.find(p=>p.path===file)?.sha256});}
 const compare=(files,label)=>{
  if(!Array.isArray(files)||files.length!==expected.size){fail(label+' file count differs from candidate');return;}
  const seen=new Set();for(const file of files){if(!safe(file.path)||seen.has(file.path.toLowerCase())){fail(label+' has unsafe/duplicate paths');continue;}seen.add(file.path.toLowerCase());const entry=expected.get(file.path.toLowerCase());if(!entry||file.sha256!==entry.sha256)fail(label+' payload differs from candidate: '+file.path);}
 };
 compare(manifest.files,'package manifest');
 if(manifest.format==='zip'){
  if(manifest.artifact!==report.tested_artifact||!requireArtifact(manifest.artifact))fail('tested archive differs from package manifest');
  else compare(inspectFile('zip',ctx.inside(root,manifest.artifact),ctx.hash(ctx.inside(root,manifest.artifact))).files,'actual archive');
 }else{
  if(report.tested_artifact!==report.package_manifest)fail('directory delivery must identify its hashed manifest');
  compare(payloadFiles(ctx.inside(root,manifest.directory),ctx.hash),'actual directory');
 }
 const installation=report.installation;
 if(!installation||!absoluteWindows(installation.root)||!absoluteWindows(installation.launched_executable)||typeof installation.user_data_identity!=='string'||!installation.user_data_identity.trim()){fail('record actual absolute Windows installation/executable paths and isolated user data');return;}
 const installedRoot=path.win32.normalize(installation.root).replace(/[\\/]+$/,'').toLowerCase();
 const candidateRoot=path.win32.normalize(ctx.inside(root,path.posix.dirname(built.output))).toLowerCase();
 const within=(a,b)=>a===b||a.startsWith(b+'\\');
 if(within(installedRoot,candidateRoot)||within(candidateRoot,installedRoot))fail('installation must be separate from candidate output');
 const exeRelative=built.output.slice(prefix.length);
 if(path.win32.normalize(installation.launched_executable).toLowerCase()!==path.win32.join(installedRoot,exeRelative).toLowerCase())fail('launched executable does not preserve installed candidate layout');
 if(!requireArtifact(installation.inventory))return;
 const inventory=ctx.read(ctx.inside(root,installation.inventory));
 if(ctx.fresh&&(inventory.build_id!==receipt.build_id||inventory.target!==receipt.target||inventory.source_hash!==receipt.source_hash))fail('Installation inventory must identify the exact inspected build/target/source');
 if(inventory.schema_version!==1||inventory.type!=='windows-installation'||path.win32.normalize(inventory.root||'').replace(/[\\/]+$/,'').toLowerCase()!==installedRoot)fail('installed inventory identity differs');
 if(ctx.fresh){
  const inspected=Date.parse(inventory.recorded_at),started=Date.parse(report.started_at),observed=Date.parse(report.observed_at),builtAt=Date.parse(built.built_at||build.recorded_at);
  if(!validUtc(inventory.recorded_at)||inspected>observed+2000||inspected>started+2000||inspected+2000<builtAt||inspected>Date.parse(receipt.recorded_at)+2000)fail('Installation inspection time must cover the actual player observation and candidate');
  if(!absoluteWindows(inventory.physical_root)||!absoluteWindows(inventory.candidate_physical_root))fail('Repeat installation inspection to retain both physical directory identities');
  else {
   const normalize=value=>path.win32.normalize(value).replace(/[\\/]+$/,'').toLowerCase();
   const physicalRoot=normalize(inventory.physical_root),physicalCandidate=normalize(inventory.candidate_physical_root);
   if(physicalRoot!==installedRoot)fail('installation root must be the inspected physical directory');
   if(within(physicalRoot,physicalCandidate)||within(physicalCandidate,physicalRoot))fail('installation physical directory overlaps candidate output');
   // Retained snapshots remain portable when the external installation is gone.
   // If it still exists here, reject aliases introduced since the observation.
   if(process.platform==='win32'&&fs.existsSync(installation.root)){
    const actual=separateInstallation(ctx.inside(root,path.posix.dirname(built.output)),installation.root);
    if(normalize(actual.installedRoot)!==physicalRoot)fail('installation physical directory changed; repeat inspection');
    compare(payloadFiles(actual.installedRoot,ctx.hash),'current installed inventory');
   }
  }
 }
 compare(inventory.files,'installed inventory');
}
export function publicationIdentity(state){return 'candidate approval: '+JSON.stringify({builds:Object.entries(state.candidate_builds).sort(([a],[b])=>a.localeCompare(b)),requirements:state.requirements_baseline?.sha256||null,channels:[...state.profile.storefronts].sort()});}
export function publicationAuthorization(state){
 if(!['launch','live','complete'].includes(state.stage))return null;
 const identity=publicationIdentity(state),approvals=['release-candidate','ship-ready'].map(gate=>{
  const record=state.gates[gate];
  if(record?.status!=='passed')return -1;
  return state.decisions.findIndex(decision=>decision.id===record.approval&&decision.kind==='approval'&&decision.gate===gate&&decision.scope===identity);
 });
 if(approvals.some(index=>index<0))return null;
 // Protected decision order, not clock precision, binds permission to this release cycle.
 const after=Math.max(...approvals),index=state.decisions.findLastIndex((decision,i)=>i>after&&decision.kind==='approval'&&decision.gate==='launch'&&decision.scope==='publication'&&decision.criterion===identity);
 return index<0?null:state.decisions[index];
}
// Support is project-level work, but it must describe the release that actually
// launched, not an unrelated pre-release plan or an earlier publication cycle.
export function supportRelease(state){
 const authorization=publicationAuthorization(state),gate=state.gates.launch;
 if(!authorization||gate?.status!=='passed')return null;
 const publicationIndex=state.decisions.findIndex(decision=>decision.id===authorization.id),launchIndex=state.decisions.findIndex(decision=>decision.id===gate.approval&&decision.kind==='approval'&&decision.gate==='launch'&&decision.scope===publicationIdentity(state));
 if(launchIndex<=publicationIndex)return null;
 return {authorization_id:authorization.id,launch_approval:gate.approval,identity:publicationIdentity(state)};
}
