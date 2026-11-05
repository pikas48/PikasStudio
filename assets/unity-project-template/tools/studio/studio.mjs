import fs from 'node:fs';
import {validUtc} from './utc.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {read,inside,rootFrom,validateState,validateReceipt,evaluateGate,exclusive,atomic,writeState,newReceipt,sourceFiles,sourceIdentity,stages,stageIndex,currentGate,evidenceGate,requirements,requirementTargets,hash,schemaErrors,stateSchema,validationPass} from './lib.mjs';
import {nonWaivable} from './evidence.mjs';
import {traceCheck,assetCheck,contentCheck,foundationCheck,defectCheck} from './project-checks.mjs';
import {nextAction} from './guide.mjs';
import {requirementDefinitions,requirementsCheck,definitionHash,buildPlan,captureRequirements,verificationInputsCheck,baselineErrors,requiredAcceptanceErrors,defectDefinition} from './requirements.mjs';
import {publicationIdentity} from './delivery.mjs';
import {resolvePackage,validatePackageExport} from './package-identity.mjs';
import {prototypeDispositionErrors} from './experiments.mjs';
import {captureOwnership} from './ownership.mjs';
import {ownerAlive} from './process-owner.mjs';

const readOnlyCommands=new Set(['validate','doctor','next','recovery-plan','gate-check','ready-check','trace-check','asset-check','content-check','defect-check','foundation-check','verify','requirements-check','verification-inputs','build-plan','package-identity','ownership-proof']);
const approvalOptions=['approver','reason','confirm-user-approval'];
const commandOptions={
 help:[],validate:[],doctor:[],next:[],'recovery-plan':[],
 'gate-check':['gate'],'ready-check':[],'trace-check':['strict'],'asset-check':['strict'],'content-check':['strict'],'defect-check':['gate','strict'],'foundation-check':[],verify:['skip-unity'],
 'resolve-prototype':['ids','review','outcome',...approvalOptions],
 'recover-requirements':['retire-ids',...approvalOptions],'recover-write-lock':['reason','confirm-user-approval'],
 'retire-evidence':['ids','id',...approvalOptions],'select-channels':['channels',...approvalOptions],
 'configure-profile':['file','project-name','engine-version','confirm-user-approval'],
 'record-decision':['kind','gate','reason','approver','criterion','risk','scope','review-at','file'],
 waive:['gate','criterion','scope','review-at','risk',...approvalOptions],reopen:['gate','risk',...approvalOptions],
 'editor-lock':['action','owner','ttl-seconds','confirm-stale','confirm-release'],advance:['gate',...approvalOptions],'begin-launch':approvalOptions,
 receipt:['spec'],'update-state':['file','revision','scope-decision'],snapshot:['out'],candidate:['target','id'],
 'requirements-check':[],'approve-requirements':approvalOptions,'requirements-snapshot':['kind','report','out'],'verification-inputs':['snapshot','report'],
 'build-plan':['target'],'import-package-export':['report'],'package-identity':['id','license-file'],'ownership-proof':['file'],'ownership-snapshot':['id','out'],
 handoff:['task','file'],migrate:['confirm']
};
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const scopeChangeHash=(before,after)=>definitionHash(canonical({before:{scope:before.scope,budgets:before.budgets},after:{scope:after.scope,budgets:after.budgets}}));
const booleanOptions=new Set(['confirm-user-approval','confirm','confirm-stale','confirm-release','strict','skip-unity']);
export function main(argv){return readOnlyCommands.has(argv[0])?validationPass(()=>mainInner(argv)):mainInner(argv);}
function mainInner(argv){
 const [command='help',...rest]=argv,options={};
 if(!Object.hasOwn(commandOptions,command))throw Error('Unknown Unity studio command: '+command);
 for(let i=0;i<rest.length;i++){
  if(command==='editor-lock'&&i===0&&!rest[i].startsWith('--')){options.action=rest[i];continue;}
  if(!rest[i].startsWith('--'))throw Error('Expected --option: '+rest[i]);
  const key=rest[i].slice(2);
  if(key!=='project'&&!commandOptions[command].includes(key))throw Error('Unknown option for '+command+': '+rest[i]);
  if(Object.hasOwn(options,key))throw Error('Duplicate option: '+key);
  if(booleanOptions.has(key))options[key]=true;
  else{if(!rest[i+1]||rest[i+1].startsWith('--'))throw Error('Option needs a value: '+key);options[key]=rest[++i];}
 }
 if(command==='help')return {commands:[
  'validate','doctor','next','recovery-plan',
  'resolve-prototype --ids FAILED_ID --review RECEIPT_ID --outcome pivot|discard --approver NAME --reason TEXT --confirm-user-approval',
  'recover-requirements --retire-ids OPTIONAL_ID_A,ID_B --approver NAME --reason TEXT --confirm-user-approval',
  'recover-write-lock --reason TEXT --confirm-user-approval',
  'retire-evidence --ids ID_A,ID_B --approver NAME --reason TEXT --confirm-user-approval',
  'select-channels --channels direct,steam --approver NAME --reason TEXT --confirm-user-approval',
  'configure-profile --file profile.json --project-name NAME --engine-version VERSION --confirm-user-approval',
  'record-decision --kind scope|pivot --gate GATE --reason TEXT --approver NAME [--file EXACT_SCOPE_PROPOSAL.json]',
  'waive --gate GATE --criterion ID --scope TARGET --review-at UTC --confirm-user-approval',
  'reopen --gate NAME --approver NAME --reason TEXT --confirm-user-approval',
  'editor-lock acquire|release --owner NAME','gate-check --gate NAME',
  'advance --gate NAME --approver NAME --reason TEXT --confirm-user-approval',
  'ready-check','begin-launch --approver NAME --reason TEXT --confirm-user-approval',
  'receipt --spec project-relative.json','update-state --file candidate.json --revision N',
  'snapshot --out relative.json','candidate --target TARGET --id BUILD_RECEIPT',
  'requirements-check','approve-requirements --approver NAME --reason TEXT --confirm-user-approval',
  'requirements-snapshot --kind KIND --report planned-report.json --out snapshot.json',
  'verification-inputs --snapshot pre-run.json --report planned-report.json',
  'build-plan --target StandaloneWindows64','import-package-export --report production/runs/RUN/packages.json',
  'package-identity --id PACKAGE_ID --license-file RECORD',
  'ownership-proof --file REVIEWED_LICENSE_RECORD',
  'ownership-snapshot --id BUILD_ID --out production/runs/RUN/ownership.json',
  'trace-check','asset-check','content-check','defect-check','foundation-check','verify --skip-unity',
  'handoff --task ID --file note.md','migrate --confirm'
 ],note:'See docs/guided-development.md and docs/studio-operations.md. Optional signed-copy preparation/sealing/verification uses tools/studio/signing.mjs help. Approval records authorization, not authentication.'};
 const root=rootFrom(options.project||process.cwd()),file=inside(root,'production/studio-state.json');
 let state=read(file);
 if(command==='ownership-proof'){
  if(!options.file)throw Error('--file needs the actual reviewed license/ownership record');
  return {ok:true,license_file:options.file,license_sha256:hash(inside(root,options.file)),note:'Read-only proof identity, not permission or a license review.'};
 }
 if(command==='ownership-snapshot'){
  if(!options.id||!options.out||!String(options.out).startsWith('production/runs/'))throw Error('--id BUILD_ID and a fresh --out under production/runs are required');
  const snapshot=captureOwnership(root,state,options.id),destination=inside(root,options.out);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.writeFileSync(destination,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});
  return {ok:true,path:options.out,...snapshot};
 }
 if(command==='requirements-snapshot'){
  if(!options.kind||!options.report)throw Error('--kind and a planned --report with target/build/coverage are required');
  const snapshot=captureRequirements(root,state,options.kind,read(inside(root,options.report)));
  if(options.out){const destination=inside(root,options.out);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.writeFileSync(destination,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx'});}
  return {ok:true,...snapshot};
 }
 if(command==='verification-inputs'){
  if(!options.snapshot||!options.report)throw Error('--snapshot and --report need the original pre-run plan and coverage');
  return verificationInputsCheck(root,state,read(inside(root,options.snapshot)),read(inside(root,options.report)));
 }
 if(command==='build-plan')return {ok:true,...buildPlan(root,options.target||'StandaloneWindows64')};
 if(command==='resolve-prototype')return exclusive(root,()=>{
  if(state.stage!=='prototype'||!options.ids||!options.review||!['pivot','discard'].includes(options.outcome)||!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Prototype disposition needs failed --ids, --review receipt, --outcome pivot|discard, approver, reason and explicit user approval in the prototype stage');
  const invalid=validateState(root,state);if(invalid.length)throw Error(invalid.join('\n'));
  const ids=[...new Set(String(options.ids).split(',').filter(Boolean))],review=read(inside(root,'production/evidence/'+options.review+'.json'));
  if(!ids.length||read(inside(root,review.details.report)).outcome!==options.outcome)throw Error('Disposition outcome must match its actual decision review');
  for(const id of ids){const failure=read(inside(root,'production/evidence/'+id+'.json'));const errors=prototypeDispositionErrors(root,state,failure,review);if(errors.length)throw Error(errors.join('\n'));}
  const revision=state.revision,at=new Date().toISOString();
  for(const id of ids)state.decisions.push({id:'prototype-disposition-'+crypto.randomUUID(),kind:'pivot',gate:'prototype',criterion:'prototype-failure:'+id,approver:options.approver,reason:options.reason,risk:'Negative experiment preserved; this does not claim the mechanic works or replace slice verification',scope:review.id,recorded_at:at,review_at:null});
  writeState(root,state,revision);return {ok:true,resolved:ids,outcome:options.outcome,note:'Failed observations retained as a negative hypothesis, not changed into a pass. Scope changes and stage advancement still need their own approval and actual slice verification.'};
 });
 if(command==='import-package-export')return exclusive(root,()=>{
  if(!options.report)throw Error('--report required');
  const report=validatePackageExport(root,options.report);
  atomic(inside(root,'production/package-resolutions.json'),{schema_version:1,report:options.report,sha256:hash(inside(root,options.report))});
  return {ok:true,packages:report.packages.length,note:'Read-only Editor facts imported as portable run records; no package or license was changed.'};
 });
 if(command==='package-identity'){
  if(!options.id||!options['license-file'])throw Error('--id and --license-file required');
  const manifest=read(inside(root,'Packages/manifest.json')),lockFile=inside(root,'Packages/packages-lock.json'),locked=fs.existsSync(lockFile)?read(lockFile).dependencies||{}:{};
  const reference=manifest.dependencies?.[options.id]||locked[options.id]?.version;if(!reference)throw Error('Package is not a direct or locked project dependency');
  const active=resolvePackage(root,options.id,reference,locked[options.id]);
  return {ok:true,package_identity:{name:active.name,version:active.version,reference:active.reference,lock_hash:active.lock_hash,metadata:active.path,metadata_sha256:hash(inside(root,active.path)),license_sha256:hash(inside(root,options['license-file'])),...(active.resolution_report?{resolution_report:active.resolution_report,resolution_sha256:active.resolution_sha256}:{})},note:'Read-only identity collection, not proof of license rights. Review the actual provider/ownership record.'};
 }
 if(command==='requirements-check')return requirementsCheck(root,state,{required:stageIndex(state.stage)>=stageIndex('production')});
 if(command==='approve-requirements')return exclusive(root,()=>{
  if(!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Explain the exact content/check/build-plan changes and provide approver, reason and explicit user approval');
  const invalid=validateState(root,state);if(invalid.length)throw Error(invalid.join('\n'));
  const revision=state.revision,id='requirements-'+crypto.randomUUID(),definitions=requirementDefinitions(root,state),at=new Date().toISOString();
  const acceptanceErrors=requiredAcceptanceErrors(state,definitions);if(acceptanceErrors.length)throw Error(acceptanceErrors.join('\n'));
  if(state.requirements_baseline&&requirementsCheck(root,state).ok)return {ok:true,updated:false,stage:state.stage,revision:state.revision,note:'Requirements are unchanged; approvals and progress were preserved.'};
  const affected='production';
  if(state.gates[affected]?.status==='passed'){
   state.gate_history.push({reopened_at:at,gate:affected,reason:options.reason,gates:structuredClone(state.gates),candidate_builds:{...state.candidate_builds},requirements_baseline:structuredClone(state.requirements_baseline||null)});
   for(const name of stages.slice(stageIndex(affected)))if(state.gates[name])state.gates[name]={status:'pending',evidence:[],approval:null};state.stage=affected;state.milestone=affected;
  }
  state.decisions.push({id,kind:'scope',gate:affected,criterion:'requirements:'+definitionHash(definitions),approver:options.approver,reason:options.reason,risk:'Affected checks and milestone approvals must be renewed',scope:'project requirements',recorded_at:at,review_at:null});
  saveRequirements(root,state,id,definitions);writeState(root,state,revision);return {ok:true,stage:state.stage,baseline:state.requirements_baseline,note:'Old records preserved; repeat affected checks and update coverage before renewing approvals.'};
 });
 if(command==='recover-requirements')return exclusive(root,()=>{
  if(!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Requirements recovery needs explicit approval after reviewing the current full finish line, approver and reason');
  if(!state.requirements_baseline||!baselineErrors(root,state).length)throw Error('No damaged requirements snapshot; restore the original or use approve-requirements for an actual change');
  const originalState=structuredClone(state),candidate=structuredClone(state);
  const ids=String(options['retire-ids']||'').split(',').map(id=>id.trim()).filter(Boolean);
  const retired=ids.length?retirementPlan(root,state,ids):new Set();
  if(retired.size)retireFromState(root,candidate,retired,options.reason,{archive:false,approver:options.approver});
  candidate.requirements_baseline=null;
  const invalid=validateState(root,candidate);if(invalid.length)throw Error('Repair other damaged records first, or explicitly include every affected receipt with --retire-ids: '+invalid.join('; '));
  const definitions=requirementDefinitions(root,state),backup='production/recovery/requirements-'+crypto.randomUUID()+'.json',at=new Date().toISOString(),id='requirements-recovery-'+crypto.randomUUID(),revision=state.revision;
  if(stageIndex(candidate.stage)>=stageIndex('production')){const errors=requiredAcceptanceErrors(candidate,definitions);if(errors.length)throw Error(errors.join('\n'));}
  let original=null;try{original=fs.readFileSync(inside(root,state.requirements_baseline.path),'utf8');}catch{}
  atomic(inside(root,backup),{state:originalState,original_snapshot_text:original,retired:[...retired],approver:options.approver,reason:options.reason,at});
  state=candidate;
  const early=stageIndex(state.stage)<stageIndex('production'),affected=early?state.stage:'production';
  state.gate_history.push({reopened_at:at,gate:affected,reason:'Requirements recovery'+(retired.size?' and explicitly approved receipt retirement':'')+': '+options.reason,gates:originalState.gates,candidate_builds:originalState.candidate_builds,requirements_baseline:originalState.requirements_baseline});
  for(const name of stages.slice(stageIndex(affected)))if(state.gates[name])state.gates[name]={status:'pending',evidence:[],approval:null};
  state.stage=affected;state.milestone=affected;state.requirements_baseline=null;
  state.decisions.push({id,kind:'scope',gate:affected,criterion:'requirements:'+definitionHash(definitions),approver:options.approver,reason:options.reason,risk:'Recovered definitions require renewed checks and approvals',scope:'requirements recovery',recorded_at:at,review_at:null});
  if(!early)saveRequirements(root,state,id,definitions);writeState(root,state,revision);
  return {ok:true,backup,retired:[...retired],stage:state.stage,note:'Original records preserved. Only explicitly selected receipts and their dependents were retired. The reviewed finish line was recovered, not certified; repeat affected checks and obtain renewed milestone approvals.'};
 });
 if(command==='select-channels')return exclusive(root,()=>{
  const channels=[...new Set(String(options.channels||'').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean))];
  if(!channels.length||channels.some(value=>!['direct','steam','epic','microsoft-store'].includes(value)))throw Error('Select Windows channels: direct, steam, epic or microsoft-store');
  if(!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Channel selection needs explicit approval, approver and reason; it never authorizes accounts, SDKs or publication');
  const invalid=validateState(root,state);if(invalid.length)throw Error(invalid.join('\n'));
  if(definitionHash([...state.profile.storefronts].sort())===definitionHash([...channels].sort()))return {ok:true,updated:false,stage:state.stage};
  const revision=state.revision,at=new Date().toISOString(),id='channels-'+crypto.randomUUID();
  state.gate_history.push({reopened_at:at,gate:'release-candidate',reason:'Delivery choices: '+options.reason,gates:structuredClone(state.gates),candidate_builds:{...state.candidate_builds},requirements_baseline:structuredClone(state.requirements_baseline||null)});
  state.profile.storefronts=channels;
  for(const name of stages.slice(stageIndex('release-candidate')))if(state.gates[name])state.gates[name]={status:'pending',evidence:[],approval:null};
  if(stageIndex(state.stage)>=stageIndex('release-candidate')){state.stage='release-candidate';state.milestone=state.stage;}
  state.decisions.push({id,kind:'scope',gate:'release-candidate',criterion:'delivery-channels',approver:options.approver,reason:options.reason,risk:'Check chosen store requirements and renew affected release approval; SDK changes need a fresh candidate',scope:'Windows channels: '+channels.join(', '),recorded_at:at,review_at:null});
  writeState(root,state,revision);return {ok:true,updated:true,stage:state.stage,channels,note:'Concept, production records and candidate retained. Check current store requirements; renew release/delivery approval. No account, SDK, upload or publication was performed.'};
 });
 if(command==='recover-write-lock'){
  if(!options['confirm-user-approval']||!options.reason)throw Error('Explicit confirmation and --reason required');
  const guard=inside(root,'production/.studio-recovery.lock'),fd=fs.openSync(guard,'wx');
  try{
  fs.writeFileSync(fd,JSON.stringify({pid:process.pid,at:new Date().toISOString()}));
  const lock=inside(root,'production/.studio-write.lock');if(!fs.existsSync(lock))return{ok:true,recovered:false};
  const fingerprint=hash(lock);
  const lease=read(lock);if(!Number.isInteger(lease.pid)||lease.pid<1||!validUtc(lease.at))throw Error('Malformed lock: inspect manually; cannot establish a dead writer');
  if(ownerAlive(lease))throw Error('Writer PID is still alive; refusing recovery');
  const backup='production/recovery/lock-'+crypto.randomUUID()+'.json';atomic(inside(root,backup),{lease,reason:options.reason,at:new Date().toISOString()});if(hash(lock)!==fingerprint)throw Error('Writer lock changed during recovery');fs.unlinkSync(lock);return{ok:true,recovered:true,backup};
  }finally{fs.closeSync(fd);fs.unlinkSync(guard);}
 }
 if(command==='recovery-plan'){
  const damaged=[];for(const id of state.evidence||[])try{const receiptFile=inside(root,'production/evidence/'+id+'.json'),r=read(receiptFile);const errors=validateReceipt(root,r);if(r.id!==id||hash(receiptFile)!==state.evidence_integrity[id])errors.push('Receipt identity/integrity differs');if(errors.length)damaged.push({id,errors});}catch(error){damaged.push({id,errors:[error.message]});}
  const requirements=baselineErrors(root,state);
  return{ok:true,damaged,proposed_ids:damaged.map(r=>r.id),requirements_recovery:requirements.length?{errors:requirements,snapshot:state.requirements_baseline,combined_retire_ids:damaged.map(r=>r.id),recommended:'Restore originals first. If impossible, review the full finish line and explicitly authorize recover-requirements, adding --retire-ids for reviewed damaged receipts when both kinds of damage coexist.'}:null,errors:validateState(root,state),note:'Read-only. No records are automatically retired. Explain reopened milestones and mandatory fresh rechecks before approval; unreadable or untrusted receipt metadata may require wider revalidation. Combined recovery needs explicit approval of both requirements and named retirement. Neither certifies the game.'};
 }
 if(command==='retire-evidence')return exclusive(root,()=>{
  const ids=String(options.ids||options.id||'').split(',').filter(Boolean);
  if(!ids.length||ids.some(id=>!state.evidence.includes(id))||!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Registered --ids ID,ID (or --id), approver, reason and explicit confirmation required');
  const retired=retirementPlan(root,state,ids);
  const backup='production/recovery/evidence-'+crypto.randomUUID()+'.json';
  atomic(inside(root,backup),{state,retired:[...retired],approver:options.approver,reason:options.reason,at:new Date().toISOString()});
  retireFromState(root,state,retired,options.reason,{approver:options.approver});
  const revision=state.revision;writeState(root,state,revision);return{ok:true,retired:[...retired],backup,note:'Original receipts and artifacts were not deleted. Use next for mandatory post-recovery rechecks, then renew affected evidence and approvals; retirement did not repair the game.'};
 });
 if(command==='editor-lock')return exclusive(root,()=>{
  const lock=inside(root,'production/.editor-writer.lock'),action=options.action,owner=options.owner||'codex';
  if(action==='acquire'){
   if(!options.owner)throw Error('--owner is required');
   if(fs.existsSync(lock)){
    const current=read(lock);if(Date.parse(current.expires_at)>Date.now())throw Error('Editor writer lock is held by '+current.owner+' until '+current.expires_at);
    if(!options['confirm-stale'])throw Error('Lock is expired; pass --confirm-stale after checking no Editor/MCP writer is active');
   }
   const seconds=Math.min(86400,Math.max(60,Number(options['ttl-seconds']||3600)));fs.writeFileSync(lock,JSON.stringify({owner,acquired_at:new Date().toISOString(),expires_at:new Date(Date.now()+seconds*1000).toISOString()},null,2)+'\n',{flag:'w'});return{ok:true,owner,expires_at:JSON.parse(fs.readFileSync(lock)).expires_at};
  }
  if(action==='release'){
   if(!fs.existsSync(lock))return{ok:true,released:false};const current=read(lock);if(current.owner!==owner&&!options['confirm-release'])throw Error('Only the lock owner can release it, or pass --confirm-release after checking the writer');fs.unlinkSync(lock);return{ok:true,released:true};
  }
  throw Error('Use editor-lock acquire or release');
 });
 if(command==='migrate'){
  if(state?.schema_version===3)return{ok:true,migrated:false,note:'Already uses schema 3.'};
  if(![1,2].includes(state?.schema_version))throw Error('Only schema 1 or 2 projects can be migrated');
  if(!options.confirm)throw Error('Review docs/studio-operations.md; pass --confirm to preserve legacy state and reset unverified gates.');
  return exclusive(root,()=>{
   if(definitionHash(read(inside(root,'production/studio-state.json')))!==definitionHash(state))throw Error('Concurrent update; reread legacy records before migration');
   const initial=read(path.join(path.dirname(fileURLToPath(import.meta.url)),'schemas/initial-state.json'));
   const backup='production/migrations/v'+state.schema_version+'-'+crypto.randomUUID()+'.json';atomic(inside(root,backup),state);
   initial.project={name:state.project?.name||'',engine:'Unity',engine_version:state.project?.engine_version||''};
   for(const key of ['scope','budgets','current_work','profile','risks'])if(state[key])initial[key]=state[key];
   initial.profile.configured=false;
   initial.milestone='migration-review';
   initial.blockers=['Review legacy records at '+backup+'; re-register verified evidence and approve gates.'];
   const errors=schemaErrors(initial,stateSchema);if(errors.length)throw Error(errors.join('\n'));
   atomic(file,initial);return{migrated:true,backup,note:'Legacy records retained, not trusted as verified evidence. Profile and gates require review.'};
  });
 }
 if(command==='validate')return{ok:validateState(root,state).length===0,errors:validateState(root,state)};
 if(command==='doctor'){
  const errors=validateState(root,state);
  for(const rel of ['Assets','Packages/manifest.json','ProjectSettings/ProjectVersion.txt'])if(!fs.existsSync(inside(root,rel)))errors.push('Missing '+rel);
  const versionFile=inside(root,'ProjectSettings/ProjectVersion.txt');
  const version=fs.existsSync(versionFile)?fs.readFileSync(versionFile,'utf8').match(/m_EditorVersion: (.+)/)?.[1]:null;
  if(state.project.engine_version && version && version!==state.project.engine_version)errors.push('Editor version differs from recorded project version');
  const lock=fs.existsSync(inside(root,'Temp/UnityLockfile'));
  let active_editor=false;
  if (lock && process.platform==='win32') {
   try { const output=execFileSync('powershell.exe',['-NoProfile','-Command','Get-CimInstance Win32_Process -Filter "Name=\'Unity.exe\'" | Select-Object -ExpandProperty CommandLine'],{encoding:'utf8'}); active_editor=output.toLowerCase().includes(root.toLowerCase()); } catch {}
  }
  const writeLock=inside(root,'production/.studio-write.lock');let writer=null;try{if(fs.existsSync(writeLock))writer=read(writeLock);}catch{writer={malformed:true};}
  return{ok:errors.length===0,errors,node:process.version,unity:version,editor_lock:lock,active_editor,studio_writer:writer,profile_configured:state.profile.configured,note:'Does not establish Unity/MCP availability. Use recover-write-lock only for a confirmed dead writer.'};
 }
 if(command==='snapshot'){
  if(!options.out)throw Error('--out required');
  const result={schema_version:1,recorded_at:new Date().toISOString(),files:sourceFiles(root)};
  result.source_hash=crypto.createHash('sha256').update(JSON.stringify(result.files)).digest('hex');
  const dest=inside(root,options.out);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  return{ok:true,path:options.out,source_hash:result.source_hash};
 }
 if(command==='receipt'){
  if(!options.spec)throw Error('--spec required');
  return{ok:true,receipt:newReceipt(root,read(inside(root,options.spec)))};
 }
 if(command==='configure-profile')return exclusive(root,()=>{
  if(!options.file||!options['confirm-user-approval'])throw Error('--file and explicit user confirmation are required');
  const supplied=read(inside(root,options.file));const {name,...profile}=supplied;
  if(Object.values(state.gates).some(g=>g.status==='passed'))throw Error('Reopen concept before changing the approved profile or engine/platform identity');
  state.profile={...profile,configured:true};
  state.project.name=options['project-name']||name||state.project.name;
  state.project.engine_version=options['engine-version']||state.project.engine_version;
  if(!state.project.name||!state.project.engine_version)throw Error('--project-name and --engine-version are required (or present in profile file)');
  const revision=state.revision;writeState(root,state,revision);return{ok:true,profile:state.profile,revision:state.revision};
 });
 if(command==='record-decision')return exclusive(root,()=>{
  const allowed=['scope','pivot','reopen'];if(!allowed.includes(options.kind)||!options.gate||!options.reason||!options.approver)throw Error('--kind, --gate, --reason and --approver are required');
  let scope_change_hash;
  if(options.kind==='scope'){if(!options.file)throw Error('Scope approval requires --file with the exact proposed scope/budgets');const proposed=read(inside(root,options.file));const errors=[...schemaErrors(proposed.scope,stateSchema.properties.scope),...schemaErrors(proposed.budgets,stateSchema.properties.budgets)];if(errors.length)throw Error(errors.join('\n'));scope_change_hash=scopeChangeHash(state,proposed);}
  const revision=state.revision,id='decision-'+crypto.randomUUID();state.decisions.push({id,...(scope_change_hash?{scope_change_hash}:{}),kind:options.kind,gate:options.gate,criterion:options.criterion||null,approver:options.approver,reason:options.reason,risk:options.risk||'Review during next milestone',scope:options.scope||'project',recorded_at:new Date().toISOString(),review_at:options['review-at']||null});writeState(root,state,revision);return{ok:true,id,revision:state.revision};
 });
 if(command==='waive')return exclusive(root,()=>{
  if(nonWaivable.includes(options.criterion))throw Error('This criterion cannot be waived');
  if(!options.gate||!options.criterion||!options.scope||!options['review-at']||!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Gate, criterion, scope, review date, approver, reason and explicit confirmation are required');
  if(!validUtc(options['review-at'])||Date.parse(options['review-at'])<=Date.now())throw Error('--review-at must be a future UTC timestamp');
  let definition;
  if(String(options.criterion).startsWith('defect:')){const items=read(inside(root,'production/defects.json')).items,matches=Array.isArray(items)?items.filter(item=>item.id===String(options.criterion).slice(7)):[];if(matches.length!==1||matches[0].severity!=='major'||matches[0].target!==options.scope)throw Error('Bug exceptions need one actual major defect and its matching target; blocker/critical bugs cannot be waived');definition=defectDefinition(matches[0]);}
  const revision=state.revision,id='waiver-'+crypto.randomUUID();state.decisions.push({id,kind:'waiver',gate:options.gate,criterion:options.criterion,approver:options.approver,reason:options.reason,risk:options.risk||'Accepted by user',scope:options.scope,recorded_at:new Date().toISOString(),review_at:options['review-at'],...(definition?{defect_definition:definition}:{})});writeState(root,state,revision);return{ok:true,id,revision:state.revision};
 });
 if(command==='reopen')return exclusive(root,()=>{
  const gate=options.gate;if(!gate||state.gates[gate]?.status!=='passed'||stageIndex(gate)>stageIndex(state.stage)||!options.approver||!options.reason||!options['confirm-user-approval'])throw Error('Choose an earlier passed gate and provide explicit approval, approver, and reason');
  const revision=state.revision,id='reopen-'+crypto.randomUUID(),at=new Date().toISOString();
  state.gate_history.push({reopened_at:at,gate,reason:options.reason,gates:JSON.parse(JSON.stringify(state.gates)),candidate_builds:{...state.candidate_builds},requirements_baseline:structuredClone(state.requirements_baseline||null)});
  state.decisions.push({id,kind:'reopen',gate,criterion:null,approver:options.approver,reason:options.reason,risk:options.risk||'Downstream gates must be revalidated',scope:'stage',recorded_at:at,review_at:null});
  for(const name of stages.slice(stageIndex(gate)))if(state.gates[name])state.gates[name]={status:'pending',evidence:[],approval:null};
  state.stage=gate;state.milestone=gate;state.candidate_builds={};if(stageIndex(gate)<=stageIndex('vertical-slice'))state.requirements_baseline=null;writeState(root,state,revision);return{ok:true,id,stage:state.stage,revision:state.revision};
 });
 if(command==='handoff'){
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(options.task||''))throw Error('Safe --task ID required');
  const source=inside(root,options.file),text=fs.readFileSync(source,'utf8');
  for(const heading of ['Objective','Changed','Verification','Blocker','Next action'])if(!text.includes('## '+heading))throw Error('Missing handoff heading: '+heading);
  const out=inside(root,'production/handoffs/'+options.task+'.md');fs.mkdirSync(path.dirname(out),{recursive:true});
  // Task IDs own their own note. Never overwrite another task's handoff.
  const tmp=out+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,text);fs.renameSync(tmp,out);
  return{ok:true,path:path.relative(root,out)};
 }
 const invalid=validateState(root,state);if(command==='next')return nextAction(root,state,invalid);if(invalid.length)throw Error(invalid.join('\n'));
 if(command==='gate-check'){
  const result=evaluateGate(root,state,options.gate||state.stage);return{ok:result.errors.length===0,...result};
 }
 if(command==='update-state')return exclusive(root,()=>{
  const candidate=read(inside(root,options.file));
  if(!Number.isInteger(Number(options.revision)))throw Error('--revision required');
  // Routine edits may not forge approvals, evidence, stage transitions or alter revision.
  for(const key of ['gates','gate_history','stage','evidence','evidence_integrity','candidate_builds','decisions','profile','project','revision','requirements_baseline'])if(JSON.stringify(candidate[key])!==JSON.stringify(state[key]))throw Error('Protected state field: '+key);
  if(JSON.stringify(candidate.scope)!==JSON.stringify(state.scope)||JSON.stringify(candidate.budgets)!==JSON.stringify(state.budgets)){
   const decision=state.decisions.find(d=>d.id===options['scope-decision']&&d.kind==='scope');
   const proposal=scopeChangeHash(state,candidate);
   if(!decision||decision.applied_revision!==undefined||decision.scope_change_hash!==proposal||Date.now()-Date.parse(decision.recorded_at)>3600000)throw Error('Record an unused approval for this exact scope/budget proposal, then pass its ID as --scope-decision (valid for one hour)');
   candidate.decisions=structuredClone(state.decisions);candidate.decisions.find(d=>d.id===decision.id).applied_revision=state.revision+1;
  }
  writeState(root,candidate,Number(options.revision));return{ok:true,revision:candidate.revision};
 });
 if(command==='candidate')return exclusive(root,()=>{
  const r=read(inside(root,'production/evidence/'+options.id+'.json'));
  if(!state.evidence.includes(r.id)||r.kind!=='build'||r.target!==options.target||r.result!=='passed'||validateReceipt(root,r,{fresh:true}).length)throw Error('Not a fresh passed build for this target');
  const revision=state.revision;
  if(state.candidate_builds[options.target]!==r.id && state.gates['release-candidate'].status==='passed'){
   state.gate_history.push({reopened_at:new Date().toISOString(),gate:'release-candidate',reason:'Candidate replaced; final approvals must be renewed',gates:structuredClone(state.gates),candidate_builds:{...state.candidate_builds}});
   for(const name of stages.slice(stageIndex('release-candidate')))if(state.gates[name])state.gates[name]={status:'pending',evidence:[],approval:null};
   state.stage='release-candidate';state.milestone=state.stage;
  }
  state.candidate_builds[options.target]=r.id;writeState(root,state,revision);return{ok:true,id:r.id,stage:state.stage};
 });
 if(command==='trace-check')return traceCheck(root,state,options.strict?{strict:true}:{});
 if(command==='asset-check')return assetCheck(root,state,options.strict?{strict:true}:{});
 if(command==='content-check')return contentCheck(root,state,options.strict?{strict:true}:{});
 if(command==='foundation-check')return foundationCheck(root,state);
 if(command==='defect-check')return defectCheck(root,state,{gate:options.gate||state.stage});
 if(command==='ready-check'){
  const rc=evaluateGate(root,state,'release-candidate'),shipping=evaluateGate(root,state,'ship-ready');
  const errors=[...rc.errors,...shipping.errors];
  for(const gate of ['release-candidate','ship-ready']){const g=state.gates[gate],approval=state.decisions.find(d=>d.id===g.approval);if(g.status!=='passed'||approval?.scope!==candidateApproval(state))errors.push(gate+': final approval does not cover the current candidate');}
  return{ok:!errors.length,errors,stage:state.stage,candidates:state.candidate_builds,note:'Shipment readiness is separate from publication.'};
 }
 if(command==='begin-launch')return exclusive(root,()=>{
  if(state.stage!=='shipment-ready'||!options['confirm-user-approval']||!options.approver||!options.reason)throw Error('Publication needs a shipment-ready project, --approver, --reason and explicit user authorization');
  const ready=main(['ready-check','--project',root]);if(!ready.ok)throw Error(ready.errors.join('\n'));
  const revision=state.revision;state.decisions.push({id:'publication-'+crypto.randomUUID(),kind:'approval',gate:'launch',criterion:publicationIdentity(state),approver:options.approver,reason:options.reason,risk:'External publication authorized by user',scope:'publication',recorded_at:new Date().toISOString(),review_at:null});state.stage='launch';state.milestone='authorized-publication';writeState(root,state,revision);return{ok:true,stage:state.stage,note:'Publication is authorized for the approved target and selected channels; perform it and register customer-path evidence before completing launch.'};
 });
 if(command==='verify'){
  const stateResult={ok:validateState(root,state).length===0,errors:validateState(root,state)};const doctor=main(['doctor','--project',root]);const errors=[...stateResult.errors,...doctor.errors];if(!options['skip-unity'])errors.push('Unity test/build execution requires explicit UnityPath and target; run tools/unity/verify-project.ps1');return{ok:errors.length===0,errors,state:stateResult,doctor};
  }
 if(command==='advance'){
  const gate=options.gate||state.stage;if(gate!==state.stage||!state.gates[gate])throw Error('Only current stage with an actual milestone can advance; shipment-ready needs begin-launch authorization');
  if(!options['confirm-user-approval']||!options.approver||!options.reason)throw Error('Explicit user approval, --approver and --reason required');
  return exclusive(root,()=>{
   const check=evaluateGate(root,state,gate);if(check.errors.length)throw Error(check.errors.join('\n'));
   const revision=state.revision,id='approval-'+crypto.randomUUID();
   state.decisions.push({id,kind:'approval',gate,criterion:null,approver:options.approver,reason:options.reason,risk:'Reviewed with user',scope:['release-candidate','ship-ready','launch'].includes(gate)?candidateApproval(state):'stage transition',recorded_at:new Date().toISOString(),review_at:null});
   state.gates[gate]={status:'passed',evidence:check.evidence,approval:id};
   if(gate==='vertical-slice'&&!state.requirements_baseline)saveRequirements(root,state,id,requirementDefinitions(root,state));
   state.stage=gate==='ship-ready'?'shipment-ready':gate==='launch'&&!state.profile.live_service?'complete':stages[stages.indexOf(gate)+1];
   state.milestone=state.stage;writeState(root,state,revision);return{ok:true,stage:state.stage,approval:id};
  });
 }
 throw Error('Unknown command: '+command);
}
function retirementPlan(root,state,ids){
 if(ids.some(id=>!state.evidence.includes(id)))throw Error('Every explicitly retired ID must be registered');
 const retired=new Set(ids);let changed=true;
 while(changed){changed=false;for(const id of state.evidence)try{const receipt=read(inside(root,'production/evidence/'+id+'.json'));let original=null;try{if(receipt.kind==='build')original=read(inside(root,receipt.details.report)).signing?.original_build_id;else if(receipt.kind==='preparation'&&receipt.status==='completed')original=read(inside(root,receipt.details.report)).preparation_start;}catch{}if((retired.has(receipt.build_id)||retired.has(original)||[...(receipt.supersedes||[]),...(receipt.recheck_of||[])].some(old=>retired.has(old)))&&!retired.has(id)){retired.add(id);changed=true;}}catch{}}
 return retired;
}
function retireFromState(root,state,retired,reason,{archive=true,approver='recovery'}={}){
 const requiredRechecks=[],unclassified=[];let currentSource;try{currentSource=sourceIdentity(root);}catch{}
 for(const id of retired)try{
  const file=inside(root,'production/evidence/'+id+'.json'),receipt=read(file);if(receipt.id!==id||hash(file)!==state.evidence_integrity[id])throw Error('Receipt metadata is not trustworthy');const gate=evidenceGate(state,receipt.kind);
  if((receipt.kind==='preparation'&&receipt.status==='draft'||receipt.status==='completed'&&['failed','blocked'].includes(receipt.result))&&gate&&(receipt.target==='project'&&(!receipt.source_hash||!currentSource||receipt.source_hash===currentSource)||Object.values(state.candidate_builds).includes(receipt.build_id)))requiredRechecks.push({id,receipt,gate});
 }catch{unclassified.push(id);}
 // If receipt metadata itself is lost, do not assume it was a harmless pass.
 // Prefer restoring the original; approved retirement conservatively renews checks.
 if(unclassified.length)for(const gate of stages.slice(0,-1))if(gate!=='live'||state.profile.live_service)for(const kind of requirements(state,gate))for(const target of requirementTargets(state,gate))requiredRechecks.push({id:unclassified.join(', '),receipt:{kind,target},gate});
 const failedCandidate=[...retired].some(id=>{try{const receipt=read(inside(root,'production/evidence/'+id+'.json'));return ['failed','blocked'].includes(receipt.result)&&Object.values(state.candidate_builds).includes(receipt.build_id);}catch{return false;}});
 const affected=stages.find(name=>stageIndex(name)<=stageIndex(currentGate(state))&&requiredRechecks.some(check=>check.gate===name)||state.gates[name]?.status==='passed'&&(state.gates[name].evidence.some(id=>retired.has(id))||failedCandidate&&stageIndex(name)>=stageIndex('vertical-slice')));
 if(affected){
  if(archive)state.gate_history.push({reopened_at:new Date().toISOString(),gate:affected,reason:'Evidence retired: '+reason,gates:structuredClone(state.gates),candidate_builds:{...state.candidate_builds},requirements_baseline:structuredClone(state.requirements_baseline||null)});
  for(const name of stages.slice(stageIndex(affected)))if(state.gates[name])state.gates[name]={status:'pending',evidence:[],approval:null};
  state.stage=affected;state.milestone=affected;if(stageIndex(affected)<=stageIndex('vertical-slice'))state.requirements_baseline=null;
 }
 for(const check of requiredRechecks)state.decisions.push({id:'retired-recheck-'+crypto.randomUUID(),kind:'reopen',gate:check.gate,criterion:'recheck:'+check.receipt.kind,scope:check.receipt.target,approver,reason:'Retired failed receipt '+check.id+': '+reason,risk:'Damaged record retired, not a passed game check; repeat this check before renewing approval',recorded_at:new Date().toISOString(),review_at:null});
 state.evidence=state.evidence.filter(id=>!retired.has(id));for(const id of retired)delete state.evidence_integrity[id];
 for(const [target,id]of Object.entries(state.candidate_builds))if(retired.has(id))delete state.candidate_builds[target];
}
function saveRequirements(root,state,approval,definitions){
 const relative='production/requirements/'+crypto.randomUUID()+'.json',destination=inside(root,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});
 fs.writeFileSync(destination,JSON.stringify({schema_version:1,type:'approved-requirements',approval,recorded_at:new Date().toISOString(),definitions},null,2)+'\n',{flag:'wx'});
 state.requirements_baseline={path:relative,sha256:hash(destination),approval};
}
const candidateApproval=publicationIdentity;
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const result=main(process.argv.slice(2));console.log(JSON.stringify(result,null,2));if(result.ok===false)process.exitCode=1;}
 catch(e){console.log(JSON.stringify({ok:false,errors:[e.message]},null,2));process.exitCode=1;}
}
