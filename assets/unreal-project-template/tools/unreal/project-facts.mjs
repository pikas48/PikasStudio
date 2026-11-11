import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {fullInputs} from './full-inputs.mjs';
import {assertWindowsName} from './player-inventory.mjs';
import {parseUnrealDescriptor} from './unreal-json.mjs';

// Facts for the Unreal adapter. These commands never start an engine, run a
// signer, install software, approve a milestone, or certify a playable game.
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const generated=new Set(['Intermediate','Saved','DerivedDataCache']);
// UAT overwrites these during cooking; retain them as run artifacts, not source.
export const generatedCookOrderFiles=Object.freeze(['Build/Windows/FileOpenOrder/EditorOpenOrder.log','Build/Windows/FileOpenOrder/CookerOpenOrder.log']);
const generatedCookOrderPaths=new Set(generatedCookOrderFiles.map(value=>value.toLowerCase()));
const order=(a,b)=>a<b?-1:a>b?1:0;
export function fileHash(file){
 const fd=fs.openSync(file,'r'),buffer=Buffer.alloc(65536),hash=crypto.createHash('sha256');
 try{let count;while((count=fs.readSync(fd,buffer,0,buffer.length,null))>0)hash.update(buffer.subarray(0,count));return hash.digest('hex');}finally{fs.closeSync(fd);}
}
export function boundedPath(root,relative){
 if(typeof relative!=='string'||!relative||path.isAbsolute(relative)||path.win32.isAbsolute(relative)||relative.includes('\\')||relative.split('/').some(part=>!part||part==='.'||part==='..')||relative.includes(':'))throw Error('Use a canonical project-relative path');
 let current=root;
 for(const part of relative.split('/')){
  current=path.join(current,part);
  try{const stat=fs.lstatSync(current);if(stat.isSymbolicLink()||stat.isFile()&&stat.nlink>1)throw Error('Linked project paths are forbidden (including hardlinks): '+relative);}catch(error){if(!['ENOENT','ENOTDIR'].includes(error.code))throw error;}
 }
 return current;
}
export function unrealProject(start){
 let current=path.resolve(start||process.cwd());
 if(!fs.statSync(current).isDirectory())throw Error('Select the Unreal project directory');
 for(;;){
  const entries=fs.readdirSync(current,{withFileTypes:true});
  const descriptors=entries.filter(entry=>entry.name.toLowerCase().endsWith('.uproject'));
  if(descriptors.some(entry=>!entry.isFile()||entry.isSymbolicLink()))throw Error('Unsupported linked or nonregular Unreal project descriptor at '+current);
  const unity=['Assets','Packages/manifest.json','ProjectSettings/ProjectVersion.txt'].every(relative=>fs.existsSync(path.join(current,relative)));
  if(descriptors.length||unity){
   if(unity)throw Error(descriptors.length?'Ambiguous Unity/Unreal project; resolve the selected engine first':'Nearest project is Unity, not Unreal');
   if(descriptors.length!==1)throw Error('Select a directory containing exactly one .uproject');
   const root=fs.realpathSync.native(current),name=descriptors[0].name,file=boundedPath(root,name),descriptor=parseUnrealDescriptor(fs.readFileSync(file,'utf8'));
   if(!descriptor||Array.isArray(descriptor)||!Number.isInteger(descriptor.FileVersion)||descriptor.FileVersion<1)throw Error('Invalid Unreal project descriptor');
   return {root,name,file,descriptor};
  }
  const parent=path.dirname(current);if(parent===current)throw Error('No Unreal project was found');current=parent;
 }
}
function engineFacts(engineRoot){
 if(!engineRoot)return null;
 const root=fs.realpathSync.native(path.resolve(engineRoot)),file=boundedPath(root,'Engine/Build/Build.version'),version=read(file);
 if(['MajorVersion','MinorVersion','PatchVersion'].some(key=>!Number.isInteger(version[key])||version[key]<0))throw Error('Invalid selected engine Build.version');
 return {version:[version.MajorVersion,version.MinorVersion,version.PatchVersion].join('.'),build_version_sha256:fileHash(file)};
}
function extraRoots(project,{allowExternal=false}={}){
 const roots=[];
 for(const key of ['AdditionalPluginDirectories','AdditionalRootDirectories']){
  const values=project.descriptor[key]||[];
  if(!Array.isArray(values)||values.some(value=>typeof value!=='string'||!value.trim()))throw Error(key+' must be an array of actual directory paths');
  for(const value of values){
   const absolute=path.resolve(project.root,value),relative=path.relative(project.root,absolute).replaceAll('\\','/');
   if(!relative||relative==='..'||relative.startsWith('../')||path.isAbsolute(relative)){if(allowExternal&&relative)continue;throw Error(key+': external inputs need an explicitly reviewed external-input adapter; this snapshot cannot certify them');}
   const file=boundedPath(project.root,relative);if(!fs.statSync(file).isDirectory())throw Error(key+': missing directory '+relative);roots.push(relative);
  }
 }
 return roots;
}
export function inspectProject(start,{engineRoot}={}){
 const project=unrealProject(start),config=boundedPath(project.root,'production/unreal-inputs.local.json'),enabled=fs.existsSync(config)&&read(config).enabled===true,externalInputs=extraRoots(project,{allowExternal:enabled});
 return {schema_version:1,type:'unreal-project-facts',project:project.root,descriptor:project.name,descriptor_sha256:fileHash(project.file),engine_association:project.descriptor.EngineAssociation||null,selected_engine:engineFacts(engineRoot),additional_project_inputs:externalInputs,declared_modules:project.descriptor.Modules||[],declared_plugins:project.descriptor.Plugins||[],limitations:['Descriptor declarations are not resolved plugin/SDK or live-Editor discovery.','No engine or MCP was contacted. No stage or release is certified.']};
}
function walkFiles(root,relative,files,{pluginSearch=false,windowsPayload=false,sourceInventory=false}={}){
 const file=boundedPath(root,relative);if(!fs.existsSync(file))return;
 if(sourceInventory&&generatedCookOrderPaths.has(relative.toLowerCase())&&fs.statSync(file).isFile())return;
 if(fs.statSync(file).isDirectory()){
  const entries=fs.readdirSync(file,{withFileTypes:true}).sort((a,b)=>order(a.name,b.name));
  const plugin=pluginSearch&&entries.some(entry=>entry.isFile()&&entry.name.toLowerCase().endsWith('.uplugin'));
  for(const entry of entries){if(plugin&&generated.has(entry.name))continue;if(windowsPayload)assertWindowsName(entry.name);walkFiles(root,relative+'/'+entry.name,files,{pluginSearch:pluginSearch&&!plugin,windowsPayload,sourceInventory});}
 }else if(fs.statSync(file).isFile())files.set(relative,{path:relative,sha256:fileHash(file),size:fs.statSync(file).size});
 else throw Error('Expected a regular project file: '+relative);
}
const identity=report=>digest({descriptor:report.descriptor,engine:report.engine,files:report.files.map(({path,sha256})=>({path,sha256})),inputs_complete:report.inputs_complete,resolved_inputs:report.resolved_inputs});
export function captureSource(start,{engineRoot}={}){
 const project=unrealProject(start),resolved=fullInputs(project,engineRoot,{boundedPath,fileHash}),files=new Map(),additional=extraRoots(project,{allowExternal:!!resolved});
 const pluginRoots=new Set(['Plugins',...(project.descriptor.AdditionalPluginDirectories||[]).map(value=>path.relative(project.root,path.resolve(project.root,value)).replaceAll('\\','/'))]);
 walkFiles(project.root,project.name,files);
 for(const relative of ['Source','Config','Content','Plugins','Shaders','Build','Platforms','Restricted',...additional])walkFiles(project.root,relative,files,{pluginSearch:pluginRoots.has(relative),sourceInventory:true});
 if(resolved)for(const entry of resolved.files)files.set(entry.path,entry);
 const report={schema_version:2,type:'unreal-source',descriptor:project.name,engine:engineFacts(engineRoot),files:[...files.values()].sort((a,b)=>order(a.path,b.path)),inputs_complete:!!resolved,resolved_inputs:resolved?{target:resolved.target,effective_plugins:resolved.effective_plugins,inputs:resolved.inputs,rights:resolved.rights,toolchain_mode:resolved.toolchain_mode,engine_source_present:resolved.engine_source_present}:null};
 return {...report,source_hash:identity(report),recorded_at:new Date().toISOString(),limitations:[resolved?'Conservative coverage of the selected engine, declared SDKs and effective plugins; actual toolchain selection and rights still need review.':'Project-owned inputs only; enable reviewed full-input resolution before final readiness.','Plugin prebuilt binaries are included conservatively; initial plugin compilation can require a new snapshot.','A source snapshot is not a build, test result, approved scope baseline, or release approval.']};
}
export function compareSource(start,snapshot,{engineRoot}={}){
 if(snapshot.schema_version===1)throw Error('Legacy Unreal source snapshot is historical; capture a fresh schema-2 snapshot with the current input resolver');
 if(snapshot.schema_version!==2||snapshot.type!=='unreal-source'||!Array.isArray(snapshot.files)||snapshot.files.some(item=>!item||typeof item.path!=='string'||!/^[a-f0-9]{64}$/.test(item.sha256))||identity(snapshot)!==snapshot.source_hash)throw Error('Invalid or changed retained source snapshot');
 if(snapshot.engine&&!engineRoot)throw Error('Supply the selected --engine-root again to verify its actual Build.version');
 const actual=captureSource(start,{engineRoot}),old=new Map(snapshot.files.map(item=>[item.path,item.sha256])),current=new Map(actual.files.map(item=>[item.path,item.sha256]));
 return {ok:actual.source_hash===snapshot.source_hash,expected:snapshot.source_hash,actual:actual.source_hash,added:[...current.keys()].filter(file=>!old.has(file)),removed:[...old.keys()].filter(file=>!current.has(file)),changed:[...current.keys()].filter(file=>old.has(file)&&old.get(file)!==current.get(file)),engine_changed:digest(snapshot.engine)!==digest(actual.engine),shipment_ready:false};
}
export function packageInventory(start,folder){
 const {root}=unrealProject(start);if(typeof folder!=='string'||!folder.startsWith('Builds/'))throw Error('Inventory a bounded package folder under Builds/');
 const absolute=boundedPath(root,folder);if(!fs.statSync(absolute).isDirectory())throw Error('Package folder must exist');
 const files=new Map();walkFiles(root,folder,files,{windowsPayload:true});
 return {schema_version:1,type:'unreal-package-inventory',folder,files:[...files.values()].sort((a,b)=>order(a.path,b.path)),recorded_at:new Date().toISOString(),shipping_configuration_verified:false,shipment_ready:false,note:'File inventory only. Verify actual Game/Win64/Shipping identity, separate installation, prerequisites and player behaviour independently.'};
}
export function retainReport(start,relative,report){
 const {root}=unrealProject(start);if(typeof relative!=='string'||!relative.startsWith('production/runs/'))throw Error('Retain a fresh report under production/runs/');
 let file=boundedPath(root,relative);if(fs.existsSync(file))throw Error('Keep old reports; select a fresh output path');
 fs.mkdirSync(path.dirname(file),{recursive:true});file=boundedPath(root,relative);fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});return relative;
}
export function main(argv){
 const [command,...args]=argv,options={},byCommand={inspect:['project','engine-root','out'],snapshot:['project','engine-root','out'],compare:['project','engine-root','snapshot'],inventory:['project','folder','out']},allowed=new Set(byCommand[command]||[]);for(let i=0;i<args.length;i++){if(!args[i].startsWith('--')||!args[i+1]||args[i+1].startsWith('--'))throw Error('Expected --option VALUE');const key=args[i].slice(2);if(!allowed.has(key))throw Error('Unknown option '+key+' for '+command);if(key in options)throw Error('Duplicate option '+key);options[key]=args[++i];}
 if(!['inspect','snapshot','compare','inventory'].includes(command))throw Error('Use inspect, snapshot, compare --snapshot PATH, or inventory --folder Builds/PACKAGE; these commands do not certify gates');
 const start=options.project||process.cwd(),engineRoot=options['engine-root'];let report;
 if(command==='inspect')report=inspectProject(start,{engineRoot});
 if(command==='snapshot')report=captureSource(start,{engineRoot});
 if(command==='compare'){const project=unrealProject(start);report=compareSource(start,read(boundedPath(project.root,options.snapshot)),{engineRoot});}
 if(command==='inventory')report=packageInventory(start,options.folder);
 if(options.out){if(command==='compare')throw Error('Compare is read-only; retain a new snapshot explicitly');retainReport(start,options.out,report);}
 return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const report=main(process.argv.slice(2)),summary=Array.isArray(report.files)?{...report,files:undefined,file_count:report.files.length}:report;console.log(JSON.stringify(summary,null,2));if(report.ok===false)process.exitCode=1;}catch(error){console.log(JSON.stringify({ok:false,errors:[error.message],shipment_ready:false},null,2));process.exitCode=1;}
}
