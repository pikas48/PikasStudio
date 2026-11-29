import fs from 'node:fs';
import {validUtc} from './utc.mjs';
import {captureSource, compareSource, boundedPath, packageInventory} from './project-facts.mjs';
import {statePath, evidenceRoot, now, id, clone, digest, rootOf, readJson, freshJson, prepareParent, artifact, verifyArtifacts, load, commit, transaction, withWrite, permission, history} from './records.mjs';
import {stages, kinds, runtimeKinds, need, text, list, unique, timestamp, validatePlan, validateTasks, validateReport, planHash, scopeHash, definitionHash, minimumAffected, rules, windowsOS} from './contract.mjs';
import {validateSignedCandidate} from './signing.mjs';
import {deliveryFacts} from './delivery.mjs';
import {domainErrors,coverageInputs,ownershipRequirements} from './release-checks.mjs';
import {matchesSnapshotTool} from './engine-results.mjs';
import {ownerAlive} from './process-owner.mjs';

// These are independent Unreal records and commands. No Unity module, project,
// installation or state schema is loaded by this implementation.
export function checkedState(root) {
  return checkedRecord(root);
}
// A valid replacement plan may repair older semantics, never damaged history.
function checkedRecord(root,validateCurrentPlan=true) {
  const state = load(root);
  need(state.schema_version===1 && state.engine==='Unreal' && stages.includes(state.stage),'Invalid Unreal state contract');
  if(validateCurrentPlan)validatePlan(state.plan); need(state.plan_hash===planHash(state.plan)&&state.scope_hash===scopeHash(state.plan),'Unreal plan identity changed'); validateTasks(state.tasks);
  for(const key of ['receipts','approvals','observations','runs','retired'])need(state[key]&&typeof state[key]==='object'&&!Array.isArray(state[key]),'Invalid '+key+' index');
  if(state.baseline)verifyArtifacts(root,[state.baseline]);
  return state;
}
export function initialize(start, plan, options={}) {
  const root=rootOf(start);validatePlan(plan);
  return withWrite(root,()=>{
    need(!fs.existsSync(boundedPath(root,statePath))&&!fs.existsSync(boundedPath(root,'production/unreal/history')),'Unreal records already exist; do not reset history');
    const legacy=boundedPath(root,'production/studio-state.md'),artifacts=[];
    if(fs.existsSync(legacy)){
      const raw=fs.readFileSync(legacy,'utf8');
      const populated=/^- (?:Current stage|Current milestone\/candidate|Current approved scope \/ finish line):[\t ]*[^\s\r\n][^\r\n]*$/m.test(raw)||/^\|[\t ]*\d{4}-\d\d-\d\d/m.test(raw);
      if(populated){permission(options);need(options.adopt===true,'Populated Unreal records need deliberate adoption; old progress is not automatically certified');need(stages.slice(0,stages.indexOf('ship-ready')).includes(options.stage),'Adoption needs an explicitly reviewed actual --stage through release-candidate; do not reset or certify old progress automatically');}
      const backup='production/unreal/adoption/'+id('markdown')+'.md';
      const parent=backup.slice(0,backup.lastIndexOf('/'));fs.mkdirSync(boundedPath(root,parent),{recursive:true});
      fs.copyFileSync(legacy,boundedPath(root,backup),fs.constants.COPYFILE_EXCL);artifacts.push(artifact(root,backup));
    }
    need(options.adopt||!options.stage||options.stage==='concept','Fresh initialization starts at concept');
    const stage=options.adopt?options.stage: 'concept';need(stages.slice(0,stages.indexOf('ship-ready')).includes(stage),'Choose the actual reviewed adoption stage');
    const state={schema_version:1,engine:'Unreal',revision:0,stage,plan:clone(plan),plan_hash:planHash(plan),scope_hash:scopeHash(plan),scope_changes:[],tasks:[],defects:[],receipts:{},approvals:{},observations:{},runs:{},retired:{},candidate:null,deliveries:{},delivery:null,baseline:null,publication:null,adoption:artifacts.length?{artifacts,previous_progress:'Historical context preserved at the explicitly reviewed stage; earlier gates require actual revalidation'}:null};
    commit(root,state,'initialize',{adopt:options.adopt===true,approval:options.adopt?permission(options):null},-1);
    return {ok:true,stage:state.stage,state_file:statePath,note:'Existing Markdown is preserved as context. No old gate or evidence was certified.'};
  });
}
export function updatePlan(root, plan, options) {
  validatePlan(plan);const previous=checkedRecord(root,false),scopeChanged=scopeHash(plan)!==previous.scope_hash,engineChanged=plan.engine_version!==previous.plan.engine_version||plan.profile.project_type!==previous.plan.profile.project_type;
  need(previous.stage!=='complete'||planHash(plan)===previous.plan_hash,'Reopen the completed workflow with approval before changing its governing plan');
  const approval=scopeChanged||engineChanged?permission(options):{actor:'Codex',reason:options.reason||'Routine verification/technical mapping update; approved player scope unchanged'};
  need(Number.isInteger(options.revision),'Reread the current revision before replacing requirements');
  return transaction(root,'update-plan',approval,state=>{
    if(planHash(plan)===state.plan_hash)return {ok:true,unchanged:true};
    const oldScope=state.scope_hash,required=minimumAffected(state.plan,plan),affected=scopeChanged?(options.affected||required):[];
    if(scopeChanged){list(affected,'Reviewed affected milestones');unique(affected,'Affected milestones');need(affected.every(stage=>stages.includes(stage)&&!['shipment-ready','complete'].includes(stage))&&required.every(stage=>affected.includes(stage)),'Scope impact must include every mandatory affected milestone');}
    state.plan=clone(plan);state.plan_hash=planHash(plan);state.scope_hash=scopeHash(plan);state.publication=null;state.delivery=null;
    if(scopeChanged){
      state.scope_changes.push({from:oldScope,to:state.scope_hash,affected,approval,revision:state.revision+1});
      for(const gate of affected)delete state.approvals[gate];
      const earliest=affected.filter(gate=>!['launch','live'].includes(gate)).sort((a,b)=>stages.indexOf(a)-stages.indexOf(b))[0];
      if(stages.indexOf(state.stage)>stages.indexOf(earliest))state.stage=earliest;
      if(state.baseline&&!affected.includes('vertical-slice')){const baseline='production/unreal/baselines/'+id('scope-update')+'.json';freshJson(root,baseline,{plan:state.plan,scope_hash:state.scope_hash,requirements_hash:state.plan_hash,scope_approval:approval,previous_baseline:state.baseline});state.baseline=artifact(root,baseline);}
      else state.baseline=null;
    }
    else if(engineChanged){for(const gate of Object.keys(state.approvals))if(stages.indexOf(gate)>=stages.indexOf('preproduction'))delete state.approvals[gate];}
    else for(const gate of ['release-candidate','ship-ready','launch','live'])delete state.approvals[gate];
    return {ok:true,note:'Previous scope/history retained. Revalidate affected gates; unaffected milestones remain historical approvals. Final publication permission is inactive.'};
  },options.revision);
}
export function setTasks(root,tasks,expectedRevision) {
  validateTasks(tasks);need(Number.isInteger(expectedRevision),'Reread the current revision before replacing the work queue');
  for(const task of tasks)for(const relative of task.allowed_paths)boundedPath(root,relative);
  return transaction(root,'set-tasks',{},state=>{
    for(const old of state.tasks.filter(task=>task.status==='done'))need(tasks.some(task=>task.id===old.id&&digest(task)===digest(old)),'Preserve completed task history; create a new bounded follow-up instead');
    for(const task of tasks)if(task.status==='done')need(state.tasks.some(old=>old.id===task.id&&old.status==='done'),'Use finish-task with actual fresh verification, not a done label');
    state.tasks=clone(tasks);
  },expectedRevision);
}
function taskStamp(root,task){
 const definition={id:task.id,stage:task.stage,outcome:task.outcome,stop_condition:task.stop_condition,allowed_paths:[...task.allowed_paths].sort(),dependencies:[...task.dependencies].sort(),verification:{kind:task.verification.kind,checks:[...task.verification.checks].sort()}};
 const inputs=task.inputs.map(label=>{
  text(label,'Task input');let file;
  try{file=boundedPath(root,label);}catch(error){if(error.message.includes('Linked'))throw error;return {label,file:null};}
  return {label,file:fs.existsSync(file)&&fs.statSync(file).isFile()?artifact(root,label):null};
 }).sort((a,b)=>a.label<b.label?-1:a.label>b.label?1:0);
 return digest({definition,inputs});
}
function requireManagedToolEvidence(root,state,value,planned){
  if(value.producer==='signed-copy'){
    const parent=receipt(root,state,value.report.details.parent_build_id);
    requireManagedToolEvidence(root,state,parent);
    return;
  }
  if(value.producer!=='managed-run'||!['build','compile','automation'].includes(value.kind))return;
  const snapshot=readJson(root,(planned??observationPlan(root,value)).source.path);
  if(!snapshot.inputs_complete)return;
  const action=value.kind==='build'?'package':value.kind;
  const command=value.retained_artifacts.find(entry=>entry.original_path==='production/runs/'+value.run_id+'/command.json');
  need(command&&matchesSnapshotTool(snapshot,action,readJson(root,command.path).tool),'Retained managed '+action+' tool differs from its full-input snapshot; rerun with the selected tools');
}
function verificationFresh(root,state,value){
 try{
  const planned=observationPlan(root,value);
  requireManagedToolEvidence(root,state,value,planned);
  if(state.revalidation_revision!==undefined&&(!Number.isInteger(planned.created_revision)||planned.created_revision<=state.revalidation_revision))return false;
  for(const input of planned.verification_inputs||[])verifyArtifacts(root,[input.original]);
  if(planned.context.task_id!==undefined){const task=state.tasks.find(task=>task.id===planned.context.task_id);if(!task||planned.task_hash!==taskStamp(root,task))return false;}
  return true;
 }catch{return false;}
}
function taskEvidenceFresh(root,state,value,stamp){
 try{return observationPlan(root,value).task_hash===stamp&&verificationFresh(root,state,value);}catch{return false;}
}
export function planObservation(root,spec,{engineRoot,validateSource}={}) {
  need(spec&&kinds.includes(spec.kind),'Choose a supported observation kind');list(spec.checks,'Planned checks');unique(spec.checks,'Planned checks');spec.checks.forEach(value=>text(value,'Planned check'));
  text(spec.environment,'Planned environment');text(spec.actor,'Responsible observer');
  need(!spec.checks.some(check=>['source-stability','requirements-stability','hardware-identity','candidate-stability','evidence-contract','verification-input-stability','task-stability','recovery-stability'].includes(check)),'System verification check IDs are reserved');
  return transaction(root,'plan-observation',{kind:spec.kind},state=>{
    let task_hash=null;
    if(spec.context?.task_id!==undefined){
      const task=state.tasks.find(value=>value.id===spec.context.task_id);need(task&&task.stage===state.stage&&['ready','working'].includes(task.status),'Observation needs an actionable current-stage task');
      need(task.dependencies.every(dep=>state.tasks.find(value=>value.id===dep)?.status==='done'),'Task dependencies are unfinished');
      need(task.verification.kind===spec.kind&&task.verification.checks.some(check=>spec.checks.includes(check)),'Observation kind/checks do not match the selected task');task_hash=taskStamp(root,task);
    }
    const snapshot=captureSource(root,{engineRoot});
    validateSource?.(snapshot);
    if(snapshot.engine)need(snapshot.engine.version===state.plan.engine_version,'Selected engine version differs from approved Unreal plan');
    if(!['vision','design','rights'].includes(spec.kind))need(snapshot.engine,'Supply the selected engine root before engine/game/build observations');
    if(runtimeKinds.has(spec.kind)){const candidate=currentCandidate(root,state);need(candidate.source_hash===snapshot.source_hash,'Use a current packaged candidate for player observations');need(!spec.build_id||spec.build_id===candidate.id,'Observe the actual selected candidate');}
    const observationId=id('observation'),folder='production/runs/'+observationId;
    const source=folder+'/source.json';freshJson(root,source,snapshot);
    const inputPaths=[...new Set([...(spec.kind==='automation'?state.plan.tests.flatMap(test=>test.inputs||[]):[]),...(['save','automation'].includes(spec.kind)?(state.plan.save_contract?.fixtures||[]).map(fixture=>fixture.path):[])])];
    const verificationInputs=inputPaths.map((relative,index)=>{const original=artifact(root,relative),copy=folder+'/inputs/'+index+'.bin';fs.copyFileSync(boundedPath(root,relative),prepareParent(root,copy),fs.constants.COPYFILE_EXCL);const retained=artifact(root,copy);need(retained.sha256===original.sha256,'Verification input changed while being captured');return {original,retained};});
    const plan={schema_version:1,id:observationId,kind:spec.kind,checks:clone(spec.checks),environment:spec.environment,actor:spec.actor,context:clone(spec.context||{}),task_hash,created_revision:state.revision+1,build_id:spec.build_id??state.candidate,requirements_hash:state.plan_hash,definition_hash:definitionHash(state.plan,spec.kind),scope_hash:state.scope_hash,source_hash:snapshot.source_hash,source:artifact(root,source),verification_inputs:verificationInputs,defects_hash:defectsHash(state,spec.kind,spec.checks),created_at:now()};
    const relative=folder+'/observation-plan.json';freshJson(root,relative,plan);state.observations[observationId]=artifact(root,relative);
    return {ok:true,observation_plan:relative,source_hash:plan.source_hash,requirements_hash:plan.requirements_hash,build_id:plan.build_id,checks:plan.checks};
  });
}
export function receipt(root,state,receiptId) {
  const indexed=state.receipts[receiptId];need(indexed,'Unknown receipt '+receiptId);verifyArtifacts(root,[indexed]);
  const value=readJson(root,indexed.path);need(value.id===receiptId&&value.engine==='Unreal','Invalid Unreal receipt');
  verifyArtifacts(root,value.artifacts);const report=readJson(root,value.report.path);validateReport(report);
  need(digest(report)===value.report_hash,'Retained report identity changed');
  return {...value,report};
}
function failedIds(value) {return value.report.checks.filter(check=>check.result!=='passed').map(check=>check.id);}
function observationPlan(root,value){const indexed=value.artifacts.find(entry=>entry.path.endsWith('/observation-plan.json'));need(indexed,'Retained observation plan is missing');return readJson(root,indexed.path);}
function defectDefinition(defect){return {id:defect.id,severity:defect.severity,description:defect.description,verification:defect.verification};}
function defectsHash(state,kind,checks){return digest((state.defects||[]).filter(defect=>defect.verification.kind===kind&&defect.verification.checks.some(check=>checks.includes(check))).map(defectDefinition));}
function sameContext(before,after) {
  const {suite:oldSuite,delivery_id:oldDelivery,...oldRest}=before,{suite:newSuite,delivery_id:newDelivery,...newRest}=after;
  return digest(oldRest)===digest(newRest)&&(!oldSuite||Array.isArray(newSuite)&&oldSuite.every(name=>newSuite.includes(name)));
}
function enforceMeasurements(report,plan) {
  if(!['performance','hardware'].includes(report.kind))return;
  const profile=plan.hardware.find(value=>value.id===report.context.group),observed=report.details?.hardware,metrics=report.details?.measurements;
  const identity=profile&&observed&&windowsOS(observed.os)&&observed.physical_pc===true&&['os','cpu','gpu','memory','resolution','settings','input'].every(key=>observed[key]===profile[key]&&!/^(?:unknown|unverified|tbd|todo|none|not recorded)$/i.test(String(observed[key]).trim()));
  report.checks.push({id:'hardware-identity',result:identity?'passed':'failed',observation:identity?'Observed hardware/settings match the selected actual profile':'Actual hardware/settings do not establish the selected profile'});
  const measurements=[['frame-time','frame_time_ms'],['memory','memory_mb'],['loading','loading_seconds']];
  for(const [check,key]of measurements){
    const value=metrics?.[key],passed=Number.isFinite(value)&&value>0&&value<=plan.budgets[key];
    const existing=report.checks.find(item=>item.id===check);
    const detail={id:check,result:passed?'passed':'failed',observation:Number.isFinite(value)?'Observed '+value+' against approved limit '+plan.budgets[key]:'Actual '+key+' measurement is missing'};
    if(existing){if(!passed)Object.assign(existing,detail);}else report.checks.push(detail);
  }
  if(report.checks.some(check=>check.result!=='passed'))report.result='failed';
}
export function activeFailures(root,state) {
  const entries=Object.keys(state.receipts).filter(key=>!state.retired[key]).map(key=>receipt(root,state,key));
  const resolved=new Set(entries.filter(item=>item.result==='passed').flatMap(item=>item.supersedes));
  return entries.filter(item=>item.result!=='passed'&&!resolved.has(item.id));
}
export function recordObservation(root,reportRelative,{engineRoot,managed=false,runId=null,supersedes=[],recheckOf=[],retryRuns=[],retryFailures=[]}={}) {
  const incoming=readJson(root,reportRelative);validateReport(incoming);
  need(!incoming.checks.some(check=>['source-stability','requirements-stability','hardware-identity','candidate-stability','evidence-contract','verification-input-stability','task-stability','recovery-stability'].includes(check.id)),'System verification check IDs are reserved in incoming reports');
  need(managed||!['compile','build','automation','signing'].includes(incoming.kind),'Use a managed engine/verifier run for automated execution evidence');
  unique(retryRuns,'Interrupted-run IDs');unique(retryFailures,'Failed-attempt IDs');
  return transaction(root,'record-evidence',{kind:incoming.kind},state=>{
    const indexed=Object.values(state.observations).find(entry=>entry.path===incoming.observation_plan);need(indexed,'Use an actual retained pre-observation plan');verifyArtifacts(root,[indexed]);
    const planned=readJson(root,indexed.path);verifyArtifacts(root,[planned.source]);
    need(planned.kind===incoming.kind&&planned.environment===incoming.environment&&planned.actor===incoming.actor,'Observation identity/method environment differs from its plan');
    need(Date.parse(incoming.started_at)>=Date.parse(planned.created_at)-2000,'Observation predates its pre-run plan');
    need(planned.checks.every(check=>incoming.checks.some(actual=>actual.id===check)),'Observation omitted a planned check');
    need(digest(incoming.context)===digest(planned.context),'Observed context must match the approved pre-run context');
    const report=clone(incoming);enforceMeasurements(report,state.plan);let sourceOkay=false,sourceProblem='';
    const recoveryStable=state.revalidation_revision===undefined||Number.isInteger(planned.created_revision)&&planned.created_revision>state.revalidation_revision;
    report.checks.push({id:'recovery-stability',result:recoveryStable?'passed':'failed',observation:'Compared the actual pre-observation plan revision with the approved recovery boundary'});if(!recoveryStable)report.result='failed';
    try{sourceOkay=compareSource(root,readJson(root,planned.source.path),{engineRoot}).ok;}catch(error){sourceProblem=error.message;}
    const stable=planned.definition_hash===definitionHash(state.plan,report.kind);
    for(const [check,passed,detail]of [['source-stability',sourceOkay,sourceProblem||'Compared actual pre/post project inputs'],['requirements-stability',stable,'Compared actual pre/post requirements']]){
      need(!report.checks.some(item=>item.id===check),'System verification checks are produced by the recorder');
      report.checks.push({id:check,result:passed?'passed':'failed',observation:detail});
    }
    if(!sourceOkay||!stable)report.result='failed';
    let verificationStable=planned.defects_hash===defectsHash(state,report.kind,planned.checks);try{for(const input of planned.verification_inputs||[])verifyArtifacts(root,[input.original]);}catch{verificationStable=false;}
    report.checks.push({id:'verification-input-stability',result:verificationStable?'passed':'failed',observation:'Compared actual pre/post copied fixtures and relevant defect definitions'});if(!verificationStable)report.result='failed';
    if(planned.context.task_id!==undefined){let stableTask=false;try{const task=state.tasks.find(value=>value.id===planned.context.task_id);stableTask=!!task&&['ready','working'].includes(task.status)&&task.stage===state.stage&&planned.task_hash===taskStamp(root,task);}catch{}report.checks.push({id:'task-stability',result:stableTask?'passed':'failed',observation:'Compared the actual pre/post task objective, inputs and verification contract'});if(!stableTask)report.result='failed';}
    if(managed){const run=state.runs[runId];need(run&&run.observation_plan===indexed.path&&run.status==='running','Managed evidence needs its actual running attempt');}
    let manifest,candidate;const contextErrors=[];
    if(runtimeKinds.has(report.kind))try{candidate=currentCandidate(root,state);}catch(error){contextErrors.push(error.message);}
    if(['prerequisites','install','package','distribution'].includes(report.kind))try{manifest=deliveryFacts(root,state);}catch(error){contextErrors.push(error.message);}
    const domain=domainErrors(root,state,{report,retained_artifacts:report.artifacts.map(relative=>({original_path:relative,path:relative}))},{source:readJson(root,planned.source.path),candidate,manifest});
    const contractErrors=[...contextErrors,...domain];need(!report.checks.some(check=>check.id==='evidence-contract'),'Evidence-contract is a reserved system check');
    report.checks.push({id:'evidence-contract',result:contractErrors.length?'blocked':'passed',observation:contractErrors.length?contractErrors.join('; '):'Validated typed observation and actual proof bindings'});
    if(contractErrors.length&&report.result==='passed')report.result='blocked';
    const candidateStable=!runtimeKinds.has(report.kind)||planned.build_id===state.candidate;
    report.checks.push({id:'candidate-stability',result:candidateStable?'passed':'failed',observation:'Compared the actual selected candidate before and after the observation'});if(!candidateStable)report.result='failed';
    validateReport(report);
    const receiptId=id('evidence'),reportPath=evidenceRoot+'/'+receiptId+'.report.json';
    freshJson(root,reportPath,report);
    const originals=report.artifacts.map(relative=>artifact(root,relative));
    const retained=originals.map((entry,index)=>{
      const relative=evidenceRoot+'/'+receiptId+'/artifacts/'+String(index).padStart(4,'0')+'.bin';
      fs.copyFileSync(boundedPath(root,entry.path),prepareParent(root,relative),fs.constants.COPYFILE_EXCL);
      const retainedArtifact=artifact(root,relative);need(retainedArtifact.sha256===entry.sha256,'Artifact changed while it was retained');return retainedArtifact;
    });
    const artifacts=[artifact(root,reportPath),...retained,indexed,planned.source,...(planned.verification_inputs||[]).map(input=>input.retained)];
    unique(artifacts.map(entry=>entry.path),'Receipt artifact paths');
    const value={schema_version:1,engine:'Unreal',id:receiptId,kind:report.kind,result:report.result,method:report.method,environment:report.environment,requirements_hash:planned.requirements_hash,definition_hash:planned.definition_hash,scope_hash:planned.scope_hash,source_hash:planned.source_hash,build_id:planned.build_id,recorded_at:now(),registered_revision:state.revision+1,report:artifact(root,reportPath),report_hash:digest(report),artifacts,original_artifacts:originals,retained_artifacts:originals.map((entry,index)=>({...retained[index],original_path:entry.path})),supersedes:clone(managed&&retryFailures.length&&report.result==='passed'?retryFailures:supersedes),recheck_of:clone(managed&&retryFailures.length&&report.result!=='passed'?retryFailures:recheckOf),producer:managed?(state.runs[runId].action==='signed-copy-seal'?'signed-copy':'managed-run'):'observed-report',run_id:runId};
    for(const [links,passed]of [[value.supersedes,true],[value.recheck_of,false]]){
      unique(links,'Recheck links');
      for(const previousId of links){
        need(!state.retired[previousId],'A retired failure cannot be silently resolved');const previous=receipt(root,state,previousId);
        need(previous.result!=='passed'&&previous.kind===value.kind,'Recheck must match an actual failed kind');
        need((passed&&value.result==='passed')||(!passed&&value.result!=='passed'),'Passed and failed retry links have different meanings');
        need(sameContext(previous.report.context,report.context),'Recheck must cover the same actual context/group');
        need(failedIds(previous).every(check=>report.checks.some(actual=>actual.id===check&&(!passed||actual.result==='passed'))),'Failed cases were not explicitly rechecked');
        need(Date.parse(report.started_at)>=Date.parse(previous.recorded_at)-2000,'Recheck predates the failure');
      }
    }
    const relative=evidenceRoot+'/'+receiptId+'.json';freshJson(root,relative,value);state.receipts[receiptId]=artifact(root,relative);
    if(value.kind==='distribution'&&value.result==='passed'&&state.publication?.id===report.context.authorization_id){state.publication.customer_verifications??={};state.publication.customer_verifications[report.context.group]={receipt_id:receiptId,verified_at:report.finished_at};}
    if(managed){
      for(const previousId of retryRuns){
        const previous=state.runs[previousId];need(previous?.needs_recheck,'Name an actual interrupted run needing recheck');const oldPlan=readJson(root,previous.observation_plan);
        need(previous.action===state.runs[runId].action&&sameContext(oldPlan.context,planned.context),'Interrupted-run retry must match the actual operation/context');
        if(report.result==='passed'){need(oldPlan.checks.every(check=>report.checks.some(actual=>actual.id===check&&actual.result==='passed')),'Interrupted-run duties clear only through a complete passed matching retry');previous.needs_recheck=false;previous.rechecked_by=receiptId;}
        else{previous.failed_retry_receipts??=[];previous.failed_retry_receipts.push(receiptId);}
      }
      state.runs[runId].status='completed';state.runs[runId].receipt_id=receiptId;
    }
    return {ok:report.result==='passed',receipt_id:receiptId,result:report.result,source_stable:sourceOkay,requirements_stable:stable};
  });
}
export function selectCandidate(root,receiptId) {
  return transaction(root,'select-candidate',{receipt_id:receiptId},state=>{
    const value=receipt(root,state,receiptId);
    need(value.kind==='build'&&value.result==='passed'&&['managed-run','signed-copy'].includes(value.producer)&&!state.retired[receiptId],'Select an actual successful managed Unreal package');
    if(value.producer==='signed-copy')validateSignedCandidate(root,state,value);
    requireManagedToolEvidence(root,state,value);
    need(value.definition_hash===definitionHash(state.plan,'build'),'Build requirements are stale');
    const target=value.report.details?.target;need(target&&target.platform==='Win64'&&target.type==='Game','Select a Win64 Game package');
    if(state.candidate===receiptId)return {ok:true,unchanged:true};
    need(state.stage!=='complete','Reopen the completed workflow with approval before replacing its candidate');
    state.candidate=receiptId;state.delivery=null;state.publication=null;for(const stage of ['release-candidate','ship-ready','launch','live'])delete state.approvals[stage];
    return {ok:true,candidate:receiptId,note:'Affected final-candidate approvals and publication permission require fresh review.'};
  });
}
export function currentCandidate(root,state,{shipping=false}={}) {
  need(state.candidate,'A verified packaged candidate is missing');const value=receipt(root,state,state.candidate);
  need(value.kind==='build'&&value.result==='passed'&&['managed-run','signed-copy'].includes(value.producer)&&!state.retired[value.id],'Candidate build is not valid');
  requireManagedToolEvidence(root,state,value);
  need(value.definition_hash===definitionHash(state.plan,'build'),'Candidate requirements changed');
  const target=value.report.details?.target;need(target?.platform==='Win64'&&target.type==='Game','Candidate must be a Win64 Game');
  if(shipping)need(target.configuration==='Shipping','Final delivery requires actual Shipping configuration');
  const retained=value.retained_artifacts.find(entry=>entry.original_path===value.report.details.inventory);need(retained,'Candidate inventory was not retained by the managed run');
  const inventory=readJson(root,retained.path);
  const actual=packageInventory(root,inventory.folder);
  need(digest(actual.files)===digest(inventory.files),'Candidate package files changed');
  if(value.producer==='signed-copy')validateSignedCandidate(root,state,value);
  return value;
}
function matching(root,state,rule,{sourceHash,source,candidate,manifest,values,shipping=false}={}) {
  return values.filter(value=>{
    if(value.result!=='passed'||value.kind!==rule.kind||value.definition_hash!==definitionHash(state.plan,value.kind))return false;
    if(state.revalidation_revision!==undefined&&value.registered_revision<=state.revalidation_revision)return false;
    if(!verificationFresh(root,state,value))return false;
    if(['vision','design','foundation','rights'].includes(rule.kind))try{verifyArtifacts(root,value.original_artifacts);}catch{return false;}
    if(rule.group!==undefined&&value.report.context.group!==rule.group)return false;
    if(['prerequisites','install','package','distribution'].includes(rule.kind)&&value.report.context.delivery_id!==state.delivery)return false;
    if(rule.kind==='signing'&&value.id!==candidate?.report.details.signing_receipt_id)return false;
    if(!rule.checks.some(check=>value.report.checks.some(actual=>actual.id===check&&actual.result==='passed')))return false;
    if(runtimeKinds.has(rule.kind)&&value.build_id!==candidate?.id)return false;
    if(!['vision','design','foundation','rights'].includes(rule.kind)&&value.source_hash!==sourceHash)return false;
    if(shipping&&runtimeKinds.has(rule.kind)&&!['ShippingGame','CleanWindows','ActualHardware','CustomerDownload','Live'].includes(value.environment))return false;
    if(shipping&&['rights','foundation'].includes(rule.kind)&&value.source_hash!==sourceHash)return false;
    if(domainErrors(root,state,value,{source,candidate,manifest}).length)return false;
    return true;
  });
}
export function gateCheck(root,stage,{engineRoot}={}) {
  const state=checkedState(root),gate=stage==='shipment-ready'?'ship-ready':stage;
  need(stages.includes(gate)&&!['complete','shipment-ready'].includes(gate),'Select a real milestone gate');
  const errors=[],selected=[],shipping=stages.indexOf(gate)>=stages.indexOf('release-candidate');
  let source,candidate,manifest;try{source=captureSource(root,{engineRoot});}catch(error){errors.push(error.message);}
  if(stages.indexOf(gate)>=stages.indexOf('vertical-slice'))try{candidate=currentCandidate(root,state,{shipping});if(candidate.source_hash!==source?.source_hash)errors.push('Candidate source differs from the actual project/selected engine');}catch(error){errors.push(error.message);}
  const values=Object.keys(state.receipts).filter(key=>!state.retired[key]).map(key=>receipt(root,state,key));
  for(const failed of activeFailures(root,state))errors.push('Unresolved failed/blocked evidence: '+failed.id);
  for(const defect of state.defects||[]){
    if(defect.status==='resolved'){if(!values.some(value=>defectRechecked(root,state,defect,value,source?.source_hash)))errors.push('Defect needs current-candidate/source recheck: '+defect.id);continue;}
    const exception=defect.exception,accepted=defect.severity==='major'&&exception?.build_id===state.candidate&&exception.definition_hash===digest(defectDefinition(defect))&&Date.parse(exception.expires_at)>Date.now();
    if(['blocker','critical'].includes(defect.severity)||defect.severity==='major'&&!accepted)errors.push('Unresolved '+defect.severity+' defect: '+defect.id);
  }
  for(const run of Object.values(state.runs))if(run.status==='running')errors.push('Unfinished managed attempt: '+run.id);
  for(const run of Object.values(state.runs))if(run.needs_recheck)errors.push('Interrupted attempt needs a real matching recheck: '+run.id);
  for(const task of state.tasks)if(task.stage===gate&&!['done','deferred'].includes(task.status))errors.push('Task is unfinished: '+task.id);
  if(shipping)try{manifest=deliveryFacts(root,state);}catch(error){errors.push(error.message);}
  const requiredRules=[...rules(gate,state.plan),...(['launch','live'].includes(gate)?rules('ship-ready',state.plan):[]),...(gate==='live'?rules('launch',state.plan):[])];
  for(const rule of requiredRules){
    const matches=matching(root,state,rule,{sourceHash:source?.source_hash,source,candidate,manifest,values,shipping});
    if(!rule.checks.every(check=>matches.some(value=>value.report.checks.some(actual=>actual.id===check&&actual.result==='passed'))))errors.push('Missing current '+rule.kind+(rule.group?' / '+rule.group:'')+': '+rule.checks.join(', '));
    else selected.push(...matches.map(value=>value.id));
  }
  if(shipping){
    if(source?.inputs_complete!==true)errors.push('Complete reviewed engine/external/plugin/toolchain input resolution is required');
    if(state.plan.profile.signing)try{validateSignedCandidate(root,state,candidate);}catch(error){errors.push(error.message);}
    if(!approvalCurrent(state,'vertical-slice')||!state.baseline)errors.push('The approved feature/content finish line is missing');
    if(candidate){const retained=candidate.retained_artifacts.find(entry=>entry.original_path===candidate.report.details.inventory),inventory=readJson(root,retained.path);if(inventory.files.reduce((sum,file)=>sum+file.size,0)>state.plan.budgets.build_size_mb*1024*1024)errors.push('Actual installed player size exceeds the approved build-size budget');}
  }
  if(gate==='live'&&!state.plan.profile.live_service)errors.push('Offline games do not require a live-service stage');
  if(['launch','live'].includes(gate)&&!validPublication(state))errors.push('Current exact-candidate/channel publication authorization is missing');
  if(shipping&&stages.indexOf(gate)>stages.indexOf('release-candidate')&&!approvalCurrent(state,'release-candidate'))errors.push('Current release-candidate user approval is missing');
  if(['launch','live'].includes(gate)&&!approvalCurrent(state,'ship-ready'))errors.push('Current shipping user approval is missing');
  return {ok:errors.length===0,gate,stage:state.stage,evidence:[...new Set(selected)],errors,candidate:state.candidate,requirements_hash:state.plan_hash,shipment_ready:gate==='ship-ready'&&errors.length===0&&approvalCurrent(state,'ship-ready')};
}
export function approveGate(root,gate,options={}) {
  const approval=permission(options);
  return transaction(root,'approve-gate',{gate,...approval},state=>{
    need(!['shipment-ready','complete'].includes(gate),'Approve the actual milestone, not a terminal alias');
    need(stages.indexOf(gate)<=stages.indexOf(state.stage),'Do not skip stages');
    const result=gateCheck(root,gate,options);need(result.ok,result.errors.join('\n'));
    const previous=stages.slice(0,stages.indexOf(gate)).filter(value=>!['shipment-ready'].includes(value));
    for(const stage of previous)need(approvalCurrent(state,stage),'Earlier gate needs revalidation: '+stage);
    const existing=state.approvals[gate],final=stages.indexOf(gate)>=stages.indexOf('release-candidate');
    if(approvalCurrent(state,gate)&&(!final||existing.requirements_hash===state.plan_hash&&existing.candidate===state.candidate))return {ok:true,stage:state.stage,approved:gate,unchanged:true};
    state.approvals[gate]={...approval,id:id('approval'),requirements_hash:state.plan_hash,scope_hash:state.scope_hash,revision:state.revision+1,candidate:state.candidate,evidence:result.evidence};
    if(gate==='vertical-slice'){const baseline='production/unreal/baselines/'+id('slice')+'.json';freshJson(root,baseline,{plan:state.plan,requirements_hash:state.plan_hash,approval:state.approvals[gate]});state.baseline=artifact(root,baseline);}
    if(gate===state.stage)state.stage=gate==='ship-ready'?'shipment-ready':gate==='launch'?(state.plan.profile.live_service?'live':'complete'):gate==='live'?'complete':stages[stages.indexOf(gate)+1];
    return {ok:true,stage:state.stage,approved:gate};
  });
}
export function validPublication(state) {return !!state.publication&&state.publication.candidate===state.candidate&&state.publication.delivery_id===state.delivery&&state.publication.requirements_hash===state.plan_hash&&digest(state.publication.channels)===digest(state.plan.profile.channels)&&state.publication.release_approval===state.approvals['release-candidate']?.id&&state.publication.shipping_approval===state.approvals['ship-ready']?.id;}
export function approvalCurrent(state,stage){
  const approval=state.approvals[stage];if(!approval)return false;let scope=approval.scope_hash;
  for(const change of state.scope_changes||[])if(change.revision>approval.revision&&change.from===scope){if(change.affected.includes(stage))return false;scope=change.to;}
  return scope===state.scope_hash;
}
export function beginLaunch(root,options) {
  const approval=permission(options);
  return transaction(root,'begin-launch',approval,state=>{
    need(state.stage==='shipment-ready','Publication begins only from shipment-ready');const checked=gateCheck(root,'ship-ready',options);need(checked.ok,checked.errors.join('\n'));
    need(state.approvals['release-candidate']&&state.approvals['ship-ready'],'Current release/delivery approvals are required');
    state.publication={...approval,id:id('publication'),candidate:state.candidate,delivery_id:state.delivery,requirements_hash:state.plan_hash,channels:clone(state.plan.profile.channels),release_approval:state.approvals['release-candidate'].id,shipping_approval:state.approvals['ship-ready'].id};state.stage='launch';
    return {ok:true,authorization:state.publication,note:'Permission recorded for the exact candidate/channels. This command uploads or publishes nothing.'};
  });
}
export function reopen(root,stage,options) {
  const approval=permission(options);need(stages.includes(stage)&&!['shipment-ready','complete','launch','live'].includes(stage),'Reopen an actual development/release milestone');
  return transaction(root,'reopen',{stage,...approval},state=>{
    need(stages.indexOf(stage)<=stages.indexOf(state.stage),'Cannot reopen a future stage');
    for(const key of Object.keys(state.approvals))if(stages.indexOf(key)>=stages.indexOf(stage))delete state.approvals[key];
    state.stage=stage;state.publication=null;if(stages.indexOf(stage)<=stages.indexOf('vertical-slice'))state.baseline=null;
    return {ok:true,stage,note:'Historical approvals/baselines remain in immutable history; new approvals need fresh verification.'};
  });
}
export function retireEvidence(root,ids,options) {
  const approval=permission(options);list(ids,'Exact evidence IDs');unique(ids,'Evidence IDs');
  return transaction(root,'retire-evidence',{ids,...approval},state=>{
    for(const key of ids){need(state.receipts[key]&&!state.retired[key],'Name active registered evidence exactly');state.retired[key]={...approval,result:'retired-untrusted-not-passed'};if(state.candidate===key)state.candidate=null;}
    state.approvals={};state.publication=null;state.baseline=null;state.revalidation_revision=state.revision+1;
    if(state.stage==='complete')state.stage='concept';
    return {ok:true,note:'Original evidence retained. Retired damage/failures are not passes. All milestone approvals require revalidation.'};
  });
}
export function finishTask(root,taskId,receiptIds,{engineRoot}={}) {
  return transaction(root,'finish-task',{task_id:taskId,receipt_ids:receiptIds},state=>{
    const task=state.tasks.find(task=>task.id===taskId);need(task&&task.stage===state.stage,'Complete a task in the current stage');list(receiptIds,'Task evidence IDs');
    need(task.status!=='done','Completed task records are immutable; create a follow-up task');
    need(task.dependencies.every(dep=>state.tasks.find(value=>value.id===dep)?.status==='done'),'Task dependencies are unfinished');
    const values=receiptIds.map(key=>receipt(root,state,key)),current=captureSource(root,{engineRoot}),stamp=taskStamp(root,task);
    need(!activeFailures(root,state).some(value=>value.report.context.task_id===task.id),'Task has an unresolved failed check');
    need(task.verification.checks.every(check=>values.some(value=>value.result==='passed'&&!state.retired[value.id]&&value.source_hash===current.source_hash&&(!runtimeKinds.has(value.kind)||value.build_id===state.candidate)&&value.kind===task.verification.kind&&value.definition_hash===definitionHash(state.plan,value.kind)&&value.report.context.task_id===task.id&&taskEvidenceFresh(root,state,value,stamp)&&value.report.checks.some(actual=>actual.id===check&&actual.result==='passed'))),'Task needs its own matching fresh passed verification');
    task.status='done';task.evidence=clone(receiptIds);return {ok:true,task_id:taskId};
  });
}
export function nextAction(root,options={}) {
  let state;try{state=checkedState(root);}catch(error){
    try{const retained=checkedRecord(root,false);try{validatePlan(retained.plan);}catch(planError){return {ok:false,action:'repair-plan',reason:planError.message,note:'Protected history is intact. Review the actual plan and use update-plan; real scope/hardware changes still need approval. Do not reset history.'};}}catch{}
    return {ok:false,action:'recover-records',reason:error.message,automatic_repair:false};
  }
  let failures;try{failures=activeFailures(root,state);}catch(error){return {ok:false,action:'inspect-damaged-evidence',reason:error.message,automatic_retirement:false};}
  if(failures.length)return {ok:false,action:'recheck-failures',failures:failures.map(value=>({id:value.id,kind:value.kind,checks:failedIds(value)}))};
  const defects=(state.defects||[]).filter(defect=>defect.status!=='resolved'&&['blocker','critical','major'].includes(defect.severity)&&!(defect.severity==='major'&&defect.exception?.build_id===state.candidate&&defect.exception.definition_hash===digest(defectDefinition(defect))&&Date.parse(defect.exception.expires_at)>Date.now()));if(defects.length)return {ok:false,action:'fix-or-review-defect',defects:defects.map(defect=>({id:defect.id,severity:defect.severity,description:defect.description}))};
  const pending=Object.values(state.runs).filter(run=>run.status==='running');if(pending.length)return {ok:false,action:'inspect-interrupted-run',runs:pending};
  const interrupted=Object.values(state.runs).filter(run=>run.needs_recheck);if(interrupted.length)return {ok:false,action:'recheck-interrupted-run',runs:interrupted};
  if(state.stage==='complete'){
    const required=stages.filter(stage=>!['shipment-ready','complete'].includes(stage)&&(stage!=='live'||state.plan.profile.live_service)),missing=required.find(stage=>!approvalCurrent(state,stage));
    if(missing)return {ok:false,action:'revalidate-earlier-gate',gate:missing};
    if(!state.baseline||!state.candidate||!state.delivery||!validPublication(state))return {ok:false,action:'repair-completed-release',reason:'The completed release no longer has its retained finish line, candidate, delivery and authorization'};
    try{currentCandidate(root,state,{shipping:true});deliveryFacts(root,state);}catch(error){return {ok:false,action:'repair-release-checks',errors:[error.message]};}
    if(options.engineRoot){const checked=gateCheck(root,state.plan.profile.live_service?'live':'launch',options);if(!checked.ok)return {ok:false,action:'repair-release-checks',errors:checked.errors};}
    return {ok:true,action:'wait',reason:'Approved work is complete; wait for a new user request'};
  }
  if(state.stage==='shipment-ready'){const result=gateCheck(root,'ship-ready',options);return result.ok?{ok:true,action:'handover-or-authorized-publication'}:{ok:false,action:'repair-release-checks',errors:result.errors};}
  const current=stages.indexOf(state.stage),missing=stages.slice(0,current).find(stage=>stage!=='shipment-ready'&&!approvalCurrent(state,stage));
  if(missing)return {ok:false,action:'revalidate-earlier-gate',gate:missing};
  const ready=state.tasks.filter(task=>task.stage===state.stage&&['ready','working'].includes(task.status)&&task.dependencies.every(dep=>state.tasks.find(value=>value.id===dep)?.status==='done')).sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id));
  if(ready.length)return {ok:true,action:'execute-task',task:ready[0]};
  const unfinished=state.tasks.filter(task=>task.stage===state.stage&&!['done','deferred'].includes(task.status));if(unfinished.length)return {ok:false,action:'unblock-task',tasks:unfinished.map(task=>task.id)};
  const checked=gateCheck(root,state.stage,options);return checked.ok?{ok:true,action:'request-gate-approval',gate:state.stage,evidence:checked.evidence}:{ok:false,action:'collect-missing-evidence',gate:state.stage,errors:checked.errors};
}
export function status(root) {const state=checkedState(root);return {ok:true,engine:'Unreal',stage:state.stage,revision:state.revision,candidate:state.candidate,delivery:state.delivery,requirements_hash:state.plan_hash,evidence:Object.keys(state.receipts).length,publication_authorized:validPublication(state),note:'Run ready-check with the selected engine root for actual current shipment readiness'};}
export function recoveryPlan(root) {const events=history(root);return {ok:true,latest_trusted_revision:events.at(-1).revision,action:'recover-state',approval_required:true,note:'Restores the exact latest hash-checked history, with a backup of the damaged state; no rollback to an older approval.'};}
export function verificationInputs(root,relative){
  const state=checkedState(root),indexed=Object.values(state.observations).find(entry=>entry.path===relative);need(indexed,'Use a retained observation plan');verifyArtifacts(root,[indexed]);const plan=readJson(root,relative);verifyArtifacts(root,[plan.source]);const source=readJson(root,plan.source.path);
  return {ok:true,kind:plan.kind,checks:plan.checks,build_id:plan.build_id,context:plan.context,source_hash:plan.source_hash,coverage:['feature','content'].includes(plan.kind)?coverageInputs(state.plan,source,plan.kind):undefined,rights:plan.kind==='rights'?ownershipRequirements(source):undefined,note:'Expected input identities only; not evidence that any check ran or passed'};
}
export function setDefects(root,defects,revision){
  list(defects,'Defects',{empty:true});unique(defects.map(defect=>defect.id),'Defect IDs');need(Number.isInteger(revision),'Use the actual current revision');
  for(const defect of defects){need(typeof defect.id==='string'&&/^[a-z][a-z0-9-]*$/.test(defect.id),'Use stable defect IDs');need(['blocker','critical','major','minor'].includes(defect.severity),'Unknown defect severity');text(defect.description,'Actual defect description');need(kinds.includes(defect.verification?.kind),'Name the exact relevant verification kind');list(defect.verification.checks,'Exact defect recheck cases');}
  return transaction(root,'set-defects',{},state=>{
    for(const old of state.defects)need(defects.some(defect=>defect.id===old.id),'Preserve previous defect history');
    state.defects=defects.map(defect=>{const previous=state.defects.find(old=>old.id===defect.id);return {...clone(defect),status:previous?.status==='resolved'&&digest(defectDefinition(previous))===digest(defectDefinition(defect))?'resolved':'open',resolution:previous?.resolution??null,exception:previous?.exception??null};});
  },revision);
}
export function resolveDefect(root,defectId,evidenceId,{engineRoot}={}){
  return transaction(root,'resolve-defect',{defect_id:defectId,evidence_id:evidenceId},state=>{
    const defect=state.defects.find(defect=>defect.id===defectId);need(defect,'Unknown defect');const value=receipt(root,state,evidenceId);
    need(defectRechecked(root,state,defect,value,captureSource(root,{engineRoot}).source_hash),'Defect needs a fresh current-candidate recheck with its actual definition and exact planned cases');defect.status='resolved';defect.resolution={evidence_id:evidenceId,recorded_at:now()};
  });
}
function defectRechecked(root,state,defect,value,sourceHash){
  try{
    const planned=observationPlan(root,value);if(!verificationFresh(root,state,value))return false;
    return value.result==='passed'&&!state.retired[value.id]&&value.kind===defect.verification.kind&&value.definition_hash===definitionHash(state.plan,value.kind)&&(!runtimeKinds.has(value.kind)||value.build_id===state.candidate)&&value.source_hash===sourceHash&&planned.defects_hash===defectsHash(state,value.kind,planned.checks)&&defect.verification.checks.every(check=>planned.checks.includes(check)&&value.report.checks.some(actual=>actual.id===check&&actual.result==='passed'));
  }catch{return false;}
}
export function acceptDefect(root,defectId,options){
  const approval=permission(options);text(options.workaround,'Concrete player workaround');need(validUtc(options.expires)&&Date.parse(options.expires)>Date.now(),'Choose an actual future review/expiry date');
  return transaction(root,'accept-defect',{defect_id:defectId,...approval},state=>{const defect=state.defects.find(defect=>defect.id===defectId);need(defect?.severity==='major','Blocker/critical defects cannot be accepted; minor issues remain known issues');need(state.candidate,'Select the actual affected candidate');defect.exception={...approval,workaround:options.workaround,expires_at:options.expires,build_id:state.candidate,definition_hash:digest(defectDefinition(defect))};});
}
export function closeInterruptedRun(root,runId,options) {
  const approval=permission(options);
  return transaction(root,'close-interrupted-run',{run_id:runId,...approval},state=>{
    const run=state.runs[runId];need(run?.status==='running','Name the actual unfinished managed attempt');
    if(run.pid)need(!ownerAlive(run),'The original engine process may still be alive; verify that exact managed task before closing its record');
    run.status='interrupted';run.needs_recheck=true;return {ok:true,note:'Interrupted outcome retained; a passed matching --retry-runs execution is required.'};
  });
}
