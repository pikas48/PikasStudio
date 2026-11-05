import fs from 'node:fs';
import {validUtc} from './utc.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {validateEvidence,nonWaivable} from './evidence.mjs';
import {requirementsCheck,requirementDefinitions,requiredAcceptanceErrors,defectDefinition,definitionHash,saveCheck,hardwareCheck,baselineErrors} from './requirements.mjs';
import {publicationIdentity} from './delivery.mjs';
import {externalPackageFiles} from './package-identity.mjs';
import {prototypeResolved} from './experiments.mjs';
import {traceCheck,assetCheck,contentCheck,foundationCheck,defectCheck} from './project-checks.mjs';
import {inside} from './paths.mjs';
import {findProject} from './project-root.mjs';
export {inside} from './paths.mjs';
export const stages=['concept','preproduction','prototype','vertical-slice','production','alpha','beta','release-candidate','ship-ready','launch','live','complete'];
export const stageIndex=stage=>stages.indexOf(stage==='shipment-ready'?'launch':stage);
// Status labels are not additional milestones or permission to start publication.
export const currentGate=(state,stage=state.stage)=>stage==='shipment-ready'?'ship-ready':stage==='complete'?(state.profile.live_service?'live':'launch'):stage;
export const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
let validationCache=null;
export function validationPass(action){if(validationCache)return action();validationCache={hashes:new Map(),sources:new Map()};try{return action();}finally{validationCache=null;}}
export function hash(file){
 const stat=fs.statSync(file),key=file+'|'+stat.size+'|'+stat.mtimeMs+'|'+stat.ctimeMs;
 if(validationCache?.hashes.has(key))return validationCache.hashes.get(key);
 const digest=crypto.createHash('sha256'),fd=fs.openSync(file,'r'),buffer=Buffer.alloc(65536);
 try{let count;while((count=fs.readSync(fd,buffer,0,buffer.length,null))>0)digest.update(buffer.subarray(0,count));const result=digest.digest('hex');validationCache?.hashes.set(key,result);return result;}finally{fs.closeSync(fd);}
}
export function rootFrom(start=process.cwd()){
 const project=findProject(start);
 if(!project)throw Error('No studio project found');
 if(project.engine!=='Unity')throw Error('Unity tools require a Unity project; nearest project is '+project.engine+' at '+project.root);
 if(!fs.existsSync(path.join(project.root,'production/studio-state.json')))throw Error('Unity project has no studio state: '+project.root+'; initialize this project before running studio commands');
 return project.root;
}
// Dependency-free evaluator for precisely the JSON Schema keywords used by our schemas.
export function schemaErrors(value,schema,at='$',errors=[]){
 const type=value===null?'null':Array.isArray(value)?'array':typeof value;
 const types=Array.isArray(schema.type)?schema.type:[schema.type];
 if(schema.type&&!types.some(t=>t===type||t==='integer'&&Number.isInteger(value))){errors.push(at+': invalid type '+type);return errors;}
 if('const'in schema&&value!==schema.const)errors.push(at+': wrong schema/constant');
 if(schema.enum&&!schema.enum.includes(value))errors.push(at+': unsupported value');
 if(type==='string'){
  if(schema.minLength&&!value.trim())errors.push(at+': empty');
  if(schema.pattern&&!new RegExp(schema.pattern).test(value))errors.push(at+': invalid format');
  if(schema.format==='date-time'&&!validUtc(value))errors.push(at+': invalid UTC timestamp');
 }
 if(type==='number'&&(!Number.isFinite(value)||schema.minimum!==undefined&&value<schema.minimum))errors.push(at+': invalid number');
 if(type==='array'){
  if(schema.minItems&&value.length<schema.minItems)errors.push(at+': too few items');
  if(schema.uniqueItems&&new Set(value.map(v=>JSON.stringify(v))).size!==value.length)errors.push(at+': duplicate items');
  value.forEach((v,i)=>schemaErrors(v,schema.items||{},at+'['+i+']',errors));
 }
 if(type==='object'){
  for(const key of schema.required||[])if(!Object.hasOwn(value,key))errors.push(at+'.'+key+': required');
  for(const [key,v]of Object.entries(value)){
   const child=schema.properties&&Object.hasOwn(schema.properties,key)?schema.properties[key]:null;
   if(child)schemaErrors(v,child,at+'.'+key,errors);
   else if(schema.additionalProperties===false)errors.push(at+'.'+key+': unknown field');
   else if(typeof schema.additionalProperties==='object')schemaErrors(v,schema.additionalProperties,at+'.'+key,errors);
  }
 }
 return errors;
}
const schemaDir=path.join(path.dirname(fileURLToPath(import.meta.url)),'schemas');
export const stateSchema=read(path.join(schemaDir,'state.schema.json'));
export const receiptSchema=read(path.join(schemaDir,'receipt.schema.json'));
export function checkFiles(root,entries,label,errors){
 for(const entry of entries){try{const file=inside(root,entry.path);if(!fs.statSync(file).isFile())throw Error('not a file');if(hash(file)!==entry.sha256)throw Error('hash changed');}catch(e){errors.push(label+': '+entry.path+' ('+e.message+')');}}
}
export function validateReceipt(root,r,{fresh=false,currentSource=null}={}){
 const errors=schemaErrors(r,receiptSchema);if(errors.length)return errors;
 if(r.status==='completed'&&r.result==='pending')errors.push(r.id+': completed cannot be pending');
 if(r.status==='draft'&&r.result!=='pending')errors.push(r.id+': drafts must be pending');
 checkFiles(root,r.artifacts,'artifact',errors);
 if(fresh)checkFiles(root,r.inputs,'stale input',errors);
 if(fresh && r.result==='passed' && r.source_hash && (currentSource||sourceIdentity(root))!==r.source_hash)errors.push(r.id+': source snapshot is stale');
 try{errors.push(...validateEvidence(root,r,{read,inside,hash,fresh}));}catch(error){errors.push(r.id+': invalid evidence report: '+error.message);}
 if(r.supersedes?.length){
  const state=read(inside(root,'production/studio-state.json'));
  for(const id of r.supersedes)try{
   const previous=read(inside(root,'production/evidence/'+id+'.json'));
   if(!state.evidence.includes(id)||r.id===id||r.status!=='completed'||r.result!=='passed'||previous.status!=='completed'||!['failed','blocked'].includes(previous.result)||!coversKind(r.kind,previous.kind)||r.target!==previous.target||r.build_id!==previous.build_id||r.source_hash!==previous.source_hash||Date.parse(r.recorded_at)<Date.parse(previous.recorded_at))throw Error('not a passed recheck of this failure on the same build/source/target');
   const failedReport=read(inside(root,previous.details.report)),passedReport=read(inside(root,r.details.report));
   const recheckedAt=passedReport.started_at||passedReport.reviewed_at;
   if(recheckedAt&&Date.parse(recheckedAt)+2000<Date.parse(previous.recorded_at))throw Error('recheck predates the failure it claims to resolve');
   if(previous.kind==='distribution-verification'&&failedReport.delivery?.channel&&failedReport.delivery.channel!==passedReport.delivery?.channel)throw Error('customer delivery failure must be rechecked on the same channel');
   for(const scenario of failedReport.scenarios||[])if(scenario.result!=='passed'&&!passedReport.scenarios?.some(item=>item.id===scenario.id&&item.result==='passed'))throw Error('failed scenario has not been rechecked: '+scenario.id);
   for(const check of failedReport.checks||[])if(check.result!=='passed'&&!passedReport.checks?.some(item=>item.id===check.id&&item.result==='passed'))throw Error('failed review check has not been rechecked: '+check.id);
   for(const [kind,key,idKey]of [['hardware','hardware_results','profile_id'],['localization','language_results','language']])if(previous.kind===kind)for(const group of failedReport[key]||[])for(const scenario of group.scenarios||[])if(scenario.result!=='passed'&&!passedReport[key]?.some(item=>item[idKey]===group[idKey]&&item.scenarios?.some(result=>result.id===scenario.id&&result.result==='passed')))throw Error('failed '+kind+' scenario has not been rechecked for '+group[idKey]+': '+scenario.id);
  }catch(error){errors.push(r.id+': invalid supersedes '+id+' ('+error.message+')');}
 }
 if(r.recheck_of?.length){
  const state=read(inside(root,'production/studio-state.json'));
  for(const id of r.recheck_of)try{
   const previous=read(inside(root,'production/evidence/'+id+'.json'));
   if(!state.evidence.includes(id)||r.id===id||r.status!=='completed'||!['failed','blocked'].includes(r.result)||previous.status!=='completed'||!['failed','blocked'].includes(previous.result)||!coversKind(r.kind,previous.kind)||r.target!==previous.target||r.build_id!==previous.build_id||r.source_hash!==previous.source_hash||Date.parse(r.recorded_at)<Date.parse(previous.recorded_at))throw Error('not a failed retry of this registered failure on the same build/source/target');
  }catch(error){errors.push(r.id+': invalid recheck_of '+id+' ('+error.message+')');}
 }
 return errors;
}
const coversKind=(passed,failed)=>passed===failed||passed==='automated-tests'&&['tests-editmode','tests-playmode'].includes(failed);
const stageKind=kind=>['tests-editmode','tests-playmode'].includes(kind)?'automated-tests':kind;
export function unresolvedFailures(root,state,target,candidate,{fresh=true,currentSource=null}={}){
 if(!candidate)return [];
 const all=receipts(root,state);
 return all.filter(r=>r.target===target&&r.build_id===candidate&&r.status==='completed'&&['failed','blocked'].includes(r.result)&&!all.some(recheck=>recheck.supersedes?.includes(r.id)&&recheck.result==='passed'&&validateReceipt(root,recheck,{fresh,currentSource}).length===0));
}
export function unresolvedStageFailures(root,state,gate,{fresh=true,currentSource=null}={}){
 gate=currentGate(state,gate);
 const kinds=new Set(stages.slice(0,stageIndex(gate)+1).flatMap(stage=>requirements(state,stage))),all=receipts(root,state);
 return all.filter(failed=>failed.target==='project'&&kinds.has(stageKind(failed.kind))&&failed.status==='completed'&&['failed','blocked'].includes(failed.result)&&(!fresh||!failed.source_hash||failed.source_hash===(currentSource||sourceIdentity(root)))&&!all.some(recheck=>recheck.supersedes?.includes(failed.id)&&recheck.result==='passed'&&validateReceipt(root,recheck,{fresh,currentSource}).length===0)&&!(failed.kind==='prototype-playtest'&&prototypeResolved(root,state,failed,{fresh})));
}
export function evidenceGate(state,kind){if(kind==='preparation')return currentGate(state);return stages.find(gate=>requirements(state,gate).includes(stageKind(kind)));}
export function recoveryRechecks(root,state,gate=state.stage){
 gate=currentGate(state,gate);
 const all=receipts(root,state),kinds=new Set(stages.slice(0,stageIndex(gate)+1).flatMap(stage=>requirements(state,stage)));
 return state.decisions.filter(decision=>{
  if(decision.kind!=='reopen'||!decision.criterion?.startsWith('recheck:')||stageIndex(decision.gate)>stageIndex(gate))return false;
  const kind=decision.criterion.slice(8);if(!kinds.has(stageKind(kind))&&kind!=='preparation')return false;
  return !all.some(receipt=>{
   if(!coversKind(receipt.kind,kind)||receipt.target!==decision.scope||receipt.status!=='completed'||receipt.result!=='passed'||Date.parse(receipt.recorded_at)<Date.parse(decision.recorded_at)||receipt.target!=='project'&&receipt.build_id!==state.candidate_builds[receipt.target]||validateReceipt(root,receipt,{fresh:true}).length)return false;
   try{const report=read(inside(root,receipt.details.report)),started=report.started_at||report.reviewed_at||report.build_started_at;return Number.isFinite(Date.parse(started))&&Date.parse(started)+2000>=Date.parse(decision.recorded_at);}catch{return false;}
  });
 });
}
export const receipts=(root,state)=>state.evidence.map(id=>read(inside(root,'production/evidence/'+id+'.json')));
export function validateState(root,state){return validationPass(()=>validateStateInner(root,state));}
function validateStateInner(root,state){
 const errors=schemaErrors(state,stateSchema);if(errors.length)return errors;
 if(state.profile.platforms.some(target=>target!=='StandaloneWindows64'))errors.push('This template supports Windows 64-bit only');
 if(state.profile.configured&&(!state.project.name||!state.project.engine_version||!state.profile.platforms.length||!state.profile.storefronts.length||!state.profile.input_devices.length||!state.profile.languages.length||state.profile.storefronts.some(value=>['undecided','unknown',''].includes(value.toLowerCase()))||['dimension','render_pipeline','commercial_model'].some(k=>state.profile[k]==='undecided')))errors.push('Configured profile is incomplete');
 if(state.stage!=='concept'&&!state.profile.configured)errors.push('Configure profile before leaving concept');
 const ids=new Set();
 for(const d of state.decisions){if(ids.has(d.id))errors.push('Duplicate decision: '+d.id);ids.add(d.id);if(d.kind==='waiver'&&(!d.criterion||!d.review_at))errors.push('Waiver needs criterion and review date');if(d.defect_definition)try{const definition=defectDefinition(d.defect_definition);if(d.kind!=='waiver'||d.criterion!=='defect:'+definition.id||d.scope!==definition.target||definitionHash(definition)!==definitionHash(d.defect_definition))throw Error('mismatched defect waiver');}catch(error){errors.push('Invalid retained bug exception definition: '+error.message);}}
 // Mutable planning files can need repair without damaging protected state.
 // Keep checking the immutable approved baseline itself before saving history.
 if(state.requirements_baseline)errors.push(...baselineErrors(root,state));
 for(const id of state.evidence){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}$/.test(id)){errors.push('Invalid evidence ID');continue;}
  try{const receiptFile=inside(root,'production/evidence/'+id+'.json');const r=read(receiptFile);if(r.id!==id)errors.push('Receipt ID mismatch');if(state.evidence_integrity[id]!==hash(receiptFile))errors.push('Receipt '+id+': receipt file was modified after registration');errors.push(...validateReceipt(root,r));}catch(e){errors.push('Receipt '+id+': '+e.message);}
 }
 for(const [target,id]of Object.entries(state.candidate_builds)){
  if(!state.profile.platforms.includes(target)||!state.evidence.includes(id))errors.push('Invalid candidate build: '+target);
  else{try{const r=read(inside(root,'production/evidence/'+id+'.json'));if(r.kind!=='build'||r.build_id!==id||r.target!==target||r.result!=='passed')errors.push('Candidate is not a passed matching build');}catch{}}
 }
 for(const [name,g]of Object.entries(state.gates)){
  if(g.status==='passed'){
   if(!state.decisions.some(d=>d.id===g.approval&&d.kind==='approval'&&d.gate===name))errors.push(name+': missing explicit approval');
   if(g.evidence.some(id=>!state.evidence.includes(id)))errors.push(name+': unknown evidence');
   if(!errors.length)errors.push(...evaluateGate(root,state,name,{fresh:false,selected:g.evidence,historical:true}).errors);
  }
 }
 for(const previous of stages.slice(0,stageIndex(state.stage)))if(state.gates[previous]?.status!=='passed'){
  if(previous==='live'&&!state.profile.live_service&&state.stage==='complete')continue;
  errors.push('Stage skips unapproved gate: '+previous);
 }
 return errors;
}
export function requirements(state,gate){
 const common={concept:['concept-brief'],prototype:['prototype-playtest','prototype-decision'],preproduction:['technical-plan','scope-estimate'],'vertical-slice':['build','automated-tests','slice-playtest','performance'],production:['build','automated-tests','feature-complete'],alpha:['player-journey','content-complete'],beta:['regression','accessibility','asset-audit','hardware'],'release-candidate':['build','automated-tests','player-journey','performance','regression','accessibility','asset-audit','hardware','release-readiness','rollback'],'ship-ready':['package-verification','support-plan'],launch:['distribution-verification','support-plan'],live:['support-review']};
 const req=[...(common[gate]||[])];
 if(['beta','release-candidate'].includes(gate)){
  if(state.profile.saves)req.push('save-compatibility');if(state.profile.online)req.push('network-security');
  if(state.profile.languages.length>1)req.push('localization');if(state.profile.telemetry)req.push('privacy');
  if(['iap','ads','mixed'].includes(state.profile.commercial_model))req.push('monetization');
 }
 if(gate==='release-candidate'&&state.profile.signing)req.push('signing');
 return req;
}
export const candidateGate=gate=>['vertical-slice','production','alpha','beta','release-candidate','ship-ready','launch'].includes(gate);
export const requirementTargets=(state,gate)=>candidateGate(gate)?state.profile.platforms:['project'];
export function evaluateGate(root,state,gate,options={}){return validationPass(()=>evaluateGateInner(root,state,gate==='shipment-ready'?'ship-ready':gate,options));}
function evaluateGateInner(root,state,gate,{fresh=true,selected=null,historical=false,dependencies=true}={}){
 const errors=[],used=new Set(),missing=[],issues=[];if(!stages.slice(0,-1).includes(gate))return{errors:['Unknown gate: '+gate],evidence:[],missing,issues:[{kind:'stage',message:'Unknown gate: '+gate}]};
 const check=(kind,result)=>{for(const message of result.errors){errors.push(message);issues.push({kind,message,gate});}};
 const all=receipts(root,state).filter(r=>!selected||selected.includes(r.id));
 const builtGate=candidateGate(gate);
 const currentSource=fresh?sourceIdentity(root):null;
 if(!historical&&state.blockers.length)errors.push('Resolve blockers before gate approval');
 if(!historical){
  const preparation=receipts(root,state).filter(receipt=>receipt.kind==='preparation').at(-1);
  if(preparation&&(preparation.status!=='completed'||preparation.result!=='passed'||validateReceipt(root,preparation,{fresh:true}).length))check('preparation',{errors:['Latest Unity preparation is incomplete or failed; preserve the attempt and run preparation successfully before approval']});
  if(!state.profile.configured)errors.push('Configure profile before gate approval');
  if(!state.scope.must_have.length)errors.push('Define the smallest must-have player loop before gate approval');
  if(gate==='preproduction')check('foundation',foundationCheck(root,state));
  if(stageIndex(gate)>=stageIndex('beta'))check('saves',saveCheck(root,state));
  if(stageIndex(gate)>=stageIndex('beta'))check('hardware-plan',hardwareCheck(root,state));
  for(const decision of recoveryRechecks(root,state,gate)){const kind=decision.criterion.slice(8);const message='Retired failed check needs a fresh '+kind+' recheck after recovery ['+decision.id+']';errors.push(message);issues.push({kind:'recovery-recheck',message,gate:decision.gate});}
  if(gate==='vertical-slice'){try{check('acceptance',{errors:requiredAcceptanceErrors(state,requirementDefinitions(root,state))});}catch(error){check('acceptance',{errors:[error.message]});}}
  if(state.requirements_baseline||stageIndex(gate)>=stageIndex('production'))check('requirements',requirementsCheck(root,state,{required:stageIndex(gate)>=stageIndex('production')}));
  if(stageIndex(gate)>=stageIndex('production'))check('trace',traceCheck(root,state,{strict:true}));
  if(stageIndex(gate)>=stageIndex('alpha')){check('assets',assetCheck(root,state,{strict:true}));check('content',contentCheck(root,state,{strict:true}));}
  if(stageIndex(gate)>=stageIndex('beta'))check('defects',defectCheck(root,state,{gate}));
  if(dependencies)for(const prerequisite of gate==='ship-ready'?['release-candidate']:['launch','live'].includes(gate)?['release-candidate','ship-ready']:[]){
   const result=evaluateGateInner(root,state,prerequisite,{fresh,dependencies:false});
   errors.push(...result.errors.map(message=>prerequisite+' prerequisite: '+message));issues.push(...result.issues);missing.push(...result.missing.map(item=>({...item,gate:prerequisite})));
   const record=state.gates[prerequisite],approval=state.decisions.find(d=>d.id===record?.approval);
   if(record?.status!=='passed'||approval?.scope!==publicationIdentity(state)){const message='Renew approval for the current '+prerequisite+' candidate and delivery choices';errors.push(message);issues.push({kind:'approval',gate:prerequisite,message});}
  }
  if(builtGate)for(const target of state.profile.platforms)for(const failed of unresolvedFailures(root,state,target,state.candidate_builds[target],{fresh,currentSource}))errors.push('Unresolved failed check on candidate: '+failed.kind+' ['+failed.id+']; register a passed recheck that supersedes it');
  for(const failed of unresolvedStageFailures(root,state,gate,{fresh,currentSource}))errors.push('Unresolved failed check from current or earlier stage: '+failed.kind+' ['+failed.id+']; repeat it or explicitly resolve an observed negative prototype hypothesis');
 }
 for(const criterion of requirements(state,gate)){
  const targets=requirementTargets(state,gate);
  for(const target of targets){
   const candidate=historical?null:state.candidate_builds[target];
   const valid=all.filter(r=>r.kind===criterion&&r.target===target&&r.status==='completed'&&(r.result==='passed'||criterion==='prototype-playtest'&&prototypeResolved(root,state,r,{fresh}))&&(!builtGate||(historical?!!r.build_id:r.build_id===candidate))&&validateReceipt(root,r,{fresh,currentSource}).length===0);
   if(!historical&&builtGate&&candidate){
    const build=all.find(r=>r.id===candidate)||receipts(root,state).find(r=>r.id===candidate);
    if(!build||validateReceipt(root,build,{fresh,currentSource}).length)errors.push('Candidate build is missing or stale: '+target);
    else {try{const configuration=read(inside(root,build.details.report)).configuration;if(configuration==='prototype')errors.push('Production gate cannot use a prototype build: '+target);else if(stageIndex(gate)>=stageIndex('beta')&&configuration!=='release')errors.push('Release gate requires a release configuration: '+target);}catch{errors.push('Cannot read candidate configuration');}}
   }
   if(valid.length&&(!builtGate||historical||candidate))valid.forEach(r=>used.add(r.id));
   else{
    const waiver=state.decisions.find(d=>d.kind==='waiver'&&d.gate===gate&&d.criterion===criterion&&d.scope===target&&(historical||Date.parse(d.review_at)>Date.now()));
    if(!waiver||nonWaivable.includes(criterion)){errors.push(gate+': missing/failing/stale '+criterion+' ['+target+']'+(builtGate?' for candidate build':''));missing.push({criterion,target});}
   }
   if(!historical&&criterion==='distribution-verification')for(const channel of state.profile.storefronts)if(!valid.some(r=>read(inside(root,r.details.report)).delivery?.channel===channel)){errors.push('Missing actual customer delivery verification for '+channel);missing.push({criterion,target,channel});}
  }
 }
 if(!historical&&gate==='release-candidate')for(const target of state.profile.platforms){
  const observed=all.filter(r=>r.kind==='player-journey'&&r.target===target&&r.build_id===state.candidate_builds[target]&&r.status==='completed'&&r.result==='passed'&&r.method==='observed'&&validateReceipt(root,r,{fresh,currentSource}).length===0).find(r=>{const feedback=read(inside(root,r.details.report)).human_feedback;return feedback&&['clarity','enjoyment','completeness'].every(key=>typeof feedback[key]==='string'&&feedback[key].trim())&&Array.isArray(feedback.blocking_issues)&&feedback.blocking_issues.length===0&&Array.isArray(feedback.followups);});
  if(observed)used.add(observed.id);else{errors.push('Final candidate needs a human end-to-end player-journey with clarity, enjoyment, completeness, followups and no unresolved blocking issues');missing.push({criterion:'final-human-playtest',target});}
 }
 if(builtGate&&!state.profile.platforms.length)errors.push('No target platforms selected');
 return{errors,evidence:[...used],requirements:requirements(state,gate),missing,issues};
}
export function exclusive(root,action){
 const lock=inside(root,'production/.studio-write.lock');let fd,failure;
 const guard=inside(root,'production/.studio-recovery.lock');
 try{if(fs.existsSync(guard))throw Error('Writer recovery is in progress');fd=fs.openSync(lock,'wx');if(fs.existsSync(guard))throw Error('Writer recovery is in progress');fs.writeFileSync(fd,JSON.stringify({pid:process.pid,at:new Date().toISOString()}));return action();}
 catch(error){failure=error;throw error;}
 finally{if(fd!==undefined){
  try{
   const owned=fs.fstatSync(fd,{bigint:true});let current;
   try{current=fs.lstatSync(inside(root,'production/.studio-write.lock'),{bigint:true});}
   catch(error){if(['ENOENT','ENOTDIR'].includes(error.code))throw Error('Studio writer lock disappeared; inspect the latest state before retrying',{cause:failure||error});throw error;}
   // Release only the file this writer opened, never a replacement lease.
   if(current.isSymbolicLink()||!current.isFile()||current.dev!==owned.dev||current.ino!==owned.ino)throw Error('Studio writer lock changed ownership; inspect the latest state before retrying',{cause:failure});
   fs.unlinkSync(lock);
  }finally{fs.closeSync(fd);}
 }}
}
export function atomic(file,value){
 const tmp=file+'.'+crypto.randomUUID()+'.tmp';fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(tmp,JSON.stringify(value,null,2)+'\n',{flag:'wx'});
 try{fs.renameSync(tmp,file);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
}
export function writeState(root,state,expected){
 const file=inside(root,'production/studio-state.json');if(read(file).revision!==expected)throw Error('Concurrent update; reread and merge');
 state.revision=expected+1;state.last_updated=new Date().toISOString();
 const errors=validateState(root,state);if(errors.length)throw Error(errors.join('\n'));atomic(file,state);
}
export const fileEntry=(root,rel)=>({path:rel.replaceAll('\\','/'),sha256:hash(inside(root,rel))});
export function sourceIdentity(root){if(validationCache?.sources.has(root))return validationCache.sources.get(root);const result=crypto.createHash('sha256').update(JSON.stringify(sourceFiles(root))).digest('hex');validationCache?.sources.set(root,result);return result;}
export function sourceFiles(root){
 const result=[];
 function visit(rel){const file=inside(root,rel);if(!fs.existsSync(file))return;if(fs.statSync(file).isDirectory())for(const name of fs.readdirSync(file).sort())visit(rel+'/'+name);else result.push(fileEntry(root,rel));}
 for(const folder of ['Assets','Packages','ProjectSettings'])visit(folder);return result.concat(externalPackageFiles(root));
}
export function newReceipt(root,{kind,target,owner,result='pending',artifacts,inputs,build_id=null,notes,status='draft',id,source_hash=null,method,details,supersedes=[],recheck_of=[]}){
 const r={schema_version:3,id:id||kind+'-'+crypto.randomUUID(),kind,target,owner,result,artifacts:artifacts.map(p=>fileEntry(root,p)),inputs:inputs.map(p=>fileEntry(root,p)),build_id,notes,status,recorded_at:new Date().toISOString(),method,details};
 if(kind==='build')r.build_id=r.id;
 r.source_hash=source_hash;
 r.supersedes=supersedes;
 // A failed retry is history, never resolution. Keep the requested relationship
 // without letting a second failure erase the first one.
 if(status==='completed'&&['failed','blocked'].includes(result)&&Array.isArray(supersedes)&&Array.isArray(recheck_of)){
  recheck_of=[...new Set([...recheck_of,...supersedes])];r.supersedes=[];
 }
 if(!Array.isArray(recheck_of)||recheck_of.length)r.recheck_of=recheck_of;
 const errors=validateReceipt(root,r,{fresh:true});if(errors.length)throw Error(errors.join('\n'));
 return exclusive(root,()=>{
  const state=read(inside(root,'production/studio-state.json')),revision=state.revision,file=inside(root,'production/evidence/'+r.id+'.json');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(r,null,2)+'\n',{flag:'wx'});state.evidence.push(r.id);state.evidence_integrity[r.id]=hash(file);
  try{writeState(root,state,revision);}catch(e){fs.unlinkSync(file);throw e;}return r;
 });
}
