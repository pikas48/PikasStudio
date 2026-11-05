import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {read,inside,rootFrom,hash,fileEntry,validateReceipt,validateState,newReceipt,exclusive,writeState} from './lib.mjs';
import {inventory} from './delivery-tools.mjs';
import {captureRequirements,verificationInputsCheck} from './requirements.mjs';
import {utc} from './verification.mjs';

const safe=value=>typeof value==='string'&&!!value&&!value.includes('\\')&&!value.includes(':')&&!value.split('/').some(part=>!part||part==='.'||part==='..');
const writeNew=(root,relative,value)=>{const file=inside(root,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx'});return relative;};
function buildFacts(root,id){
 const state=read(inside(root,'production/studio-state.json')),invalid=validateState(root,state);
 if(invalid.length)throw Error(invalid.join('\n'));
 const receipt=read(inside(root,'production/evidence/'+id+'.json'));
 if(!state.evidence.includes(id)||receipt.kind!=='build'||receipt.target!=='StandaloneWindows64'||receipt.result!=='passed'||validateReceipt(root,receipt,{fresh:true}).length)throw Error('A fresh registered passed Windows build is required');
 const report=read(inside(root,receipt.details.report)),prefix=path.posix.dirname(report.output)+'/';
 const files=report.files.map(file=>{if(!file.startsWith(prefix)||!safe(file.slice(prefix.length)))throw Error('Invalid player layout');return {path:file.slice(prefix.length),sha256:receipt.artifacts.find(item=>item.path===file)?.sha256};});
 return {state,receipt,report,prefix,files};
}
function sameLayout(actual,expected){
 const keys=actual.map(file=>file.path.toLowerCase());
 if(keys.length!==new Set(keys).size||actual.length!==expected.length||actual.some(file=>!safe(file.path)||!expected.some(previous=>previous.path===file.path)))throw Error('Signed copy layout differs from the original player');
}
function selectedFiles(files,expected,entryPoint){
 const selected=(Array.isArray(files)?files:String(files||entryPoint).split(',')).map(file=>file.trim());
 if(!selected.length||new Set(selected.map(file=>file.toLowerCase())).size!==selected.length||!selected.includes(entryPoint)||selected.some(file=>!safe(file)||! /\.(exe|dll)$/i.test(file)||!expected.some(item=>item.path===file)))throw Error('Select the main .exe and only existing relative .exe/.dll files to sign');
 return selected;
}

// Compare every byte except Authenticode's checksum/certificate fields and its
// EOF certificate table. At most seven added zero alignment bytes are allowed.
// Unsupported PE/certificate layouts fail closed; this is not signature trust.
function pePayload(file){
 const bytes=fs.readFileSync(file);
 if(bytes.length<64||bytes.subarray(0,2).toString()!=='MZ')throw Error('Signing needs a Windows PE executable/library');
 const pe=bytes.readUInt32LE(0x3c);
 if(pe<64||pe+24>bytes.length||bytes.subarray(pe,pe+4).toString('hex')!=='50450000')throw Error('Invalid PE header');
 const optional=pe+24,size=bytes.readUInt16LE(pe+20),sections=bytes.readUInt16LE(pe+6);
 if(size<152||optional+size+sections*40>bytes.length||!sections||sections>96)throw Error('Invalid PE optional/section headers');
 const magic=bytes.readUInt16LE(optional),directories=magic===0x20b?112:magic===0x10b?96:0;
 if(!directories||size<directories+40||bytes.readUInt32LE(optional+directories-4)<5)throw Error('Unsupported PE directory layout');
 const security=optional+directories+32,certificate=bytes.readUInt32LE(security),length=bytes.readUInt32LE(security+4),headersEnd=optional+size+sections*40;
 if(!!certificate!==!!length||certificate&&(certificate%8||certificate<headersEnd||certificate+length!==bytes.length))throw Error('Unsupported certificate layout; use a compatible EOF Authenticode signing flow');
 for(let i=0;i<sections;i++){
  const section=optional+size+i*40,rawSize=bytes.readUInt32LE(section+16),rawOffset=bytes.readUInt32LE(section+20);
  if(rawSize&&(rawOffset<headersEnd||rawOffset+rawSize>(certificate||bytes.length)))throw Error('Certificate overlaps or truncates PE image data');
 }
 if(certificate){let offset=certificate;while(offset<bytes.length){if(offset+8>bytes.length)throw Error('Truncated certificate table');const count=bytes.readUInt32LE(offset);if(count<8||offset+count>bytes.length)throw Error('Invalid certificate entry');offset+=Math.ceil(count/8)*8;}if(offset!==bytes.length)throw Error('Invalid certificate table size');}
 const result=Buffer.from(bytes.subarray(0,certificate||bytes.length));result.fill(0,optional+64,optional+68);result.fill(0,security,security+8);return result;
}
export function sameSigningPayload(original,signed){
 const before=pePayload(original),after=pePayload(signed);
 if(after.length<before.length||after.length-before.length>7||!before.equals(after.subarray(0,before.length))||after.subarray(before.length).some(byte=>byte!==0))throw Error('Signed file changed game/image bytes, not only signature fields');
 return true;
}
function verifyWindowsSignature(file){
 if(process.platform!=='win32')throw Error('Use the actual Windows release PC for signature verification');
 return JSON.parse(execFileSync('pwsh.exe',['-NoProfile','-File',path.join(path.dirname(fileURLToPath(import.meta.url)),'verify-signature.ps1'),'-Path',file],{encoding:'utf8',windowsHide:true,timeout:120000}).replace(/^\uFEFF/,''));
}
function signatureError(proof,relative,sha256,root,{fresh=true}={}){
 if(proof.schema_version!==1||proof.type!=='windows-authenticode'||proof.relative_path!==relative||proof.file_sha256!==sha256||proof.tool!=='Get-AuthenticodeSignature'||proof.status!=='Valid'||proof.signature_type!=='Authenticode'||! /^[a-f0-9]{40}$/i.test(proof.signer_thumbprint||'')||typeof proof.timestamped!=='boolean'||!utc(proof.checked_at))return 'Missing valid bound Windows Authenticode verification';
 if(fresh){
  try{
   if(typeof proof.path!=='string'||!path.isAbsolute(proof.path))return 'Signature verification inspected a different file';
   const actual=fs.realpathSync.native(proof.path),expected=fs.realpathSync.native(inside(root,relative));
   if(process.platform==='win32'?actual.toLowerCase()!==expected.toLowerCase():actual!==expected)return 'Signature verification inspected a different file';
  }catch{return 'Signature verification inspected a different file';}
 }
 return null;
}
function inspectSignature(root,relative,verifier){
 const file=inside(root,relative),before=hash(file),proof={...verifier(file),relative_path:relative};
 const error=signatureError(proof,relative,before,root);
 if(error||hash(file)!==before)throw Error(error||'File changed during signature verification');return proof;
}

export function prepareSignedCopy(root,{id,out='Builds/signed-'+crypto.randomUUID(),approver,reason,confirm=false}){
 if(!approver?.trim()||!reason?.trim()||confirm!==true)throw Error('Signing preparation needs approver, reason and explicit user approval; it never grants publication or purchases');
 return exclusive(root,()=>{
  const {state,receipt,report,prefix,files}=buildFacts(root,id);
  if(!state.profile.signing||report.signing||report.configuration!=='release')throw Error('Select signing in the approved profile and use the original release build');
  if(!safe(out)||!out.startsWith('Builds/'))throw Error('Use a fresh canonical Builds/ signed-copy folder');
  const source=inside(root,prefix.slice(0,-1)),destination=inside(root,out),relative=path.relative(source,destination),inverse=path.relative(destination,source);
  if(!relative||!relative.startsWith('..'+path.sep)&&relative!=='..'||!inverse.startsWith('..'+path.sep)&&inverse!=='..'||fs.existsSync(destination))throw Error('Signed copy must use a fresh separate folder');
  const actual=inventory(source);sameLayout(actual,files);if(actual.some(file=>file.sha256!==files.find(item=>item.path===file.path).sha256))throw Error('Original build inventory changed');
  fs.mkdirSync(path.dirname(destination),{recursive:true});fs.cpSync(source,destination,{recursive:true,errorOnExist:true,force:false});
  const run='production/runs/signing-'+crypto.randomUUID(),preparation=run+'/prepare.json',decision='signing-'+crypto.randomUUID(),at=new Date().toISOString();
  writeNew(root,preparation,{schema_version:1,type:'windows-signing-preparation',original_build_id:id,target:receipt.target,source_hash:receipt.source_hash,directory:out,files,approval:decision,recorded_at:at});
  state.decisions.push({id:decision,kind:'approval',gate:'release-candidate',criterion:'signing-preparation:'+hash(inside(root,preparation)),scope:'build:'+id,approver,reason,risk:'Sign the copy only with the approved provider/tool; no credentials, spending or publication authorized',recorded_at:at,review_at:null});
  writeState(root,state,state.revision);
  return {ok:true,preparation,directory:out,entry_point:out+'/'+report.output.slice(prefix.length),note:'Original sealed build preserved. Sign only selected copied .exe/.dll files using the separately approved tool/certificate, then seal the copy. No signer was run.'};
 });
}
export function sealSignedCopy(root,{preparation,files},{verifySignature=verifyWindowsSignature}={}){
 const prep=read(inside(root,preparation)),{state,receipt:original,report:originalReport,files:expected,prefix}=buildFacts(root,prep.original_build_id);
 const approval=state.decisions.find(decision=>decision.id===prep.approval&&decision.kind==='approval'&&decision.gate==='release-candidate'&&decision.scope==='build:'+original.id&&decision.criterion==='signing-preparation:'+hash(inside(root,preparation)));
 if(!state.profile.signing||!approval||prep.schema_version!==1||prep.type!=='windows-signing-preparation'||prep.target!==original.target||prep.source_hash!==original.source_hash||originalReport.signing||!utc(prep.recorded_at)||!safe(prep.directory)||!prep.directory.startsWith('Builds/')||JSON.stringify(prep.files)!==JSON.stringify(expected))throw Error('Signing preparation is damaged, stale or lacks its exact user authorization');
 const entryPoint=originalReport.output.slice(prefix.length),selected=selectedFiles(files,expected,entryPoint),actual=inventory(inside(root,prep.directory));sameLayout(actual,expected);
 for(const file of actual){const previous=expected.find(item=>item.path===file.path);if(!selected.includes(file.path)&&file.sha256!==previous.sha256)throw Error('Non-selected game file changed in signed copy: '+file.path);if(selected.includes(file.path))sameSigningPayload(inside(root,prefix+file.path),inside(root,prep.directory+'/'+file.path));}
 const run='production/runs/signed-'+crypto.randomUUID(),signatures=[];
 for(const file of selected){const relative=prep.directory+'/'+file,proof=inspectSignature(root,relative,verifySignature);if(Date.parse(proof.checked_at)+2000<Date.parse(approval.recorded_at))throw Error('Signature verification predates its authorization');signatures.push(writeNew(root,run+'/signature-'+signatures.length+'.json',proof));}
 const after=inventory(inside(root,prep.directory));if(JSON.stringify(after)!==JSON.stringify(actual))throw Error('Signed payload changed while sealing');
 const reportPath=run+'/build.json',sealedAt=new Date().toISOString();
 const report={...originalReport,output:prep.directory+'/'+entryPoint,files:actual.map(file=>prep.directory+'/'+file.path),sealed_at:sealedAt,signing:{schema_version:1,type:'windows-signed-copy',original_build_id:original.id,preparation,files:selected.map(file=>prep.directory+'/'+file),signatures}};
 writeNew(root,reportPath,report);
 const build=newReceipt(root,{kind:'build',target:original.target,owner:'Windows signed-copy verification',status:'completed',result:'passed',method:'automated',source_hash:original.source_hash,artifacts:[reportPath,preparation,...signatures,...report.files],inputs:[preparation,'production/evidence/'+original.id+'.json'],details:{report:reportPath},notes:'Signed derivative of the preserved Unity build; layout and non-signature PE bytes retained. Signature trust came from Windows verification, not a guessed certificate.'});
 return {ok:true,build_id:build.id,original_build_id:original.id,note:'Copy sealed; not selected, played, packaged or published. Select this build as candidate, verify its signatures and repeat final candidate checks.'};
}
export function validateSignedCopy(root,receipt,report,ctx,requireArtifact,fail){
 const signed=report.signing;if(!signed)return;
 if(signed.schema_version!==1||signed.type!=='windows-signed-copy'||!Array.isArray(signed.files)||!Array.isArray(signed.signatures)||signed.files.length!==signed.signatures.length||!signed.files.includes(report.output)||new Set(signed.files).size!==signed.files.length||!utc(report.sealed_at)){fail('invalid signed-copy build provenance');return;}
 if(!requireArtifact(signed.preparation))return;
 const prep=ctx.read(ctx.inside(root,signed.preparation)),state=ctx.read(ctx.inside(root,'production/studio-state.json')),original=ctx.read(ctx.inside(root,'production/evidence/'+signed.original_build_id+'.json')),built=ctx.read(ctx.inside(root,original.details.report));
 const approval=state.decisions.find(decision=>decision.id===prep.approval&&decision.kind==='approval'&&decision.gate==='release-candidate'&&decision.scope==='build:'+original.id&&decision.criterion==='signing-preparation:'+ctx.hash(ctx.inside(root,signed.preparation)));
 if(!approval||!state.evidence.includes(original.id)||original.kind!=='build'||original.result!=='passed'||original.id===receipt.id||built.signing||prep.schema_version!==1||prep.type!=='windows-signing-preparation'||prep.original_build_id!==original.id||prep.source_hash!==receipt.source_hash||prep.target!==receipt.target||!utc(prep.recorded_at)||!safe(prep.directory)||!prep.directory.startsWith('Builds/')||report.output!==prep.directory+'/'+path.posix.basename(built.output)){fail('signed copy lacks its registered original and exact authorized preparation');return;}
 for(const key of ['source_hash','target','configuration','editor_version','scripting_backend','architecture','build_plan_hash','scenes','asset_dependencies','plugin_dependencies','build_started_at','built_at'])if(JSON.stringify(report[key])!==JSON.stringify(built[key]))fail('signed copy changed original build facts: '+key);
 if(validateReceipt(root,original,{fresh:ctx.fresh}).length)fail('signed copy original build is damaged or stale');
 if(Date.parse(prep.recorded_at)+2000<Date.parse(original.recorded_at)||Date.parse(report.sealed_at)+2000<Date.parse(approval.recorded_at)||Date.parse(receipt.recorded_at)+2000<Date.parse(report.sealed_at))fail('signed-copy chronology is invalid');
 const oldPrefix=path.posix.dirname(built.output)+'/',newPrefix=prep.directory+'/',expected=built.files.map(file=>({path:file.slice(oldPrefix.length),sha256:original.artifacts.find(item=>item.path===file)?.sha256}));
 if(JSON.stringify(prep.files)!==JSON.stringify(expected))fail('signing preparation no longer covers original file identities');
 sameLayout(report.files.map(file=>{if(!file.startsWith(newPrefix))throw Error('Signed player file escaped its folder');return{path:file.slice(newPrefix.length)};}),expected);
 for(const file of report.files){const old=oldPrefix+file.slice(newPrefix.length),identity=original.artifacts.find(item=>item.path===old);if(!signed.files.includes(file)&&ctx.hash(ctx.inside(root,file))!==identity?.sha256)fail('signed copy changed non-selected file: '+file);if(signed.files.includes(file))sameSigningPayload(ctx.inside(root,old),ctx.inside(root,file));}
 for(let i=0;i<signed.signatures.length;i++)if(requireArtifact(signed.signatures[i])){
  const proof=ctx.read(ctx.inside(root,signed.signatures[i])),file=signed.files[i],identity=receipt.artifacts.find(item=>item.path===file);
  if(!report.files.includes(file)||! /\.(exe|dll)$/i.test(file))fail('signature proof is not a selected player executable/library');
  const error=signatureError(proof,file,identity?.sha256,root,{fresh:ctx.fresh});if(error)fail(error);
  if(Date.parse(proof.checked_at)+2000<Date.parse(approval.recorded_at)||Date.parse(report.sealed_at)+2000<Date.parse(proof.checked_at))fail('signature verification must follow authorization and precede sealing');
 }
}
export function validateSignatureObservation(root,receipt,report,ctx,requireArtifact,fail){
 if(!ctx.fresh)return;
 const build=ctx.read(ctx.inside(root,'production/evidence/'+receipt.build_id+'.json')),built=ctx.read(ctx.inside(root,build.details.report));
 if(!Array.isArray(report.signature_reports)||!report.signature_reports.length){fail('signing needs actual hashed Windows signature reports');return;}
 const seen=new Set();
 for(const relative of report.signature_reports)if(requireArtifact(relative)){
  const proof=ctx.read(ctx.inside(root,relative)),identity=build.artifacts.find(item=>item.path===proof.relative_path);
  if(seen.has(proof.relative_path)||!built.files.includes(proof.relative_path)||! /\.(exe|dll)$/i.test(proof.relative_path||''))fail('signature reports need unique actual candidate executable/library paths');seen.add(proof.relative_path);
  const error=signatureError(proof,proof.relative_path,identity?.sha256,root);if(error)fail(error);
  if(Date.parse(proof.checked_at)+2000<Date.parse(report.started_at)||Date.parse(report.finished_at)+2000<Date.parse(proof.checked_at))fail('signature check must occur during this actual verification run');
 }
 if(!seen.has(built.output)||built.signing?.files?.some(file=>!seen.has(file)))fail('signature checks must cover the candidate entry point and every selected signed file');
}
export function verifySignedBuild(root,{id,files,supersedes=[]},{verifySignature=verifyWindowsSignature}={}){
 const {state,receipt:build,report:built,prefix,files:expected}=buildFacts(root,id),selected=selectedFiles(files||built.signing?.files.map(file=>file.slice(prefix.length)),expected,built.output.slice(prefix.length));
 if(built.signing?.files.some(file=>!selected.includes(file.slice(prefix.length))))throw Error('Verify every selected signed file on this candidate, not only a subset');
 const run='production/runs/signature-check-'+crypto.randomUUID(),snapshot=captureRequirements(root,state,'signing',{target:build.target,build_id:id,source_hash:build.source_hash}),snapshotPath=writeNew(root,run+'/requirements.json',snapshot),startedAt=new Date().toISOString(),signatureReports=[],failures=[];
 for(const file of selected)try{
  const relative=prefix+file,absolute=inside(root,relative),before=hash(absolute),proof={...verifySignature(absolute),relative_path:relative};
  signatureReports.push(writeNew(root,run+'/signature-'+signatureReports.length+'.json',proof));
  const error=signatureError(proof,relative,before,root);if(error||hash(absolute)!==before)throw Error(error||'File changed during signature verification');
  if(Date.parse(proof.checked_at)+2000<Date.parse(startedAt)||Date.parse(proof.checked_at)>Date.now()+2000)throw Error('Signature check timestamp is outside the actual run');
 }catch(error){failures.push(file+': '+error.message);}
 const inputCheck=verificationInputsCheck(root,read(inside(root,'production/studio-state.json')),snapshot,{target:build.target,build_id:id,source_hash:build.source_hash});
 failures.push(...inputCheck.errors);
 const finishedAt=new Date().toISOString(),reportPath=run+'/report.json';
 writeNew(root,reportPath,{schema_version:1,type:'signing',target:build.target,build_id:id,source_hash:build.source_hash,requirements_snapshot:snapshotPath,requirements_hash:snapshot.requirements_hash,started_at:startedAt,finished_at:finishedAt,observed_at:finishedAt,runtime:'tool',observer:'Windows Authenticode verifier',environment:'Windows signature check on '+os.hostname(),signature_reports:signatureReports,logs:signatureReports.length?signatureReports:[reportPath],scenarios:selected.map(file=>({id:'signature:'+file,expected:'Valid bound Authenticode signature',observed:failures.find(failure=>failure.startsWith(file+':'))||'Windows verification returned Valid',result:failures.some(failure=>failure.startsWith(file+':'))?'failed':'passed'})),failures});
 const receipt=newReceipt(root,{kind:'signing',target:build.target,owner:'Windows Authenticode verifier',status:'completed',result:failures.length?'failed':'passed',method:'automated',build_id:id,source_hash:build.source_hash,supersedes:Array.isArray(supersedes)?supersedes:String(supersedes).split(',').filter(Boolean),artifacts:[reportPath,snapshotPath,...signatureReports],inputs:[snapshotPath,'production/evidence/'+id+'.json'],details:{report:reportPath},notes:'Read-only signature verification. This is not a player journey, signing authorization, certificate purchase or publication.'});
 return {ok:!failures.length,receipt_id:receipt.id,errors:failures};
}
export function main(argv){
 const [command='help',...args]=argv,options={},allowed={help:[],prepare:['id','out','approver','reason','confirm-user-approval'],seal:['preparation','files'],verify:['id','files','supersedes']};
 if(!Object.hasOwn(allowed,command))throw Error('Use prepare, seal or verify');
 for(let i=0;i<args.length;i++){
  if(!args[i].startsWith('--'))throw Error('Expected --option: '+args[i]);const key=args[i].slice(2);
  if(key!=='project'&&!allowed[command].includes(key))throw Error('Unknown option for '+command+': '+args[i]);
  if(Object.hasOwn(options,key))throw Error('Duplicate option: '+key);
  if(key==='confirm-user-approval')options[key]=true;
  else{if(!args[i+1]||args[i+1].startsWith('--'))throw Error('Option needs a value: '+key);options[key]=args[++i];}
 }
 if(command==='help')return {commands:['prepare --id BUILD_ID --out Builds/signed-UNIQUE --approver NAME --reason TEXT --confirm-user-approval','seal --preparation production/runs/RUN/prepare.json --files Game.exe[,Library.dll]','verify --id SIGNED_BUILD_ID [--supersedes FAILED_ID[,ID]]'],note:'No signer, certificate installation, purchase or publication is automatic. Signature verification is read-only on Windows.'};
 const root=rootFrom(options.project);
 return command==='prepare'?prepareSignedCopy(root,{...options,confirm:options['confirm-user-approval']===true}):command==='seal'?sealSignedCopy(root,options):verifySignedBuild(root,options);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const result=main(process.argv.slice(2));console.log(JSON.stringify(result,null,2));if(result.ok===false)process.exitCode=1;
 }catch(error){console.log(JSON.stringify({ok:false,errors:[error.message]}));process.exitCode=1;}
}
