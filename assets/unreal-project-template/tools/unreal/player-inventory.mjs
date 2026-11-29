// Standalone: copy this one file to an approved clean Windows test environment.
// It requires Node, not Unreal, source code, an SDK or studio state. It reads
// files only and never launches, installs, extracts, signs or publishes anything.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

let hostId;
export function localHostId(){
  if(hostId)return hostId;
  let identity=os.hostname();
  if(process.platform==='win32'){
    const result=execFileSync('reg.exe',['query','HKLM\\SOFTWARE\\Microsoft\\Cryptography','/v','MachineGuid','/reg:64'],{encoding:'utf8',windowsHide:true,timeout:5000});
    identity=result.match(/^[ \t]*MachineGuid[ \t]+REG_SZ[ \t]+(\S+)/m)?.[1];
    if(!identity)throw Error('Cannot identify the local Windows installation');
  }
  hostId=crypto.createHash('sha256').update(identity.trim().toLowerCase()).digest('hex');
  return hostId;
}
export function sha256(file){const hash=crypto.createHash('sha256'),buffer=Buffer.alloc(65536),fd=fs.openSync(file,'r');try{let count;while((count=fs.readSync(fd,buffer,0,buffer.length,null)))hash.update(buffer.subarray(0,count));return hash.digest('hex');}finally{fs.closeSync(fd);}}
export function assertWindowsName(name){
  if(!name||name.length>255||name==='.'||name==='..'||/[. ]$|[<>:"/\\|?*\x00-\x1f]/.test(name)||/^(?:CON|PRN|AUX|NUL|COM[1-9\u00b9\u00b2\u00b3]|LPT[1-9\u00b9\u00b2\u00b3])(?:\.|$)/i.test(name))throw Error('Unsupported Windows payload name: '+JSON.stringify(name));
}
export function inventory(folder){
  const root=fs.realpathSync.native(folder),files=[];
  if(fs.lstatSync(folder).isSymbolicLink())throw Error('Linked payload root is not allowed');
  function walk(current){for(const entry of fs.readdirSync(current,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
    assertWindowsName(entry.name);
    const file=path.join(current,entry.name),stat=fs.lstatSync(file);if(stat.isSymbolicLink()||stat.isFile()&&stat.nlink>1)throw Error('Linked payload input is not allowed (including hardlinks)');
    if(stat.isDirectory())walk(file);else{if(!stat.isFile())throw Error('Payload must contain regular files');files.push({path:path.relative(root,file).replaceAll('\\','/'),sha256:sha256(file),size:stat.size});}
  }}walk(root);const names=files.map(file=>file.path.toLowerCase());if(new Set(names).size!==names.length)throw Error('Windows case-colliding payload paths');return files;
}
export function sameFiles(actual,expected){
  const normalized=files=>files.map(file=>[file.path.toLowerCase(),file.sha256,file.size]).sort(([a],[b])=>a<b?-1:a>b?1:0);
  if(JSON.stringify(normalized(actual))!==JSON.stringify(normalized(expected)))throw Error('Installed/delivered payload differs from the exact candidate');return true;
}
export function separateRoots(candidate,installation){
  const a=fs.realpathSync.native(candidate),b=fs.realpathSync.native(installation);
  const contains=(root,file)=>{const relative=path.relative(root,file);return relative===''||relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative);};
  if(contains(a,b)||contains(b,a))throw Error('Installation must be physically separate from the candidate/delivery source');return {candidate_physical_root:a,physical_root:b};
}
export function overlap(a,b){
  const api=process.platform==='win32'?path.win32:path;
  const normalize=value=>api.resolve(value).replace(/[\\/]+$/,'').toLowerCase();
  const left=normalize(a),right=normalize(b),separator=api.sep;
  return left===right||left.startsWith(right+separator)||right.startsWith(left+separator);
}
export function inspectLocal({manifest,artifact,install,source,entryPoint,environmentId,userData}){
  if(typeof environmentId!=='string'||!environmentId.trim()||typeof userData!=='string'||!userData.trim())throw Error('Record the actual environment and isolated user-data identities');
  if(!manifest||manifest.schema_version!==1||manifest.type!=='unreal-delivery'||!Array.isArray(manifest.files)||!manifest.files.length)throw Error('Use the actual portable delivery manifest');
  if(!manifest.candidate_physical_root||!manifest.delivery_physical_root)throw Error('Repackage to retain source/delivery provenance for portable inspection');
  const installed=fs.realpathSync.native(install),host_id=localHostId();
  if((!manifest.host_id||manifest.host_id===host_id)&&[manifest.candidate_physical_root,manifest.delivery_physical_root].some(source=>overlap(source,installed)))throw Error('Installation overlaps the captured candidate/delivery source');
  if(manifest.format==='zip'){if(sha256(artifact)!==manifest.artifact_sha256)throw Error('Actual local/downloaded archive does not match the selected delivery');}
  else if(manifest.format==='directory')sameFiles(inventory(artifact),manifest.files);else throw Error('Unsupported delivery format');
  const sourceFiles=inventory(source);sameFiles(sourceFiles,manifest.files);
  const roots=separateRoots(source,install),files=inventory(install);sameFiles(files,manifest.files);
  const artifactRoot=manifest.format==='directory'?separateRoots(artifact,install).candidate_physical_root:null;
  if(manifest.entry_point&&entryPoint!==manifest.entry_point)throw Error('Installation must launch the approved signed entry point');
  if(typeof entryPoint!=='string'||!files.some(file=>file.path===entryPoint&&/\.exe$/i.test(file.path)))throw Error('Select the actual installed bootstrap executable');
  return {schema_version:1,type:'unreal-installation',delivery_id:manifest.id,build_id:manifest.build_id,artifact_sha256:manifest.artifact_sha256??null,environment_id:environmentId,user_data_identity:userData,entry_point:entryPoint,host_id,requested_install_root:path.resolve(install),...roots,...(artifactRoot?{artifact_physical_root:artifactRoot}:{}),source_files:sourceFiles,files,recorded_at:new Date().toISOString(),note:'Files inspected only; clean baseline, prerequisite actions and actual player behaviour need separate observed evidence'};
}
function reportOutput(relative,{install,source,artifact,manifest}){
  const file=path.resolve(relative),parent=path.dirname(file),drive=path.parse(file).root;
  if(/[\x00-\x1f]/.test(file)||file.slice(drive.length).includes(':'))throw Error('Use a regular report filename; alternate data streams are forbidden');
  let current=parent;
  for(;;){const stat=fs.lstatSync(current);if(stat.isSymbolicLink()||!stat.isDirectory())throw Error('Use a fresh output in an existing physical report directory');const next=path.dirname(current);if(next===current)break;current=next;}
  const output=path.join(fs.realpathSync.native(parent),path.basename(file));
  try{fs.lstatSync(output);throw Error('Report output already exists');}catch(error){if(error.code!=='ENOENT')throw error;}
  const localOrigin=!manifest.host_id||manifest.host_id===localHostId();
  const roots=[install,source,...(localOrigin?[manifest.candidate_physical_root,manifest.delivery_physical_root]:[]),...(manifest.format==='directory'?[artifact]:[])].filter(value=>typeof value==='string'&&fs.existsSync(value)&&fs.statSync(value).isDirectory());
  if(roots.some(root=>overlap(output,fs.realpathSync.native(root))))throw Error('Keep report output outside the inspected candidate, delivery and installed payloads');
  return output;
}
export function main(argv){
  const options={},allowed=new Set(['manifest','artifact','install','source','entry-point','environment-id','user-data','out']);
  for(let i=0;i<argv.length;i++){const key=argv[i].startsWith('--')?argv[i].slice(2):null;if(!key||!allowed.has(key)||key in options||!argv[i+1]||argv[i+1].startsWith('--'))throw Error('Use distinct --option VALUE arguments');options[key]=argv[++i];}
  const manifest=JSON.parse(fs.readFileSync(options.manifest,'utf8').replace(/^\uFEFF/,''));
  const output=options.out?reportOutput(options.out,{manifest,artifact:options.artifact,install:options.install,source:options.source}):null;
  const report=inspectLocal({manifest,artifact:options.artifact,install:options.install,source:options.source,entryPoint:options['entry-point'],environmentId:options['environment-id'],userData:options['user-data']});
  if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(main(process.argv.slice(2)),null,2));}catch(error){console.log(JSON.stringify({ok:false,error:error.message,shipment_ready:false}));process.exitCode=1;}
}
