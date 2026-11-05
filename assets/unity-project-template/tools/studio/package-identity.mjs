import fs from 'node:fs';
import path from 'node:path';
import {read,inside,hash} from './lib.mjs';
import {utc} from './verification.mjs';

// Check lexical package links before physical source-coverage deduplication.
function checkedMutablePackagePath(root,location){
 const base=path.resolve(location),relative=path.relative(path.resolve(root),base);
 if(relative&&relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative)){inside(root,relative);return base;}
 let ancestor=base;
 while(true){if(fs.lstatSync(ancestor).isSymbolicLink())throw Error('Linked external package paths cannot certify a source snapshot');const parent=path.dirname(ancestor);if(parent===ancestor)break;ancestor=parent;}
 return base;
}

// Discovery records can become stale without damage to the protected state.
// This read-only check is also the guide's route back to actual Editor facts.
export function packageDiscoveryCheck(root){
 try{
  const file=inside(root,'production/package-resolutions.json');if(!fs.existsSync(file))return {ok:true,errors:[]};
  const index=read(file);if(index.schema_version!==1||hash(inside(root,index.report))!==index.sha256)throw Error('Loaded-package export index needs fresh read-only discovery');
  validatePackageExport(root,index.report);return {ok:true,errors:[]};
 }catch(error){return {ok:false,errors:[error.message]};}
}

export function validatePackageExport(root,relative,{fresh=true}={}){
 if(!relative.startsWith('production/runs/'))throw Error('Package export must be a bounded run artifact');
 const report=read(inside(root,relative)),manifest=read(inside(root,'Packages/manifest.json')),lockFile=inside(root,'Packages/packages-lock.json'),locked=fs.existsSync(lockFile)?read(lockFile).dependencies||{}:{};
 const version=fs.readFileSync(inside(root,'ProjectSettings/ProjectVersion.txt'),'utf8').match(/m_EditorVersion:\s*([^\r\n]+)/)?.[1]?.trim();
 if(report.schema_version!==1||report.type!=='unity-package-export'||!utc(report.captured_at)||!Array.isArray(report.packages)||new Set(report.packages.map(item=>item.name)).size!==report.packages.length)throw Error('Invalid or duplicate loaded-package export');
 if(fresh&&(report.editor_version!==version||report.manifest_sha256!==hash(inside(root,'Packages/manifest.json'))||(report.lock_sha256||null)!==(fs.existsSync(lockFile)?hash(lockFile):null)))throw Error('Package export is stale for this Editor/manifest/lock; refresh read-only discovery');
 const run=path.posix.dirname(relative)+'/';
 for(const item of report.packages){
  if(!['builtin','embedded','local','localtarball','git','registry'].includes(item.source)||typeof item.name!=='string'||!item.name.trim()||typeof item.version!=='string'||!item.version.trim()||typeof item.metadata!=='string'||!item.metadata.startsWith(run))throw Error('Package export needs typed source/name/version and bounded metadata copies');
  const metadata=read(inside(root,item.metadata));
  if(metadata.name!==item.name||metadata.version!==item.version||hash(inside(root,item.metadata))!==item.metadata_sha256)throw Error('Exported package metadata identity differs: '+item.name);
  if(typeof item.resolved_path!=='string'||!path.isAbsolute(item.resolved_path))throw Error('Package export needs the actual resolved location');
  if(fresh){
   if(['local','localtarball'].includes(item.source))checkedMutablePackagePath(root,item.resolved_path);
   if(hash(path.join(item.resolved_path,'package.json'))!==item.metadata_sha256)throw Error('Resolved package metadata changed or moved; refresh export: '+item.name);
   const reference=manifest.dependencies?.[item.name]||locked[item.name]?.version;
   if(item.source==='git'&&(!locked[item.name]?.hash||item.git_hash!==locked[item.name].hash))throw Error('Resolved Git package differs from the locked commit: '+item.name);
   if(['registry','builtin'].includes(item.source)&&reference&&item.version!==(locked[item.name]?.version||reference))throw Error('Resolved package version differs from project references: '+item.name);
   if(item.source==='local'&&reference?.startsWith('file:')&&fs.realpathSync.native(path.resolve(root,'Packages',reference.slice(5))).toLowerCase()!==fs.realpathSync.native(item.resolved_path).toLowerCase())throw Error('Resolved local package location differs from the project reference: '+item.name);
  }
 }
 return report;
}

// Read-only resolution. A stale cache folder is never evidence of the active package.
export function resolvePackage(root,id,reference,locked={}){
 const indexFile=inside(root,'production/package-resolutions.json');
 if(fs.existsSync(indexFile)){
  const index=read(indexFile);if(index.schema_version!==1||hash(inside(root,index.report))!==index.sha256)throw Error('Loaded-package export index is damaged; refresh read-only discovery');
  const report=validatePackageExport(root,index.report),item=report.packages.find(packageInfo=>packageInfo.name===id);
  if(!item)throw Error(id+': package is not registered in the actual Editor export');
  return {path:item.metadata,name:id,version:item.version,reference,lock_hash:locked.hash||null,resolution_report:index.report,resolution_sha256:index.sha256,source:item.source};
 }
 const embedded='Packages/'+id+'/package.json';
 const candidates=[];
 if(fs.existsSync(inside(root,embedded)))candidates.push(embedded);
 else if(reference?.startsWith('file:')){
  const relative=path.relative(root,path.join(path.resolve(root,'Packages',reference.slice(5)),'package.json')).replaceAll('\\','/');
  try{if(fs.existsSync(inside(root,relative)))candidates.push(relative);}catch{throw Error(id+': external local packages need a read-only Editor export');}
 }else{
  const cache=inside(root,'Library/PackageCache');
  if(fs.existsSync(cache))for(const name of fs.readdirSync(cache))if(name.startsWith(id+'@')){
   const relative='Library/PackageCache/'+name+'/package.json';if(!fs.existsSync(inside(root,relative)))continue;
   const suffix=name.slice(id.length+1),metadata=read(inside(root,relative));
   const match=locked.hash?String(locked.hash)===suffix||suffix.length>=7&&String(locked.hash).startsWith(suffix):metadata.version===(locked.version||reference)&&locked.source!=='git';
   if(match)candidates.push(relative);
  }
 }
 if(candidates.length!==1)throw Error(id+': active package metadata is missing or ambiguous; resolve the current locked package, not an arbitrary cache');
 const metadata=read(inside(root,candidates[0]));
 if(metadata.name!==id||typeof metadata.version!=='string'||!metadata.version.trim())throw Error(id+': active package metadata name/version differs');
 return {path:candidates[0],name:id,version:metadata.version,reference,lock_hash:locked.hash||null};
}

// Logical paths cover mutable packages outside the three normal source roots,
// including project-local ThirdParty folders. Actual package folders stay read-only.
export function externalPackageFiles(root){
 const manifestFile=inside(root,'Packages/manifest.json');if(!fs.existsSync(manifestFile))return [];
 const manifest=read(manifestFile),lockFile=inside(root,'Packages/packages-lock.json');
 const locked=fs.existsSync(lockFile)?read(lockFile).dependencies||{}:{};
 const dependencies={...Object.fromEntries(Object.entries(locked).map(([id,item])=>[id,item.version])),...manifest.dependencies};
 const indexFile=inside(root,'production/package-resolutions.json');let exported=null;
 if(fs.existsSync(indexFile)){
  const index=read(indexFile);if(index.schema_version!==1||hash(inside(root,index.report))!==index.sha256)throw Error('Loaded-package export index is damaged; refresh read-only discovery');
  exported=validatePackageExport(root,index.report);
 }
 const physicalRoot=fs.realpathSync.native(root);
 const withinProject=location=>{const relative=path.relative(physicalRoot,fs.realpathSync.native(location));return !path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep);};
 const sourceCovered=location=>['Assets','Packages','ProjectSettings'].some(folder=>{const relative=path.relative(path.join(physicalRoot,folder),fs.realpathSync.native(location));return !path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep);});
 const mutable=new Map((exported?.packages||[]).filter(item=>['local','localtarball'].includes(item.source)).map(item=>[item.name,item]));
 for(const [id,reference]of Object.entries(dependencies))if(typeof reference==='string'&&reference.startsWith('file:')&&!fs.existsSync(inside(root,'Packages/'+id+'/package.json'))){
  const location=path.resolve(root,'Packages',reference.slice(5));
  if(mutable.has(id))continue;
  if(!withinProject(location))throw Error(id+': export actual external package facts before recording a source snapshot');
  const metadata=path.join(location,'package.json');
  if(!fs.existsSync(metadata))throw Error(id+': export actual resolved local package facts before recording a source snapshot');
  const active=resolvePackage(root,id,reference,locked[id]);
  mutable.set(id,{name:id,source:'local',resolved_path:path.dirname(inside(root,active.path))});
 }
 const files=[];
 for(const item of mutable.values()){
  const base=checkedMutablePackagePath(root,item.resolved_path);if(sourceCovered(base))continue;
  if(!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/.test(item.name))throw Error('Invalid external package name');
  const walk=directory=>{
   if(fs.lstatSync(directory).isSymbolicLink())throw Error('Linked external package paths cannot certify a source snapshot');
   for(const name of fs.readdirSync(directory).sort()){
    if(['.git','.hg','.svn'].includes(name))continue;
    const file=path.join(directory,name);if(fs.lstatSync(file).isSymbolicLink())throw Error('Linked external package paths cannot certify a source snapshot');
    if(fs.statSync(file).isDirectory())walk(file);
    else files.push({path:'ExternalPackages/'+item.name+'/'+path.relative(base,file).replaceAll('\\','/'),sha256:hash(file)});
   }
  };walk(base);
 }
 return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
