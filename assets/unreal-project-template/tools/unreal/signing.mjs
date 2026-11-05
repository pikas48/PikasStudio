import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {boundedPath,captureSource,packageInventory,fileHash} from './project-facts.mjs';
import {rootOf,readJson,freshJson,prepareParent,artifact,verifyArtifacts,permission,transaction,id,now,digest} from './records.mjs';
import {need,list,unique,timestamp,definitionHash} from './contract.mjs';
import {checkedState,currentCandidate,planObservation,recordObservation,receipt} from './studio-core.mjs';
import {inventory,sameFiles} from './player-inventory.mjs';
import {sameSigningPayload} from './pe-payload.mjs';

const script=path.join(path.dirname(fileURLToPath(import.meta.url)),'verify-signature.ps1');
function windowsSignature(file){need(process.platform==='win32','Use the actual Windows verification PC');return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-Path',file],{encoding:'utf8',windowsHide:true,timeout:120000}).replace(/^\uFEFF/,''));}
export function configureSigning(start,policy,options){
  const root=rootOf(start),approval=permission(options);list(policy?.files,'Exact files to sign');unique(policy.files.map(file=>file.toLowerCase()),'Signing files');
  policy.files.forEach(file=>{boundedPath(root,file);need(/\.(?:exe|dll)$/i.test(file),'Sign only selected PE executables/libraries');});
  need(typeof policy.entry_point==='string'&&policy.files.includes(policy.entry_point),'Include the actual bootstrap executable');
  list(policy.expected_thumbprints,'Approved publisher certificate identities');need(policy.expected_thumbprints.every(value=>/^[a-f0-9]{40}$/i.test(value)),'Use actual approved certificate thumbprints');need(typeof policy.timestamp_required==='boolean','Record actual timestamp policy');
  return transaction(root,'configure-signing',approval,state=>{
    need(state.plan.profile.signing,'Signing must be selected in the approved project profile');
    if(state.signing_policy){const {id:previousId,approval:previousApproval,...previous}=policyFacts(root,state);if(digest(previous)===digest(policy))return {ok:true,unchanged:true,policy_id:previousId};}
    need(state.stage!=='complete','Reopen the completed workflow with approval before changing its signing policy');const policyId=id('signing-policy'),relative='production/unreal/signing/'+policyId+'.json';freshJson(root,relative,{...policy,id:policyId,approval});state.signing_policy={id:policyId,...artifact(root,relative)};state.publication=null;for(const stage of ['release-candidate','ship-ready','launch','live'])delete state.approvals[stage];return {ok:true,policy_id:policyId};
  });
}
function policyFacts(root,state){need(state.signing_policy,'Configure the actual approved publisher/files first');verifyArtifacts(root,[state.signing_policy]);return readJson(root,state.signing_policy.path);}
export function prepareSignedCopy(start,{engineRoot,...options}){
  const root=rootOf(start),approval=permission(options),state=checkedState(root),parent=currentCandidate(root,state,{shipping:true}),policy=policyFacts(root,state);
  need(state.plan.profile.signing&&parent.producer==='managed-run','Prepare a separate copy of the original managed Shipping package');
  need(captureSource(root,{engineRoot}).source_hash===parent.source_hash,'Build current source before signing');
  const raw=parent.retained_artifacts.find(entry=>entry.original_path===parent.report.details.inventory),original=readJson(root,raw.path),source=boundedPath(root,original.folder),files=inventory(source),copyId=id('signed-copy'),folder='Builds/'+copyId+'/player';
  // inventory(source) already returns paths relative to source.
  const expected=files;
  for(const file of policy.files)need(expected.some(entry=>entry.path===file),'Signing selection is outside the actual package');
  for(const product of parent.report.details.products.filter(product=>product.type==='Executable')){
    const matches=expected.filter(entry=>/\.exe$/i.test(entry.path)&&entry.sha256===product.sha256);need(matches.length&&matches.every(entry=>policy.files.includes(entry.path)),'Include every actual target executable as well as the bootstrap');
  }
  prepareParent(root,folder);need(!fs.existsSync(boundedPath(root,folder)),'Signed-copy output must be fresh');fs.cpSync(source,boundedPath(root,folder),{recursive:true,errorOnExist:true,force:false});sameFiles(inventory(source),expected);sameFiles(inventory(boundedPath(root,folder)),expected);
  const record={schema_version:1,id:copyId,parent_build_id:parent.id,source_folder:original.folder,folder,files:expected,entry_point:policy.entry_point,policy_id:policy.id,requirements_hash:state.plan_hash,definition_hash:parent.definition_hash,source_hash:parent.source_hash,approval,prepared_at:now()},relative='production/unreal/signing/'+copyId+'.json';freshJson(root,relative,record);
  transaction(root,'prepare-signed-copy',{copy_id:copyId,...approval},current=>{need(current.candidate===parent.id&&current.signing_policy.id===policy.id,'Candidate/policy changed during copy preparation');current.signing_copies??={};current.signing_copies[copyId]=artifact(root,relative);});
  return {ok:true,copy_id:copyId,folder,files:policy.files,note:'Original retained. Apply the separately authorized signing method only to these copied files, then seal/verify; this command signs nothing.'};
}
function samePhysicalFile(left,right){
  if(typeof left!=='string'||!path.isAbsolute(left))return false;
  try{const a=fs.realpathSync.native(left),b=fs.realpathSync.native(right);return process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;}catch{return false;}
}
function proofOkay(proof,file,sha,policy){
  return proof&&proof.schema_version===1&&proof.type==='windows-authenticode'&&proof.tool==='Get-AuthenticodeSignature'&&proof.status==='Valid'&&proof.signature_type==='Authenticode'&&samePhysicalFile(proof.path,file)&&proof.file_sha256===sha&&policy.expected_thumbprints.some(value=>value.toLowerCase()===String(proof.signer_thumbprint).toLowerCase())&&typeof proof.timestamped==='boolean'&&(!policy.timestamp_required||proof.timestamped);
}
export function sealSignedCopy(start,copyId,{engineRoot,recheckOf=[],verify=windowsSignature,taskId}={}){
  const root=rootOf(start),state=checkedState(root),indexed=state.signing_copies?.[copyId];need(indexed,'Select an actual approved signed copy');verifyArtifacts(root,[indexed]);const copy=readJson(root,indexed.path),policy=policyFacts(root,state);
  need(copy.policy_id===policy.id&&copy.definition_hash===definitionHash(state.plan,'build'),'Signed-copy publisher policy/requirements changed');
  const parent=currentCandidate(root,{...state,candidate:copy.parent_build_id},{shipping:true});need(parent.source_hash===captureSource(root,{engineRoot}).source_hash,'Source changed after the original package');
  need(copy.entry_point===policy.entry_point,'Reprepare the signed copy with its approved launch entry point');
  const checks=['payload','trust','signer','payload-stability',...policy.files.flatMap(file=>['payload:'+file,'trust:'+file])],context={parent_build_id:parent.id,files:policy.files,...(taskId!==undefined?{task_id:taskId}:{})};
  const planned=planObservation(root,{kind:'signing',checks,actor:'Windows signature verifier',environment:'ShippingPackage',context,build_id:parent.id},{engineRoot}),runId=id('signing-run'),folder='production/runs/'+runId,started=now();
  transaction(root,'start-signature-verification',{run_id:runId},current=>{current.runs[runId]={id:runId,action:'signature-verification',status:'running',observation_plan:planned.observation_plan,pid:process.pid,pid_recorded_at:started,started_at:started};});
  const actual=inventory(boundedPath(root,copy.folder)),results=[],proofs=[],artifacts=[indexed.path];let payload=true,trust=true,sealedInventory;
  try{
    need(actual.length===copy.files.length&&actual.every(entry=>copy.files.some(original=>original.path===entry.path)),'Signed copy layout changed');
    for(const original of copy.files){
      const current=actual.find(entry=>entry.path===original.path),before=boundedPath(root,copy.source_folder+'/'+original.path),after=boundedPath(root,copy.folder+'/'+original.path);
      need(fileHash(before)===original.sha256,'Original package changed');
      if(!policy.files.includes(original.path)){need(current.sha256===original.sha256,'Unselected payload file changed');continue;}
      let imageOkay=true;try{sameSigningPayload(before,after);}catch{imageOkay=false;payload=false;}
      results.push({id:'payload:'+original.path,result:imageOkay?'passed':'failed',observation:imageOkay?'Original PE image preserved; only permitted signature fields differ':'Signed PE changed image bytes or has an unsupported layout'});
      let verified=false,proof;
      try{proof=verify(after);timestamp(proof.checked_at,'Actual signature verification time');verified=proofOkay(proof,after,current.sha256,policy)&&Date.parse(proof.checked_at)>=Date.parse(started)-2000&&fileHash(after)===current.sha256;}catch(error){proof={error:error.message};}
      const proofPath=folder+'/proof-'+proofs.length+'.json';freshJson(root,proofPath,proof);artifacts.push(proofPath);proofs.push({relative:original.path,proof:proofPath});trust&&=verified;
      results.push({id:'trust:'+original.path,result:verified?'passed':'failed',observation:verified?'Actual Windows Authenticode/publisher/timestamp checks match the copied file':'Actual Windows signature/publisher verification failed or was unavailable'});
    }
  }catch(error){payload=false;results.push({id:'layout',result:'failed',observation:error.message});}
  try{
    sealedInventory=packageInventory(root,copy.folder);
    sameFiles(sealedInventory.files.map(file=>({...file,path:file.path.slice(copy.folder.length+1)})),actual);
    sameFiles(inventory(boundedPath(root,copy.source_folder)),copy.files);
    results.push({id:'payload-stability',result:'passed',observation:'The complete original and verified signed payload stayed unchanged through verification'});
  }catch(error){payload=false;results.push({id:'payload-stability',result:'failed',observation:error.message});}
  for(const check of checks)if(!results.some(value=>value.id===check))results.push({id:check,result:check==='payload'?(payload?'passed':'failed'):check==='trust'||check==='signer'?(trust&&payload?'passed':'failed'):'blocked',observation:'Verified copied payload, actual selected publisher and Windows trust results'});
  const current=checkedState(root),policyStable=current.signing_policy?.id===policy.id;results.push({id:'signing-policy-stability',result:policyStable?'passed':'failed',observation:'Compared the actual pre/post signing policy'});
  const resultPath=folder+'/result.json';freshJson(root,resultPath,{schema_version:1,kind:'signing',method:'automated',result:results.every(value=>value.result==='passed')?'passed':'failed',actor:'Windows signature verifier',environment:'ShippingPackage',observation_plan:planned.observation_plan,started_at:started,finished_at:now(),context,checks:results,artifacts,details:{copy_id:copyId,policy_id:policy.id,proofs}});
  const signed=recordObservation(root,resultPath,{engineRoot,managed:true,runId,retryFailures:recheckOf});if(!signed.ok)return signed;
  const inventoryPath=folder+'/package.json';freshJson(root,inventoryPath,sealedInventory);
  const targetPlan=planObservation(root,{kind:'build',checks:['signed-derivative'],actor:'Signed-copy sealer',environment:'ShippingPackage',context:{parent_build_id:parent.id},build_id:parent.id},{engineRoot}),buildRun=id('seal-run'),sealStarted=now();
  transaction(root,'start-signed-derivative',{run_id:buildRun},current=>{current.runs[buildRun]={id:buildRun,action:'signed-copy-seal',status:'running',observation_plan:targetPlan.observation_plan,pid:process.pid,pid_recorded_at:sealStarted,started_at:sealStarted};});
  const derivativePath=folder+'/derivative.json';freshJson(root,derivativePath,{schema_version:1,kind:'build',method:'automated',result:'passed',actor:'Signed-copy sealer',environment:'ShippingPackage',observation_plan:targetPlan.observation_plan,started_at:now(),finished_at:now(),context:{parent_build_id:parent.id},checks:[{id:'signed-derivative',result:'passed',observation:'Sealed the verified signature-only derivative; original retained'}],artifacts:[inventoryPath],details:{entry_point:copy.entry_point,target:parent.report.details.target,products:parent.report.details.products,inventory:inventoryPath,parent_build_id:parent.id,signing_receipt_id:signed.receipt_id,copy_id:copyId,policy_id:policy.id}});
  const build=recordObservation(root,derivativePath,{engineRoot,managed:true,runId:buildRun});return {...build,signing_receipt_id:signed.receipt_id,note:'Verified signed derivative sealed. Select it explicitly, then renew affected player/install and release approvals.'};
}
export function validateSignedCandidate(root,state,value){
  need(value.producer==='signed-copy','Signing selected: the final candidate must be the verified signed copy');const detail=value.report.details,policy=policyFacts(root,state);need(detail.policy_id===policy.id,'Signed candidate uses an old publisher policy');
  const signing=receipt(root,state,detail.signing_receipt_id);need(!state.retired[signing.id]&&signing.kind==='signing'&&signing.result==='passed'&&signing.report.details.policy_id===policy.id,'Matching actual signature verification is missing');
  const indexed=state.signing_copies?.[detail.copy_id];need(indexed,'Signed-copy preparation is missing');verifyArtifacts(root,[indexed]);const copy=readJson(root,indexed.path),actual=inventory(boundedPath(root,copy.folder));
  need(copy.entry_point===policy.entry_point&&detail.entry_point===policy.entry_point,'Signed candidate entry point differs from the approved launcher');
  need(actual.length===copy.files.length&&actual.every(entry=>copy.files.some(original=>original.path===entry.path)),'Signed candidate layout changed');
  const parent=receipt(root,state,detail.parent_build_id);need(!state.retired[parent.id]&&parent.producer==='managed-run'&&parent.result==='passed'&&parent.source_hash===value.source_hash&&parent.definition_hash===value.definition_hash,'Signed derivative does not match its original source/build requirements');
  for(const original of copy.files){
    const current=actual.find(entry=>entry.path===original.path),before=boundedPath(root,copy.source_folder+'/'+original.path),after=boundedPath(root,copy.folder+'/'+original.path);need(fileHash(before)===original.sha256,'Original payload was changed');
    if(!policy.files.includes(original.path)){need(current.sha256===original.sha256,'Unselected signed-copy payload changed');continue;}
    sameSigningPayload(before,after);const proofEntry=signing.report.details.proofs.find(entry=>entry.relative===original.path);need(proofEntry,'Missing per-file Windows trust proof');const retained=signing.retained_artifacts.find(entry=>entry.original_path===proofEntry.proof);need(retained,'Signature proof is not retained');const proof=readJson(root,retained.path);need(proofOkay(proof,after,current.sha256,policy),'Bound actual Windows/publisher proof no longer matches');
  }
  return true;
}
export function main(argv){
  const [command,...args]=argv,options={},allowed={configure:['file','confirm-user-approval','approver','reason'],prepare:['engine-root','confirm-user-approval','approver','reason'],seal:['id','engine-root','recheck-of','task-id']};need(Object.hasOwn(allowed,command),'Use configure, prepare or seal');
  for(let i=0;i<args.length;i++){const key=args[i].startsWith('--')?args[i].slice(2):null;need(key&&(key==='project'||allowed[command].includes(key))&&!(key in options),'Unknown/duplicate signing option');if(key==='confirm-user-approval')options[key]=true;else{need(args[i+1]&&!args[i+1].startsWith('--'),'Signing option needs a value');options[key]=args[++i];}}
  const root=rootOf(options.project||process.cwd()),context={confirm:options['confirm-user-approval']===true,approver:options.approver,reason:options.reason,engineRoot:options['engine-root']};
  if(command==='configure')return configureSigning(root,readJson(root,options.file),context);
  if(command==='prepare')return prepareSignedCopy(root,context);
  return sealSignedCopy(root,options.id,{...context,recheckOf:options['recheck-of']?.split(',')||[],taskId:options['task-id']});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(main(process.argv.slice(2)),null,2));}catch(error){console.log(JSON.stringify({ok:false,errors:[error.message],shipment_ready:false},null,2));process.exitCode=1;}
}
