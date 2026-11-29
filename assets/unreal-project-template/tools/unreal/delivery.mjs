import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {boundedPath,captureSource} from './project-facts.mjs';
import {rootOf,readJson,freshJson,prepareParent,id,now,artifact,verifyArtifacts,transaction} from './records.mjs';
import {need,definitionHash} from './contract.mjs';
import {checkedState,currentCandidate} from './studio-core.mjs';
import {inventory,sameFiles,separateRoots,inspectLocal,overlap,localHostId} from './player-inventory.mjs';

const script=path.join(path.dirname(fileURLToPath(import.meta.url)),'archive.ps1');
function archive(action,file,{source,maxBytes}={}){
  const args=['-NoProfile','-NonInteractive','-File',script,'-Action',action,'-Archive',file];
  if(source)args.push('-Source',source);if(maxBytes!==undefined)args.push('-MaximumBytes',String(maxBytes));
  return JSON.parse(execFileSync(process.platform==='win32'?'pwsh.exe':'pwsh',args,{encoding:'utf8',windowsHide:true,timeout:1800000,maxBuffer:128*1024*1024}).replace(/^\uFEFF/,''));
}
export function deliveryFacts(root,state,deliveryId=state.delivery){
  const indexed=state.deliveries?.[deliveryId];need(indexed,'Select an actual retained delivery');verifyArtifacts(root,[indexed]);const manifest=readJson(root,indexed.path);
  if(state.plan.profile.signing)need(manifest.entry_point===currentCandidate(root,state,{shipping:true}).report.details.entry_point,'Delivery must retain the approved signed launch entry point');
  need(manifest.build_id===state.candidate&&manifest.definition_hash===definitionHash(state.plan,'build'),'Delivery belongs to another candidate/requirements');
  const source=boundedPath(root,manifest.source_folder),current=inventory(source);sameFiles(current,manifest.files);
  if(manifest.format==='zip'){
    need(artifact(root,manifest.artifact).sha256===manifest.artifact_sha256,'Delivery archive bytes changed');
    const expanded=archive('inspect',boundedPath(root,manifest.artifact),{maxBytes:manifest.files.reduce((sum,file)=>sum+file.size,0)});sameFiles(expanded.files,manifest.files);
  }else sameFiles(inventory(boundedPath(root,manifest.directory)),manifest.files);
  return manifest;
}
export function createDelivery(start,{engineRoot,format='zip',out}={}){
  const root=rootOf(start),state=checkedState(root),candidate=currentCandidate(root,state,{shipping:true});
  const snapshot=captureSource(root,{engineRoot});need(snapshot.source_hash===candidate.source_hash,'Rebuild the changed source before delivery');
  need(['zip','directory'].includes(format),'Use ZIP or a complete delivery directory');
  const raw=candidate.retained_artifacts.find(entry=>entry.original_path===candidate.report.details.inventory),packageInventory=readJson(root,raw.path),source=boundedPath(root,packageInventory.folder);
  const deliveryId=id('delivery'),relative=out||'Builds/'+deliveryId;need(relative.startsWith('Builds/'),'Use a fresh bounded Builds delivery');const destination=boundedPath(root,relative);
  need(!fs.existsSync(destination),'Delivery output must be fresh');
  const relation=path.relative(source,destination);need(relation&&(relation==='..'||relation.startsWith('..'+path.sep)||path.isAbsolute(relation)),'Delivery must be outside the candidate before any output is written');
  prepareParent(root,relative);fs.mkdirSync(destination,{recursive:false});
  // Compare real filesystem roots, including ancestor aliases.
  separateRoots(source,destination);
  const files=inventory(source),manifest={schema_version:1,type:'unreal-delivery',id:deliveryId,build_id:candidate.id,requirements_hash:state.plan_hash,definition_hash:candidate.definition_hash,source_hash:snapshot.source_hash,source_folder:packageInventory.folder,host_id:localHostId(),candidate_physical_root:fs.realpathSync.native(source),delivery_physical_root:fs.realpathSync.native(destination),format,files,...(state.plan.profile.signing?{entry_point:candidate.report.details.entry_point}:{}),created_at:now()};
  if(format==='zip'){manifest.artifact=relative+'/Game.zip';archive('create',boundedPath(root,manifest.artifact),{source});manifest.artifact_sha256=artifact(root,manifest.artifact).sha256;const expanded=archive('inspect',boundedPath(root,manifest.artifact),{maxBytes:files.reduce((sum,file)=>sum+file.size,0)});sameFiles(expanded.files,files);}
  else{manifest.directory=relative+'/player';fs.cpSync(source,boundedPath(root,manifest.directory),{recursive:true,errorOnExist:true,force:false});sameFiles(inventory(boundedPath(root,manifest.directory)),files);}
  sameFiles(inventory(source),files);need(captureSource(root,{engineRoot}).source_hash===snapshot.source_hash,'Source changed while delivery was prepared');
  const retained='production/runs/'+deliveryId+'/delivery.json';freshJson(root,retained,manifest);
  transaction(root,'create-delivery',{delivery_id:deliveryId},current=>{need(current.candidate===candidate.id&&current.plan_hash===state.plan_hash,'Candidate/requirements changed during packaging');current.deliveries??={};current.deliveries[deliveryId]=artifact(root,retained);});
  return {ok:true,delivery_id:deliveryId,manifest:retained,artifact:manifest.artifact??manifest.directory,note:'Payload verified; installation, prerequisites and actual play remain separate checks'};
}
export function selectDelivery(start,deliveryId){
  const root=rootOf(start);
  return transaction(root,'select-delivery',{delivery_id:deliveryId},state=>{
    deliveryFacts(root,state,deliveryId);if(state.delivery===deliveryId)return {ok:true,unchanged:true};need(state.stage!=='complete','Reopen the completed workflow with approval before replacing its delivery');state.delivery=deliveryId;state.publication=null;for(const gate of ['ship-ready','launch','live'])delete state.approvals[gate];return {ok:true,delivery_id:deliveryId};
  });
}
export function inspectInstallation(start,{install,source,entryPoint,environmentId,userData}={}){
  const root=rootOf(start),state=checkedState(root),manifest=deliveryFacts(root,state);
  const raw=inspectLocal({manifest,artifact:boundedPath(root,manifest.artifact??manifest.directory),install,source:source||boundedPath(root,manifest.source_folder),entryPoint,environmentId,userData});
  validateInstallation(root,state,raw,manifest);
  const relative='production/runs/'+id('installation')+'/inventory.json';freshJson(root,relative,raw);return {ok:true,inventory:relative,installation:raw,note:raw.note};
}
export function validateInstallation(root,state,value,verifiedManifest){
  const manifest=verifiedManifest||deliveryFacts(root,state);
  if(state.plan.profile.signing){const entry=currentCandidate(root,state,{shipping:true}).report.details.entry_point;need(entry&&manifest.entry_point===entry&&value?.entry_point===entry,'Installation must launch the approved signed entry point');}
  need(value&&value.type==='unreal-installation'&&value.delivery_id===manifest.id&&value.build_id===manifest.build_id&&value.artifact_sha256===(manifest.artifact_sha256??null),'Installation inventory belongs to another exact delivery');sameFiles(value.files,manifest.files);need(Array.isArray(value.source_files),'Repeat standalone inspection to retain the actual source payload identity');sameFiles(value.source_files,manifest.files);
  need(typeof value.physical_root==='string'&&path.isAbsolute(value.physical_root)&&typeof value.candidate_physical_root==='string'&&path.isAbsolute(value.candidate_physical_root),'Actual captured physical installation/source roots are required');
  need(manifest.candidate_physical_root&&manifest.delivery_physical_root,'Repackage to retain source/delivery provenance');
  need(value.host_id===undefined||/^[a-f0-9]{64}$/.test(value.host_id),'Invalid installation host identity');
  const sameOrigin=!value.host_id||!manifest.host_id||value.host_id===manifest.host_id;
  if(sameOrigin)need(![manifest.candidate_physical_root,manifest.delivery_physical_root].some(source=>overlap(source,value.physical_root)),'Installation overlaps the captured candidate/delivery source');
  need(!overlap(value.physical_root,value.candidate_physical_root),'Captured installation overlaps its source');
  if(value.host_id&&manifest.format==='directory'){
    need(typeof value.artifact_physical_root==='string'&&path.isAbsolute(value.artifact_physical_root),'Actual captured delivery directory is required');
    need(!overlap(value.physical_root,value.artifact_physical_root),'Captured installation overlaps its delivery directory');
  }
  if(!value.host_id||value.host_id===localHostId()){
    if(value.requested_install_root&&fs.existsSync(value.requested_install_root))need(fs.realpathSync.native(value.requested_install_root)===value.physical_root,'Installation ancestor alias changed after inspection');
    if(fs.existsSync(value.physical_root)){
      need(fs.realpathSync.native(value.physical_root)===value.physical_root,'Current installation alias differs from captured physical root');
      sameFiles(inventory(value.physical_root),manifest.files);
      separateRoots(boundedPath(root,manifest.source_folder),value.physical_root);
      if(manifest.format==='directory')separateRoots(boundedPath(root,manifest.directory),value.physical_root);
    }
  }
  need(value.files.some(file=>file.path===value.entry_point&&/\.exe$/i.test(file.path)),'Recorded launch executable is not in the actual installed payload');
  return true;
}
export function main(argv){
  const [command,...args]=argv,options={},allowed={package:['engine-root','format','out'],select:['id'],'inspect-install':['install','source','entry-point','environment-id','user-data']};need(Object.hasOwn(allowed,command),'Use package, select or inspect-install');
  for(let i=0;i<args.length;i++){const key=args[i].startsWith('--')?args[i].slice(2):null;need(key&&(key==='project'||allowed[command].includes(key))&&!(key in options)&&args[i+1]&&!args[i+1].startsWith('--'),'Use distinct --option VALUE arguments');options[key]=args[++i];}
  const root=rootOf(options.project||process.cwd());
  if(command==='package')return createDelivery(root,{engineRoot:options['engine-root'],format:options.format,out:options.out});
  if(command==='select')return selectDelivery(root,options.id);
  return inspectInstallation(root,{install:options.install,source:options.source,entryPoint:options['entry-point'],environmentId:options['environment-id'],userData:options['user-data']});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(main(process.argv.slice(2)),null,2));}catch(error){console.log(JSON.stringify({ok:false,errors:[error.message],shipment_ready:false},null,2));process.exitCode=1;}
}
