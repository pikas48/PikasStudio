import {read,inside,evaluateGate,unresolvedFailures,unresolvedStageFailures,stages,stageIndex,requirements,recoveryRechecks,evidenceGate,receipts,validateReceipt} from './lib.mjs';
import {defectCheck,foundationCheck} from './project-checks.mjs';
import {requirementsCheck} from './requirements.mjs';
import {packageDiscoveryCheck} from './package-identity.mjs';
import fs from 'node:fs';

export function nextAction(root,state,invalid=[]){
 const action=(kind,next,why,inputs,output,verification,stop_condition,extra={})=>({ok:true,stage:state.stage,kind,next,why,owner:'Codex',inputs,output,verification,stop_condition,windows_only:true,beginner_mode:true,...extra});
 if(invalid.length)return action('recovery','Inspect the damaged records and propose a recovery plan.','Do not keep developing on records we cannot trust.',['production/studio-state.json',...invalid],'A recovery plan with affected records and approvals','Run recovery-plan, then validate after approved recovery.','Ask before retiring records or recovering a lock.',{ok:false,errors:invalid});
 const preparation=receipts(root,state).filter(receipt=>receipt.kind==='preparation').at(-1);
 if(preparation&&(preparation.status!=='completed'||preparation.result!=='passed'||validateReceipt(root,preparation,{fresh:true}).length))return action('preparation','Inspect the failed or interrupted Unity preparation and repeat it safely.','A previous pass cannot replace the latest unsuccessful import/compile preparation.',[preparation.id,preparation.details.report],'A successful preparation with preserved failed-attempt history','Run tools/unity/prepare-unity.ps1 after confirming the Editor is closed and the writer lease is free.','Stop if another Editor writer is active.');
 if(state.blockers.length)return action('blocker','Resolve the first blocker: '+state.blockers[0],'A blocked dependency comes before more features.',state.blockers,'A verified resolution and updated blocker list','Repeat the relevant check; remove the blocker only after it passes.','Ask if this needs spending, access, a product change, or outside coordination.');
 if(!state.profile.configured)return action('setup','Help you choose the smallest sensible Windows game profile.','We need a clear starting point before writing game code.',['Your game idea','production/profiles/'],'Approved game profile and smallest must-have loop','Configure the profile with your approval; check concept.','Ask for product and scope choices; explain the recommendation in everyday language.',{owner:'Codex with user approval'});
 const discovery=state.stage==='complete'?{ok:true}:packageDiscoveryCheck(root);
 if(!discovery.ok)return action('package-refresh','Refresh the saved package information from this project’s Editor.','The saved package locations or identities are outdated; this alone does not mean your game or progress is damaged.',['production/package-resolutions.json',...discovery.errors],'Fresh package facts, with existing progress and evidence preserved','Export loaded-package facts into a fresh production/runs folder through the selected safe Editor path; import-package-export, then repeat next and the affected checks. Do not edit Library or silently upgrade packages.','Stop for unsafe linked destinations, unavailable Editor access, or a real package/ownership change. Do not reset milestones or retire evidence just to refresh discovery.',{errors:discovery.errors});
 const failures=[...state.profile.platforms.flatMap(target=>unresolvedFailures(root,state,target,state.candidate_builds[target])),...unresolvedStageFailures(root,state,state.stage)];
 if(failures.length)return action('failed-check','Explain and resolve the failed '+failures[0].kind+' check.','A previous pass cannot cancel a later failure, including reviews from earlier milestones.',failures.map(r=>'production/evidence/'+r.id+'.json'),'A verified recheck, or an explicitly approved pivot/discard for a fully observed negative prototype hypothesis','Use supersedes for real rechecks. Explain the nearest affected milestone; request approval before reopening or changing scope. For a negative hypothesis retain its observations and use resolve-prototype only with user approval. Changed game files need a new build and verification.','Stop if the failure needs a scope, milestone reopening, pivot, purchase or discard decision.',{failure_ids:failures.map(r=>r.id),gate:evidenceGate(state,failures[0].kind)||state.stage});
 const rechecks=recoveryRechecks(root,state);if(rechecks.length)return action('recovery-recheck','Repeat the failed '+rechecks[0].criterion.slice(8)+' check whose damaged record was retired.','Recovering records did not repair or verify the game.',rechecks.map(decision=>decision.reason),'A real fresh passed check, then renewed affected milestone approval','Run the check after recovery on the current source/candidate; old results and newly filed old reviews do not clear it.','Ask only for a real game decision or milestone approval.',{gate:rechecks[0].gate,criterion:rechecks[0].criterion.slice(8)});
 if(state.requirements_baseline||stageIndex(state.stage)>=stageIndex('production')){
  const check=requirementsCheck(root,state,{required:true});
  if(!check.ok){
   if(check.invalid)return action('requirements-repair','Repair the unreadable or contradictory current verification plan.','The approved history is intact, but we cannot safely use these current definitions.',check.errors,'A readable current plan consistent with approved scope','Restore or repair the mutable feature/content/scenario definitions, then repeat requirements-check and affected checks. Do not replace the immutable approved baseline to hide an error.','Ask if the intended behavior cannot be recovered or requires a real scope change.');
   if(check.incomplete)return action('requirements-preparation','Complete the missing player-facing acceptance criteria.','The finish line needs actual behavior descriptions, not only feature names.',check.errors,'Required features with concrete acceptance criteria','Use player_acceptance or linked story Acceptance criteria; preserve the approved behavior and run requirements-check.','Ask only if the intended behavior is unclear or changes approved scope.');
   return action('requirements-choice','Explain the changed finish line and ask for approval before continuing.',check.errors.join(' '),['Approved requirements','Current required content and checks'],'An explicitly approved requirements baseline, then renewed affected verification','Use approve-requirements only after showing the exact changes; repeat stale checks.','Do not drop required content or weaken tests without your approval.',{owner:'User',changed:check.changed||[]});
  }
 }
 if(['beta','release-candidate','ship-ready','shipment-ready','launch'].includes(state.stage)){
  const defects=defectCheck(root,state);if(!defects.ok)return action('defects','Repair or verify the release-blocking bugs.','The game must work, not just have passing paperwork.',defects.errors,'Updated bug records and fresh candidate verification','Run defect-check and repeat the affected player scenarios.','Ask before accepting a major bug instead of fixing it.');
 }
 if(state.stage==='complete')return action('complete','The approved release workflow is complete.','There is no automatic publication or new feature work after completion.',['production/studio-state.json','docs/post-launch-plan.md'],'A brief release handover','State the verified build, known minor issues, and support plan.','Wait for a new user request.',{completed:true});
 if(state.stage==='shipment-ready'){
  const checks=['release-candidate','ship-ready'].map(g=>evaluateGate(root,state,g));
  const errors=checks.flatMap(c=>c.errors);
  if(!errors.length)return action('publication-choice','Your game is ready to hand over. Ask whether to publish it now.','Being ready to ship is separate from permission to publish.',['Approved candidate','Chosen Windows delivery channel'],'Your decision to publish or stop here','Run ready-check before any approved publication.','Do not publish, create store accounts, or spend money without explicit authorization.',{owner:'User'});
 }
 const queueFile=inside(root,'production/work-queue.json');let tasks=[];
 if(fs.existsSync(queueFile)){
  let queue;try{queue=read(queueFile);}catch(error){return action('planning','Repair the unreadable work queue before selecting a task.','The task list needs valid data, not guessed dependencies.',['production/work-queue.json',error.message],'A readable small work queue','Read the JSON and check every dependency.','Do not discard existing work without reviewing it.',{ok:false});}tasks=queue.items;
  const queueErrors=workQueueErrors(queue);if(queueErrors.length)return action('planning','Repair the work queue before selecting a task.','Tasks must use real stages, valid fields and dependencies without a loop.',queueErrors,'A valid ordered work queue','Check every task ID, stage, dependency and completion check.','Do not guess away missing dependencies.',{ok:false,errors:queueErrors});
  const available=tasks.filter(task=>task.stage===state.stage&&['todo','doing'].includes(task.status)&&task.depends_on.every(id=>tasks.some(t=>t.id===id&&t.status==='done')));
  available.sort((a,b)=>Number(b.id===state.current_work.story||b.story===state.current_work.story)-Number(a.id===state.current_work.story||a.story===state.current_work.story)||Number(b.status==='doing')-Number(a.status==='doing')||(a.priority??100)-(b.priority??100)||a.id.localeCompare(b.id));
  if(available.length){const task=available[0];return action('task',task.next,'This task is in the current stage and its dependencies are complete.',task.inputs,task.output,task.verification,task.stop_condition,{owner:task.owner||'Codex',task_id:task.id});}
  if(tasks.some(task=>task.stage===state.stage&&task.status!=='done'))return action('dependency','Resolve the blocked task dependencies before moving on.','No unfinished task in this stage is safe to start yet.',tasks.filter(t=>t.stage===state.stage&&t.status!=='done').map(t=>t.id),'An unblocked, verifiable task','Check the dependency list and finish or explicitly re-plan prerequisite work.','Ask if an earlier approved stage must reopen.');
 }
 const activeGate=state.stage==='shipment-ready'?'ship-ready':state.stage;
 const gate=evaluateGate(root,state,activeGate);
 if(gate.errors.length===0)return action('approval','Show what passed and ask whether to move to the next stage.','This stage and its release prerequisites have fresh evidence, but moving on is your decision.',gate.evidence,'Recorded stage approval','Advance only after the user approves this exact transition.','Wait for explicit user approval.',{owner:'User'});
 if(state.stage==='preproduction'&&!foundationCheck(root,state).ok)return action('engine-setup','Finish the missing Unity setup or build-plan item.','We need a working engine path before starting the playable experiment.',foundationCheck(root,state).errors,'Current-version integration checks, safe engine path, save plan and budgets','Run setup-engine only for missing/outdated setup facts, then foundation-check.','Recommend missing integrations; ask before installing or upgrading them.');
 const missing=gate.missing?.[0];
 const structural=gate.issues?.find(issue=>['acceptance','saves','hardware-plan','trace','content','assets','defects'].includes(issue.kind));
 if(structural){const guidance={
  acceptance:['Complete the required feature acceptance criteria before slice approval.','production/traceability.json','A clear player-facing acceptance list for each must-have feature','Use player_acceptance or the linked story Acceptance criteria section, then run requirements-check.'],
  saves:['Repair the save setup and repeat the affected save/recovery checks.','production/save-contract.json','A consistent save plan with existing test fixtures and fresh player verification','Match the approved saving profile; repeat save-related observations after policy, version or fixture changes.'],
  'hardware-plan':['Define the missing minimum and recommended Windows PC test setups.','production/hardware-matrix.json','Concrete selected PC configurations, settings, controls and acceptance','Codex maintains the matrix; repeat hardware checks after meaningful configuration changes. One real setup may cover both roles if that is the supported plan.'],
  trace:['Connect the unfinished feature to its task and verified results.','production/traceability.json','A feature linked to its real task, current build, tests and playthrough','Run trace-check after the actual work and checks; never invent completion links.'],
  content:['Finish or recheck the specific required game content listed below.','production/content-inventory.json','Completed required content with current-file, current-build verification','Run content-check and repeat the affected player paths before linking their results.'],
  assets:['Resolve the missing asset or package ownership proof listed below.','production/asset-ledger.json','Reviewed ownership records matching the actual assets and resolved packages','Run asset-check; use package export/identity collection when package location is unknown.'],
  defects:['Fix and recheck the release-blocking bugs listed below.','production/defects.json','Current-candidate bug verification','Run defect-check and the affected player scenarios.']
 };const [next,file,output,verification]=guidance[structural.kind];return action(structural.kind+'-repair',next,'A concrete completion problem is blocking this stage.',[file,...gate.issues.filter(issue=>issue.kind===structural.kind).map(issue=>issue.message)],output,verification,'Stop for a scope, ownership, purchase or unresolved game-quality decision.',{gate:structural.gate||state.stage});}
 const approval=gate.issues?.find(issue=>issue.kind==='approval');
 if(!missing&&approval)return action('approval','Show the refreshed release results and ask to renew '+approval.gate+' approval.','The earlier approval does not cover the current release choices.',[approval.message],'Renewed approval for this exact candidate','Reopen the affected release stage with authorization; preserve the game and earlier milestones.','Wait for explicit user approval.',{owner:'User',gate:approval.gate});
 const instructions={
  'concept-brief':['Turn your idea into one tiny playable loop.','design/game-vision.md and a reviewed concept brief'],
  'technical-plan':['Write the small technical plan for the first playable.','docs/architecture/technical-design.md and reviewed technical-plan evidence'],
  'scope-estimate':['Estimate the smallest complete game and explain the main risks.','A realistic scope estimate based on the approved loop'],
  'final-human-playtest':['Ask you to play this final build from launch to ending and exit.','Human feedback on clarity, enjoyment and completeness, with blocking issues fixed'],
  'prototype-playtest':['Build and play the smallest experiment for the biggest gameplay risk.','Observed prototype results; not a polished full game'],
  'prototype-decision':['Use the playtest result to recommend continuing, shrinking, or changing the idea.','A user-approved prototype decision'],
  build:['Build a fresh Windows player for the approved current work.','A candidate build receipt'],
  'automated-tests':['Add meaningful checks for this work and run both test modes.','Named passing tests mapped to feature/content/bug IDs'],
  'feature-complete':['Finish the next missing approved feature and test it.','Feature records linked to current candidate evidence'],
  'content-complete':['Finish and play the remaining required game content.','Content records linked to current candidate playthroughs'],
  'package-verification':['Package this candidate, install it separately, and play the required clean-install checks.','Verified package and actual installed-file inventory'],
  'distribution-verification':['After approved publication, download and play the customer-delivered version.','Delivery-channel identity and customer-path verification'],
  'support-review':['Review the released game’s support issues and the approved support plan.','A support review; no automatic new features or publication'],
  performance:['Measure this built game on the intended PC and compare it with the agreed limits.','Current built-player measurements and performance report'],
  regression:['Replay the important game paths and previously fixed bugs on this build.','Current regression observations and logs'],
  accessibility:['Check that the selected controls, text and accessibility options work in this build.','Current accessibility observations'],
  'asset-audit':['Review the final game’s assets, credits and ownership records.','A candidate-bound asset review'],
  hardware:['Play the final build on every selected minimum and recommended PC setup.','Per-configuration hardware_results with matching settings, scenarios and logs'],
  'release-readiness':['Review this exact candidate and its remaining release risks.','Current release-readiness review'],
  rollback:['Rehearse restoring the known-good release without damaging player data.','Observed rollback and recovery verification'],
  'support-plan':['Prepare clear known-issue, support and recovery instructions for players.','Reviewed support plan for this candidate'],
  'save-compatibility':['Check copied saves, update compatibility and safe recovery.','Current save/update verification'],
  'network-security':['Check the approved online features and failure/reconnection paths.','Current online/security verification'],
  localization:['Play the required paths and check text/fonts in every selected language.','Per-language language_results with actual scenarios and logs'],
  privacy:['Review the actual data this game collects and its player-facing notice.','Current privacy review'],
  monetization:['Verify only the purchases or advertising features approved for this game.','Current approved monetization verification'],
  signing:['Verify the final Windows signing result after the separately approved signing step.','Actual signature verification']
 };
 const [next,output]=instructions[missing?.criterion]||['Inspect and repair the specific unfinished check listed below.','A verified resolution of the listed problem'];
 return action('gate-work',next,'This is the next missing check for this stage or its release prerequisites.',['Current approved scope','production/studio-state.json',...gate.errors],output,'Run the actual check, register its report, update coverage links, then repeat gate-check.','Stop for scope changes, purchases, accounts, public actions, or a failed check that cannot be resolved safely.',{criterion:missing?.criterion||null,target:missing?.target||null,gate:missing?.gate||activeGate,channel:missing?.channel||null});
}
export function workQueueErrors(queue){
 const text=value=>typeof value==='string'&&!!value.trim(),tasks=queue?.items;
 if(queue?.schema_version!==1||!Array.isArray(tasks))return ['Work queue needs schema_version 1 and items array'];
 if(tasks.some(task=>!task||['id','next','output','verification','stop_condition'].some(key=>!text(task[key]))||![...stages,'shipment-ready'].includes(task.stage)||!['todo','doing','done','blocked'].includes(task.status)||['depends_on','inputs'].some(key=>!Array.isArray(task[key])||task[key].some(value=>!text(value)))||task.priority!==undefined&&(!Number.isFinite(task.priority)||task.priority<0)||['owner','story'].some(key=>task[key]!==undefined&&!text(task[key]))))return ['Task has an invalid stage, field type or priority'];
 const byId=new Map(tasks.map(task=>[task.id,task]));if(byId.size!==tasks.length)return ['Duplicate task IDs'];
 if(tasks.some(task=>task.depends_on.some(id=>!byId.has(id))))return ['Unknown dependency task'];
 const active=new Set(),visited=new Set();
 const cycle=id=>{if(active.has(id))return true;if(visited.has(id))return false;active.add(id);if(byId.get(id).depends_on.some(cycle))return true;active.delete(id);visited.add(id);return false;};
 return tasks.some(task=>cycle(task.id))?['Task dependencies contain a loop']:[];
}
