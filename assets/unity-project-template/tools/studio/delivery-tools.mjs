import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {read,inside,rootFrom,hash,validateReceipt} from './lib.mjs';
import {separateInstallation} from './paths.mjs';
import {payloadFiles} from './payload-files.mjs';

export function inventory(folder){return payloadFiles(folder,hash);}
function sameFiles(actual,expected){
 const normalize=files=>files.map(f=>[f.path.toLowerCase(),f.sha256]).sort(([a],[b])=>a.localeCompare(b));
 if(JSON.stringify(normalize(actual))!==JSON.stringify(normalize(expected)))throw Error('Payload layout or hashes differ from the recorded candidate');
}
function candidate(root,id){
 const state=read(inside(root,'production/studio-state.json')),build=read(inside(root,'production/evidence/'+id+'.json'));
 if(!state.evidence.includes(id)||build.kind!=='build'||build.result!=='passed'||build.target!=='StandaloneWindows64'||validateReceipt(root,build,{fresh:true}).length)throw Error('A fresh passed Windows build is required');
 const report=read(inside(root,build.details.report)),prefix=path.posix.dirname(report.output)+'/';
 const files=report.files.map(file=>{if(!file.startsWith(prefix))throw Error('Candidate files must share the player folder');return{path:file.slice(prefix.length),sha256:build.artifacts.find(f=>f.path===file)?.sha256};});
 return{build,report,prefix,files};
}
const writeNew=(file,value)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx'});};
export function createPackage(root,{id,format='zip',out='Builds/delivery-'+crypto.randomUUID()}){
 if(!['zip','directory'].includes(format)||!out.startsWith('Builds/')||out.includes('\\')||out.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Use zip/directory and a new canonical Builds/ delivery folder');
 const {build,report,files}=candidate(root,id),source=inside(root,path.posix.dirname(report.output)),dest=inside(root,out);
 const rel=path.relative(source,dest);if(rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'))throw Error('Delivery must be outside the candidate folder');
 sameFiles(inventory(source),files);
 fs.mkdirSync(dest,{recursive:false});
 const manifest={schema_version:1,type:'windows-package',build_id:id,target:build.target,source_hash:build.source_hash,format,files};
 if(format==='zip'){
  manifest.artifact=out+'/Game.zip';
  execFileSync(process.platform==='win32'?'pwsh.exe':'pwsh',['-NoProfile','-File',path.join(path.dirname(fileURLToPath(import.meta.url)),'create-zip.ps1'),'-Source',source,'-Output',inside(root,manifest.artifact)],{windowsHide:true,timeout:300000});
 }else{manifest.directory=out+'/player';fs.cpSync(source,inside(root,manifest.directory),{recursive:true,errorOnExist:true,force:false});}
 const package_manifest=out+'/package-manifest.json';writeNew(inside(root,package_manifest),manifest);
 const tested_artifact=manifest.artifact||package_manifest;
 return{ok:true,package_manifest,tested_artifact,tested_sha256:hash(inside(root,tested_artifact)),artifacts:[package_manifest,...(manifest.artifact?[manifest.artifact]:[])],note:'Package created, not playtested. Install separately and observe the player before recording a passed verification.'};
}
export function inspectInstallation(root,{id,install,userData,out='production/runs/install-'+crypto.randomUUID()}){
 if(process.platform!=='win32'||!path.win32.isAbsolute(install||'')||!userData?.trim())throw Error('Use an actual absolute Windows installation folder and isolated user-data identity');
 const {report,files}=candidate(root,id),candidateFolder=inside(root,path.posix.dirname(report.output));
 const {candidateRoot,installedRoot}=separateInstallation(candidateFolder,install);
 if(!out.startsWith('production/runs/'))throw Error('Inventory output must be under production/runs/');
 const actual=inventory(install);sameFiles(actual,files);
 const inventoryPath=out+'/installed-inventory.json';
 writeNew(inside(root,inventoryPath),{schema_version:1,type:'windows-installation',build_id:id,target:'StandaloneWindows64',source_hash:report.source_hash,root:installedRoot,physical_root:installedRoot,candidate_physical_root:candidateRoot,recorded_at:new Date().toISOString(),files:actual});
 return{ok:true,installation:{root:installedRoot,launched_executable:path.join(installedRoot,path.basename(report.output)),user_data_identity:userData,inventory:inventoryPath},artifacts:[inventoryPath],note:'This inspected files only. It did not launch the game, establish a clean install, or observe scenarios.'};
}
export function main(argv){
 const [command,...args]=argv,o={},allowed={package:['id','format','out'],'inspect-install':['id','install','user-data','out']};
 if(!Object.hasOwn(allowed,command))throw Error('Use package or inspect-install');
 for(let i=0;i<args.length;i++){
  if(!args[i].startsWith('--'))throw Error('Expected --option VALUE');const key=args[i].slice(2);
  if(key!=='project'&&!allowed[command].includes(key))throw Error('Unknown option for '+command+': '+args[i]);
  if(Object.hasOwn(o,key))throw Error('Duplicate option: '+key);
  if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Option needs a value: '+key);o[key]=args[++i];
 }
 const root=rootFrom(o.project);return command==='package'?createPackage(root,o):inspectInstallation(root,{...o,userData:o['user-data']});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(main(process.argv.slice(2)),null,2));}
 catch(error){console.log(JSON.stringify({ok:false,errors:[error.message]},null,2));process.exitCode=1;}
}
