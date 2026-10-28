// Standalone: copy this one file to an approved clean Windows test environment.
// It requires Node, not Unreal, source code, an SDK or studio state. It reads
// files only and never launches, installs, extracts, signs or publishes anything.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

export function sha256(file){const hash=crypto.createHash('sha256'),buffer=Buffer.alloc(65536),fd=fs.openSync(file,'r');try{let count;while((count=fs.readSync(fd,buffer,0,buffer.length,null)))hash.update(buffer.subarray(0,count));return hash.digest('hex');}finally{fs.closeSync(fd);}}
export function inventory(folder){
  const root=fs.realpathSync.native(folder),files=[];
  if(fs.lstatSync(folder).isSymbolicLink())throw Error('Linked payload root is not allowed');
  function walk(current){for(const entry of fs.readdirSync(current,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
    const file=path.join(current,entry.name),stat=fs.lstatSync(file);if(stat.isSymbolicLink())throw Error('Linked payload input is not allowed');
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
export function inspectLocal({manifest,artifact,install,source,entryPoint,environmentId,userData}){
  if(typeof environmentId!=='string'||!environmentId.trim()||typeof userData!=='string'||!userData.trim())throw Error('Record the actual environment and isolated user-data identities');
  if(!manifest||manifest.schema_version!==1||manifest.type!=='unreal-delivery'||!Array.isArray(manifest.files)||!manifest.files.length)throw Error('Use the actual portable delivery manifest');
  if(manifest.format==='zip'){if(sha256(artifact)!==manifest.artifact_sha256)throw Error('Actual local/downloaded archive does not match the selected delivery');}
  else if(manifest.format==='directory')sameFiles(inventory(artifact),manifest.files);else throw Error('Unsupported delivery format');
  const roots=separateRoots(source,install),files=inventory(install);sameFiles(files,manifest.files);
  if(typeof entryPoint!=='string'||!files.some(file=>file.path===entryPoint&&/\.exe$/i.test(file.path)))throw Error('Select the actual installed bootstrap executable');
  return {schema_version:1,type:'unreal-installation',delivery_id:manifest.id,build_id:manifest.build_id,artifact_sha256:manifest.artifact_sha256??null,environment_id:environmentId,user_data_identity:userData,entry_point:entryPoint,requested_install_root:path.resolve(install),...roots,files,recorded_at:new Date().toISOString(),note:'Files inspected only; clean baseline, prerequisite actions and actual player behaviour need separate observed evidence'};
}
export function main(argv){
  const options={},allowed=new Set(['manifest','artifact','install','source','entry-point','environment-id','user-data','out']);
  for(let i=0;i<argv.length;i++){const key=argv[i].startsWith('--')?argv[i].slice(2):null;if(!key||!allowed.has(key)||key in options||!argv[i+1]||argv[i+1].startsWith('--'))throw Error('Use distinct --option VALUE arguments');options[key]=argv[++i];}
  const manifest=JSON.parse(fs.readFileSync(options.manifest,'utf8').replace(/^\uFEFF/,''));
  const report=inspectLocal({manifest,artifact:options.artifact,install:options.install,source:options.source,entryPoint:options['entry-point'],environmentId:options['environment-id'],userData:options['user-data']});
  if(options.out){const file=path.resolve(options.out),parent=path.dirname(file),physical=fs.realpathSync.native(parent),same=process.platform==='win32'?physical.toLowerCase()===parent.toLowerCase():physical===parent;if(!same||fs.existsSync(file))throw Error('Use a fresh output in an existing physical report directory');fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});}
  return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(main(process.argv.slice(2)),null,2));}catch(error){console.log(JSON.stringify({ok:false,error:error.message,shipment_ready:false}));process.exitCode=1;}
}
