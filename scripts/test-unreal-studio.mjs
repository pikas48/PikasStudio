// SIMULATED engine tools/projects only. Never discovers a real engine or game.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as core from '../assets/unreal-project-template/tools/unreal/studio-core.mjs';
import {load,history,statePath,readJson,now,digest,transaction,recoverState,claim,release} from '../assets/unreal-project-template/tools/unreal/records.mjs';
import {automationResults} from '../assets/unreal-project-template/tools/unreal/engine-results.mjs';
import {run,abandonRun} from '../assets/unreal-project-template/tools/unreal/run.mjs';
import {main} from '../assets/unreal-project-template/tools/unreal/studio.mjs';
import {captureSource,compareSource} from '../assets/unreal-project-template/tools/unreal/project-facts.mjs';
import {createDelivery,selectDelivery,deliveryFacts,inspectInstallation,validateInstallation} from '../assets/unreal-project-template/tools/unreal/delivery.mjs';
import {configureSigning,prepareSignedCopy,sealSignedCopy} from '../assets/unreal-project-template/tools/unreal/signing.mjs';
import {fileHash} from '../assets/unreal-project-template/tools/unreal/project-facts.mjs';
import {ownershipRequirements,coverageInputs} from '../assets/unreal-project-template/tools/unreal/release-checks.mjs';
import {rules,minimumAffected} from '../assets/unreal-project-template/tools/unreal/contract.mjs';
import {ownerAlive} from '../assets/unreal-project-template/tools/unreal/process-owner.mjs';

const roots=[],template=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/unreal-project-template');
const put=(root,relative,value)=>{const file=path.join(root,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value));return file;};
const approval={confirm:true,approver:'SIMULATED user',reason:'SIMULATED reviewed result'};
function plan(){return {schema_version:1,engine:'Unreal',project_name:'SIMULATED fixture',engine_version:'5.8.0',profile:{platform:'Win64',project_type:'hybrid',languages:['en'],channels:['direct'],saves:false,online:false,purchases:false,telemetry:false,signing:false,live_service:false},target:{name:'Fixture',editor_target:'FixtureEditor',platform:'Win64',type:'Game',configuration:'Shipping',maps:['/Game/Main'],cultures:['en']},budgets:{frame_time_ms:20,memory_mb:512,loading_seconds:10,build_size_mb:512},features:[{id:'loop',required:true,paths:['Source/Loop.cpp'],acceptance:[{id:'complete-loop',description:'SIMULATED complete player loop'}]}],content:[{id:'main',required:true,paths:['Content/Main.umap'],acceptance:[{id:'main-map',description:'SIMULATED playable main map'}]}],tests:[{name:'Fixture.Loop',covers:['complete-loop']}],hardware:[{id:'minimum-pc',roles:['minimum','recommended'],os:'SIMULATED Windows',cpu:'SIMULATED CPU',gpu:'SIMULATED GPU',memory:'SIMULATED 8GB',resolution:'SIMULATED 720p',settings:'SIMULATED low',input:'keyboard-mouse'}]};}
function fixture({initialize=true,markdown=''}={}){
 const container=fs.mkdtempSync(path.join(os.tmpdir(),'pikas-unreal-studio-'));roots.push(container);const root=path.join(container,'Game'),engine=path.join(container,'EngineFixture');fs.mkdirSync(root);fs.mkdirSync(engine);
 put(root,'Fixture.uproject',{FileVersion:3,EngineAssociation:'SIMULATED'});put(root,'Source/Loop.cpp','SIMULATED source');put(root,'Content/Main.umap','SIMULATED map');put(root,'production/studio-state.md',markdown);put(engine,'Engine/Build/Build.version',{MajorVersion:5,MinorVersion:8,PatchVersion:0});
 const stub=put(container,'engine-stub.mjs',String.raw`
import fs from 'node:fs';import path from 'node:path';
const args=process.argv.slice(2),root=process.cwd(),control=JSON.parse(fs.readFileSync(path.join(root,'control.json')));
const put=(file,value)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value));};
const image=label=>{const b=Buffer.alloc(1024);b.write('MZ');b.writeUInt32LE(128,60);b.write('PE\0\0',128);b.writeUInt16LE(0x8664,132);b.writeUInt16LE(1,134);b.writeUInt16LE(240,148);b.writeUInt16LE(0x20b,152);b.writeUInt32LE(16,260);b.writeUInt32LE(512,408);b.writeUInt32LE(512,412);b.write('SIMULATED '+label,512);return b;};
const get=key=>args.find(value=>value.startsWith(key+'='))?.slice(key.length+1);
console.log('SIMULATED engine stdout');console.error('SIMULATED engine stderr');
if(control.hang)await new Promise(resolve=>setTimeout(resolve,30000));
if(control.drift)put(path.join(root,'Content/Main.umap'),'SIMULATED changed during execution');
if(control.requirementsDrift){const {updatePlan}=await import(control.coreModule);const {load}=await import(control.recordsModule);const state=load(root),plan=state.plan;plan.budgets.memory_mb++;updatePlan(root,plan,{confirm:true,approver:'SIMULATED',reason:'SIMULATED concurrent approved change',revision:state.revision});}
const report=get('-ReportExportPath');
if(report&&!control.missing){
 const names=['Fixture.Loop'],tests=names.map(name=>({fullTestPath:name,state:control.fail?'Fail':'Success',errors:control.fail?1:0,warnings:0,entries:[],deviceInstance:['SIMULATED-device']}));
 put(path.join(report,'index.json'),control.malformed?'not-json':{devices:[{instance:'SIMULATED-device',platform:control.wrongEnvironment?'Windows':'WindowsEditor'}],succeeded:control.fail?0:1,succeededWithWarnings:0,failed:control.fail?1:0,notRun:0,inProcess:0,tests});
}else if(!report&&!control.missing){
 const packaged=args.includes('BuildCookRun'),name=packaged?get('-target'):args[0],configuration=packaged?get('-clientconfig'):args[2],type=name.endsWith('Editor')?'Editor':'Game';
 const binary=path.join(root,'Binaries/Win64/'+name+'-'+configuration+'.exe');put(binary,image(name+' '+configuration));
 put(path.join(root,'Binaries/Win64/'+name+'-'+configuration+'.target'),{TargetName:name,Platform:'Win64',Configuration:control.wrongConfiguration?'Development':configuration,TargetType:type,Version:{MajorVersion:5,MinorVersion:control.wrongEngine?7:8,PatchVersion:0},BuildPlugins:['EnginePlugin'],PluginNameToEnabledState:{EnginePlugin:true,InactivePlugin:false},BuildProducts:[{Path:binary,Type:'Executable'}]});
 const archive=get('-archivedirectory');if(archive){const player=control.wrapper?path.join(archive,'Windows'):archive;put(path.join(player,'Fixture.exe'),image('bootstrap'));put(path.join(player,'Fixture/Binaries/Win64/'+(control.renameRuntime?'RenamedRuntime.exe':path.basename(binary))),control.wrongPayload?'MZ WRONG':fs.readFileSync(binary));put(path.join(player,'Fixture/Content/Paks/Fixture.pak'),'SIMULATED cooked payload');}
}
process.exitCode=control.exit??0;
`);
 put(root,'control.json',{});put(root,'production/runs/setup/help.log','SIMULATED installed tool help checked');
 const tool={executable:process.execPath,prefix:[stub],help_artifact:'production/runs/setup/help.log'};
 put(root,'production/engine-tools.local.json',{schema_version:1,engine_root:engine,tools:{compile:tool,automation:tool,package:tool},receipts:Object.fromEntries(['FixtureEditor:Development','Fixture:Development','Fixture:Shipping'].map(key=>[key,{scope:'project',path:'Binaries/Win64/'+key.replace(':','-')+'.target'}]))});
 if(initialize)core.initialize(root,plan());return {container,root,engine,config:'production/engine-tools.local.json'};
}
function observation(f,kind,checks,{result='passed',context={},environment='planning',method='review',supersedes=[],recheckOf=[],mutate,details,artifacts=[]}={}){
 const full=fs.existsSync(path.join(f.root,'production/unreal-inputs.local.json'))&&readJson(f.root,'production/unreal-inputs.local.json').enabled===true,engineRoot=!full&&['vision','design','rights'].includes(kind)?undefined:f.engine;
 const started=core.planObservation(f.root,{kind,checks,actor:'SIMULATED observer',environment,context},{engineRoot});
 if(mutate)mutate();const raw=put(f.root,'production/runs/'+String(Date.now())+'-'+Math.random()+'/observation.log','SIMULATED actual observation');
 const observedDetails=typeof details==='function'?details(started):details;
 const relative=path.relative(f.root,raw).replaceAll('\\','/'),report={schema_version:1,kind,method,result,actor:'SIMULATED observer',environment,observation_plan:started.observation_plan,started_at:now(),finished_at:now(),context,checks:checks.map(id=>({id,result,observation:'SIMULATED observed '+id})),artifacts:[relative,...artifacts],...(observedDetails?{details:observedDetails}:{})};
 const reportPath='production/runs/report-'+Math.random()+'.json';put(f.root,reportPath,report);return core.recordObservation(f.root,reportPath,{engineRoot,supersedes,recheckOf});
}
test.after(()=>{for(const root of roots){assert.equal(path.dirname(path.resolve(root)),path.resolve(os.tmpdir()));assert.ok(path.basename(root).startsWith('pikas-unreal-studio-'));assert.equal(fs.lstatSync(root).isSymbolicLink(),false);fs.rmSync(root,{recursive:true,force:true});}});

test('independent Unreal initialize, status and actual installed CLI do not require Unity files',()=>{
 const f=fixture();assert.equal(core.status(f.root).stage,'concept');assert.equal(fs.existsSync(path.join(f.root,'production/studio-state.json')),false);
 fs.cpSync(path.join(template,'tools'),path.join(f.root,'tools'),{recursive:true});const result=spawnSync(process.execPath,[path.join(f.root,'tools/unreal/studio.mjs'),'status','--project',f.root],{encoding:'utf8'});assert.equal(result.status,0,result.stdout);assert.equal(JSON.parse(result.stdout).engine,'Unreal');assert.equal(history(f.root).length,1);
});
test('populated Markdown adoption needs actual authorization and preserves the old progress without certifying it',()=>{
 const f=fixture({initialize:false,markdown:'- Current stage: beta\n| 2026-10-01 | approved |'});assert.throws(()=>core.initialize(f.root,plan()),/approval/);assert.throws(()=>core.initialize(f.root,plan(),approval),/adoption/);
 assert.throws(()=>core.initialize(f.root,plan(),{...approval,adopt:true}),/actual --stage/);core.initialize(f.root,plan(),{...approval,adopt:true,stage:'beta'});const state=load(f.root);assert.equal(state.stage,'beta');assert.equal(Object.keys(state.approvals).length,0);assert.match(fs.readFileSync(path.join(f.root,state.adoption.artifacts[0].path),'utf8'),/beta/);assert.throws(()=>core.initialize(f.root,plan()),/already exist/);
});
test('blank starter fields are fresh initialization; malformed plans and unknown CLI options write nothing',()=>{
 const f=fixture({initialize:false,markdown:'- Current stage:\n- Current milestone/candidate:\n- Active blockers:\n'});const invalid=plan();invalid.example_only=true;assert.throws(()=>core.initialize(f.root,invalid),/unchanged example/);assert.equal(fs.existsSync(path.join(f.root,statePath)),false);core.initialize(f.root,plan());assert.throws(()=>main(['status','--project',f.root,'--engine-root',f.engine]),/Unknown option/);
});
test('Unreal state history detects altered state, supports approved exact-head recovery, and rejects damaged history',()=>{
 const f=fixture();const original=load(f.root);put(f.root,statePath,{...original,stage:'complete'});assert.equal(core.nextAction(f.root).action,'recover-records');assert.throws(()=>recoverState(f.root,{}),/approval/);const restored=recoverState(f.root,approval);assert.equal(load(f.root).stage,'concept');assert.match(fs.readFileSync(path.join(f.root,restored.backup),'utf8'),/complete/);
 put(f.root,'production/unreal/history/00000000.json',{});assert.throws(()=>recoverState(f.root,approval),/integrity/);
});
test('revision conflicts and cyclic, missing, later-stage or unbounded task dependencies are rejected',()=>{
 const f=fixture(),task={id:'vision',stage:'concept',priority:1,status:'ready',owner:'SIMULATED lead',outcome:'SIMULATED vision',dependencies:[],inputs:[],allowed_paths:['design'],verification:{kind:'vision',checks:['player']},stop_condition:'SIMULATED scope decision'};
 core.setTasks(f.root,[task],0);assert.equal(core.nextAction(f.root).task.id,'vision');assert.throws(()=>core.setTasks(f.root,[],0),/revision conflict/);
 const other={...task,id:'other'};assert.throws(()=>core.setTasks(f.root,[{...task,dependencies:['missing']}],1),/Missing/);assert.throws(()=>core.setTasks(f.root,[{...task,dependencies:['other']},{...other,dependencies:['vision']}],1),/Cyclic/);assert.throws(()=>core.setTasks(f.root,[{...task,dependencies:['other']},{...other,stage:'beta'}],1),/later stage/);assert.throws(()=>core.setTasks(f.root,[{...task,allowed_paths:['../outside']}],1),/relative/);
});
test('observed concept evidence cannot advance without user approval and retains an immutable report',()=>{
 const f=fixture();assert.equal(core.gateCheck(f.root,'concept').ok,false);const result=observation(f,'vision',['player','core-loop','scope','risks']);assert.equal(result.ok,true);assert.equal(core.gateCheck(f.root,'concept').ok,true);assert.throws(()=>core.approveGate(f.root,'concept',{}),/approval/);core.approveGate(f.root,'concept',approval);assert.equal(load(f.root).stage,'preproduction');assert.equal(history(f.root).at(-1).action,'approve-gate');
});
test('failed observations and failed retries remain active until every failure is explicitly rechecked',()=>{
 const f=fixture(),checks=['player','core-loop','scope','risks'];const first=observation(f,'vision',checks,{result:'failed'}),second=observation(f,'vision',checks,{result:'failed',recheckOf:[first.receipt_id]});assert.equal(core.activeFailures(f.root,load(f.root)).length,2);observation(f,'vision',checks);assert.equal(core.gateCheck(f.root,'concept').ok,false);observation(f,'vision',checks,{supersedes:[first.receipt_id,second.receipt_id]});assert.equal(core.activeFailures(f.root,load(f.root)).length,0);assert.equal(core.gateCheck(f.root,'concept').ok,true);
});
test('unrelated recheck contexts and incomplete case coverage cannot clear failures',()=>{
 const f=fixture(),failed=observation(f,'vision',['player','scope'],{result:'failed',context:{group:'one'}});assert.throws(()=>observation(f,'vision',['player','scope'],{context:{group:'two'},supersedes:[failed.receipt_id]}),/same actual context/);assert.throws(()=>observation(f,'vision',['player'],{context:{group:'one'},supersedes:[failed.receipt_id]}),/explicitly rechecked/);
});
test('raw artifacts are retained as copies and mutations of retained proof block progress',()=>{
 const f=fixture(),result=observation(f,'vision',['player']);const receipt=core.receipt(f.root,load(f.root),result.receipt_id);put(f.root,receipt.original_artifacts[0].path,'SIMULATED later working draft');assert.equal(core.activeFailures(f.root,load(f.root)).length,0);put(f.root,receipt.retained_artifacts[0].path,'SIMULATED damaged retained proof');assert.equal(core.nextAction(f.root).action,'inspect-damaged-evidence');
});
test('approved retirement retains damaged evidence and resets approvals without inventing passes',()=>{
 const f=fixture(),result=observation(f,'vision',['player','core-loop','scope','risks']);core.approveGate(f.root,'concept',approval);const value=core.receipt(f.root,load(f.root),result.receipt_id);put(f.root,value.retained_artifacts[0].path,'SIMULATED damage');assert.throws(()=>core.retireEvidence(f.root,[result.receipt_id],{}),/approval/);core.retireEvidence(f.root,[result.receipt_id],approval);const state=load(f.root);assert.equal(state.stage,'preproduction');assert.equal(Object.keys(state.approvals).length,0);assert.equal(state.retired[result.receipt_id].result,'retired-untrusted-not-passed');assert.equal(core.nextAction(f.root).action,'revalidate-earlier-gate');
});
test('source drift during an observed check retains a failed record rather than a pass',()=>{
 const f=fixture(),result=observation(f,'prototype',['hypothesis','experiment','result','decision'],{environment:'Editor',method:'human',mutate:()=>put(f.root,'Content/Main.umap','SIMULATED changed')});assert.equal(result.result,'failed');assert.equal(result.source_stable,false);assert.equal(core.activeFailures(f.root,load(f.root)).length,1);
});
test('requirements changes preserve history and invalidate old approvals with revision protection',()=>{
 const f=fixture();observation(f,'vision',['player','core-loop','scope','risks']);core.approveGate(f.root,'concept',approval);const state=load(f.root),changed=plan();changed.budgets.memory_mb=768;assert.throws(()=>core.updatePlan(f.root,changed,{...approval,revision:0}),/revision conflict/);core.updatePlan(f.root,changed,{...approval,revision:state.revision});assert.equal(load(f.root).approvals.concept.id,state.approvals.concept.id);assert.equal(core.approvalCurrent(load(f.root),'concept'),true);assert.equal(core.nextAction(f.root).action,'collect-missing-evidence');
});
test('completion waits and unfinished release enforcement never reports shipment ready',()=>{
 const f=fixture();transaction(f.root,'SIMULATED terminal setup',{},state=>{state.stage='complete';});assert.equal(core.nextAction(f.root).action,'wait');const result=core.gateCheck(f.root,'ship-ready',{engineRoot:f.engine});assert.equal(result.ok,false);assert.equal(result.shipment_ready,false);assert.match(result.errors.join(' '),/input resolution|finish line/);assert.throws(()=>core.beginLaunch(f.root,approval),/shipment-ready/);
});
test('Unreal operations stop at wrong-engine and ambiguous roots before writes',()=>{
 const f=fixture({initialize:false});put(f.root,'Packages/manifest.json',{});put(f.root,'ProjectSettings/ProjectVersion.txt','SIMULATED');fs.mkdirSync(path.join(f.root,'Assets'));assert.throws(()=>core.initialize(f.root,plan()),/Ambiguous/);assert.equal(fs.existsSync(path.join(f.root,statePath)),false);
});
test('linked observation/history destinations preserve external sentinel files',()=>{
 const f=fixture(),external=path.join(f.container,'Outside');fs.mkdirSync(external);put(external,'keep.txt','SIMULATED preserve');fs.symlinkSync(external,path.join(f.root,'production/runs/linked'),process.platform==='win32'?'junction':'dir');try{assert.throws(()=>main(['record-observation','--project',f.root,'--file','production/runs/linked/keep.txt']),/Linked/);assert.equal(fs.readFileSync(path.join(external,'keep.txt'),'utf8'),'SIMULATED preserve');}finally{fs.unlinkSync(path.join(f.root,'production/runs/linked'));}
});
test('Automation parser rejects empty missing skipped pending inconsistent duplicate and failed cases',()=>{
 const base={devices:[{instance:'SIMULATED',platform:'WindowsEditor'}],succeeded:1,succeededWithWarnings:0,failed:0,notRun:0,inProcess:0,tests:[{fullTestPath:'Fixture.Loop',state:'Success',errors:0,warnings:0,entries:[],deviceInstance:['SIMULATED']}]};assert.equal(automationResults(base,['Fixture.Loop']).ok,true);
 assert.throws(()=>automationResults({...base,tests:[]},['Fixture.Loop']),/Actual Automation/);assert.equal(automationResults(base,['Missing']).ok,false);
 for(const state of ['Skipped','NotRun','InProcess','Fail','Unknown'])assert.equal(automationResults({...base,tests:[{...base.tests[0],state}]},['Fixture.Loop']).ok,false);
 assert.equal(automationResults({...base,succeeded:2},['Fixture.Loop']).ok,false);assert.throws(()=>automationResults({...base,tests:[base.tests[0],base.tests[0]]},['Fixture.Loop']),/duplicated/);assert.equal(automationResults({...base,tests:[{...base.tests[0],errors:1}]},['Fixture.Loop']).ok,false);
});
test('managed compile uses actual target results and preserves command stdout stderr and receipt',async()=>{
 const f=fixture(),result=await run(f.root,'compile',f.config);assert.equal(result.ok,true,JSON.stringify(result));const value=core.receipt(f.root,load(f.root),result.receipt_id);assert.equal(value.report.details.target.type,'Editor');assert.equal(value.producer,'managed-run');assert.ok(value.original_artifacts.some(file=>file.path.endsWith('/stdout.log')));assert.ok(value.original_artifacts.some(file=>file.path.endsWith('/stderr.log')));assert.equal(fs.existsSync(path.join(f.root,'production/unreal/editor.lock')),false);
});
test('managed Automation parses actual raw JSON and retains repeated failures until explicit rechecks',async()=>{
 const f=fixture();put(f.root,'control.json',{fail:true});const first=await run(f.root,'automation',f.config),second=await run(f.root,'automation',f.config,{recheckOf:[first.receipt_id]});assert.equal(first.ok,false);assert.equal(second.ok,false);assert.equal(core.activeFailures(f.root,load(f.root)).length,2);put(f.root,'control.json',{});const passed=await run(f.root,'automation',f.config,{supersedes:[first.receipt_id,second.receipt_id]});assert.equal(passed.ok,true,JSON.stringify(passed));assert.equal(core.activeFailures(f.root,load(f.root)).length,0);
});
test('zero-exit missing or malformed Automation reports remain failed attempts',async()=>{
 const f=fixture();for(const control of [{missing:true},{malformed:true}]){put(f.root,'control.json',control);const result=await run(f.root,'automation',f.config);assert.equal(result.ok,false);assert.equal(load(f.root).runs[result.run_id].status,'completed');assert.equal(core.receipt(f.root,load(f.root),result.receipt_id).result,'failed');}
});
test('managed package matches actual target runtime bytes and binds nested payload identity',async()=>{
 const f=fixture(),result=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(result.ok,true,JSON.stringify(result));core.selectCandidate(f.root,result.receipt_id);const state=load(f.root),candidate=core.currentCandidate(f.root,state,{shipping:true});assert.equal(candidate.report.details.target.configuration,'Shipping');const inventory=readJson(f.root,candidate.report.details.inventory);put(f.root,inventory.files.find(entry=>entry.path.endsWith('.pak')).path,'SIMULATED changed package');assert.throws(()=>core.currentCandidate(f.root,state,{shipping:true}),/package files changed/);
});
test('Development packages cannot satisfy final Shipping and wrong config/payload packages fail',async()=>{
 const f=fixture(),result=await run(f.root,'package',f.config);assert.equal(result.ok,true);core.selectCandidate(f.root,result.receipt_id);assert.throws(()=>core.currentCandidate(f.root,load(f.root),{shipping:true}),/Shipping/);
 for(const control of [{wrongConfiguration:true},{wrongPayload:true}]){put(f.root,'control.json',control);const bad=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(bad.ok,false);assert.throws(()=>core.selectCandidate(f.root,bad.receipt_id),/successful managed/);}
});
test('managed source and requirements drift retain failed attempts with their original plans',async()=>{
 const f=fixture();put(f.root,'control.json',{drift:true});const drift=await run(f.root,'automation',f.config);assert.equal(drift.source_stable,false);assert.equal(drift.result,'failed');
 put(f.root,'control.json',{requirementsDrift:true,coreModule:new URL('../assets/unreal-project-template/tools/unreal/studio-core.mjs',import.meta.url).href,recordsModule:new URL('../assets/unreal-project-template/tools/unreal/records.mjs',import.meta.url).href});const changed=await run(f.root,'automation',f.config);assert.equal(changed.requirements_stable,false);assert.equal(changed.result,'failed');
});
test('timeouts and cancellation terminate their managed attempt and retain a failure',async()=>{
 const f=fixture();put(f.root,'control.json',{hang:true});const timeout=await run(f.root,'automation',f.config,{timeoutMs:150});assert.equal(timeout.ok,false);assert.equal(core.receipt(f.root,load(f.root),timeout.receipt_id).report.process.timed_out,true);
 const controller=new AbortController();controller.abort();const cancelled=await run(f.root,'automation',f.config,{signal:controller.signal});assert.equal(cancelled.ok,false);assert.equal(core.receipt(f.root,load(f.root),cancelled.receipt_id).report.process.cancelled,true);
});
test('one Editor writer blocks a competing managed run without replacing the lease',async()=>{
 const f=fixture(),token=claim(f.root,'production/unreal/editor.lock','SIMULATED existing writer');try{await assert.rejects(run(f.root,'automation',f.config),/EEXIST/);assert.equal(readJson(f.root,'production/unreal/editor.lock').token,token);}finally{release(f.root,'production/unreal/editor.lock',token);}
});
test('manual JSON cannot impersonate managed compilation tests or build evidence',()=>{
 const f=fixture();for(const kind of ['compile','automation','build'])assert.throws(()=>observation(f,kind,['fake'],{environment:'Editor',method:'automated'}),/managed engine/);
});

test('an unexpectedly failed managed recheck stays registered instead of dropping its attempt',async()=>{
 const f=fixture();put(f.root,'control.json',{fail:true});const first=await run(f.root,'automation',f.config),retry=await run(f.root,'automation',f.config,{supersedes:[first.receipt_id]});assert.equal(retry.ok,false);assert.deepEqual(core.receipt(f.root,load(f.root),retry.receipt_id).recheck_of,[first.receipt_id]);assert.equal(core.activeFailures(f.root,load(f.root)).length,2);
});
test('retired damaged evidence cannot revive older passing evidence as its fresh recheck',()=>{
 const f=fixture(),checks=['player','core-loop','scope','risks'];observation(f,'vision',checks);const damaged=observation(f,'vision',checks);core.retireEvidence(f.root,[damaged.receipt_id],approval);assert.equal(core.gateCheck(f.root,'concept').ok,false);observation(f,'vision',checks);assert.equal(core.gateCheck(f.root,'concept').ok,true);
});
test('closing an interrupted run preserves a blocking recheck duty, including failed retries',async()=>{
 const f=fixture(),planned=core.planObservation(f.root,{kind:'automation',actor:'Unreal managed runner',environment:'Editor',checks:['Fixture.Loop','automation-completeness','run-completion'],context:{suite:['Fixture.Loop']}},{engineRoot:f.engine});
 transaction(f.root,'SIMULATED crash',{},state=>{state.runs['interrupted-1']={id:'interrupted-1',action:'automation',status:'running',pid:null,observation_plan:planned.observation_plan};});assert.equal(core.nextAction(f.root).action,'inspect-interrupted-run');abandonRun(f.root,'interrupted-1',approval);assert.equal(core.nextAction(f.root).action,'recheck-interrupted-run');
 put(f.root,'control.json',{fail:true});const retry=await run(f.root,'automation',f.config,{retryRuns:['interrupted-1']});assert.equal(retry.ok,false);assert.equal(load(f.root).runs['interrupted-1'].needs_recheck,true);
 put(f.root,'control.json',{});const passed=await run(f.root,'automation',f.config,{retryRuns:['interrupted-1'],recheckOf:[retry.receipt_id]});assert.equal(passed.ok,true,JSON.stringify(passed));assert.equal(load(f.root).runs['interrupted-1'].needs_recheck,false);assert.equal(core.activeFailures(f.root,load(f.root)).length,0);
});
test('actual target engine and actual Automation environment must match the selected engine and Editor path',async()=>{
 const f=fixture();put(f.root,'control.json',{wrongEngine:true});assert.equal((await run(f.root,'compile',f.config)).ok,false);put(f.root,'control.json',{wrongEnvironment:true});assert.equal((await run(f.root,'automation',f.config)).ok,false);
});
test('native argument arrays preserve project paths containing spaces and shell metacharacters',async()=>{
 const f=fixture(),moved=path.join(f.container,'Game & [fixture] space');assert.equal(path.dirname(f.root),path.dirname(moved));assert.equal(path.dirname(f.root),f.container);fs.renameSync(f.root,moved);f.root=moved;const result=await run(f.root,'compile',f.config);assert.equal(result.ok,true,JSON.stringify(result));
});
test('performance measurements and actual hardware identity determine the result instead of the submitted pass label',async()=>{
 const f=fixture();const build=await run(f.root,'package',f.config);core.selectCandidate(f.root,build.receipt_id);
 const checks=['frame-time','memory','loading'],hardware={...plan().hardware[0],physical_pc:true},details={hardware,measurements:{frame_time_ms:16,memory_mb:400,loading_seconds:3}};
 const passed=observation(f,'performance',checks,{environment:'DevelopmentGame',method:'human',context:{group:hardware.id},details});assert.equal(passed.ok,true);
 const failed=observation(f,'performance',checks,{environment:'DevelopmentGame',method:'human',context:{group:hardware.id},details:{...details,measurements:{...details.measurements,memory_mb:900}}});assert.equal(failed.ok,false);assert.equal(core.receipt(f.root,load(f.root),failed.receipt_id).report.checks.find(check=>check.id==='memory').result,'failed');
});

function enableFullInputs(f){
 for(const relative of ['Engine/Config/DefaultEngine.ini','Engine/Content/Default.uasset','Engine/Shaders/Default.usf','Engine/Binaries/Win64/Engine.dll','Engine/Source/Runtime/Core.cpp'])put(f.engine,relative,'SIMULATED '+relative);
 for(const name of ['EnginePlugin','InactivePlugin']){put(f.engine,'Engine/Plugins/'+name+'/'+name+'.uplugin',{FileVersion:3,Version:1,CreatedBy:'SIMULATED provider'});put(f.engine,'Engine/Plugins/'+name+'/Source/Runtime.cpp','SIMULATED '+name);}
 const sdk=path.join(f.container,'SdkFixture');put(sdk,'Include/header.h','SIMULATED SDK');
 put(f.root,'Binaries/Win64/Fixture-Shipping.target',{TargetName:'Fixture',Platform:'Win64',Configuration:'Shipping',TargetType:'Game',Version:{MajorVersion:5,MinorVersion:8,PatchVersion:0},BuildPlugins:['EnginePlugin'],PluginNameToEnabledState:{EnginePlugin:true,InactivePlugin:false}});
 const config={schema_version:1,enabled:true,engine_root:f.engine,target_receipt:{scope:'project',path:'Binaries/Win64/Fixture-Shipping.target'},external_admissions:[],toolchain_inputs:[{id:'selected-sdk',path:sdk,roles:['compiler','windows-sdk']}]};put(f.root,'production/unreal-inputs.local.json',config);return config;
}
test('full inputs cover actual selected engine code binaries plugins descriptors and SDKs without hashing host paths',()=>{
 const f=fixture();enableFullInputs(f);const snapshot=captureSource(f.root,{engineRoot:f.engine});assert.equal(snapshot.inputs_complete,true);assert.ok(snapshot.files.some(entry=>entry.path==='@engine/Engine/Source/Runtime/Core.cpp'));assert.ok(snapshot.files.some(entry=>entry.path==='@plugin/EnginePlugin/Source/Runtime.cpp'));assert.equal(snapshot.files.some(entry=>entry.path==='@plugin/InactivePlugin/Source/Runtime.cpp'),false);assert.ok(snapshot.files.some(entry=>entry.path==='@plugin-registry/InactivePlugin.uplugin'));assert.ok(snapshot.files.some(entry=>entry.path==='@toolchain/selected-sdk/Include/header.h'));
 put(f.engine,'Engine/Source/Runtime/Core.cpp','SIMULATED engine change');assert.equal(compareSource(f.root,snapshot,{engineRoot:f.engine}).ok,false);
});
test('full input resolution detects SDK changes and formerly inactive plugin descriptor changes',()=>{
 const f=fixture(),config=enableFullInputs(f),snapshot=captureSource(f.root,{engineRoot:f.engine});put(config.toolchain_inputs[0].path,'Include/header.h','SIMULATED changed SDK');assert.equal(compareSource(f.root,snapshot,{engineRoot:f.engine}).ok,false);
 const next=captureSource(f.root,{engineRoot:f.engine});put(f.engine,'Engine/Plugins/InactivePlugin/InactivePlugin.uplugin',{FileVersion:3,EnabledByDefault:true});assert.equal(compareSource(f.root,next,{engineRoot:f.engine}).ok,false);
});
test('external module/plugin inputs require reviewed physical admissions and their contents affect freshness',()=>{
 const f=fixture(),config=enableFullInputs(f),outside=path.join(f.container,'ExternalFixture');put(outside,'Source/External.cpp','SIMULATED external module');put(f.root,'Fixture.uproject',{FileVersion:3,AdditionalRootDirectories:[outside]});assert.throws(()=>captureSource(f.root,{engineRoot:f.engine}),/no explicit reviewed admission/);
 config.external_admissions=[{id:'shared-module',path:outside}];put(f.root,'production/unreal-inputs.local.json',config);const snapshot=captureSource(f.root,{engineRoot:f.engine});assert.ok(snapshot.files.some(entry=>entry.path==='@external/shared-module/Source/External.cpp'));put(outside,'Source/External.cpp','SIMULATED changed external module');assert.equal(compareSource(f.root,snapshot,{engineRoot:f.engine}).ok,false);
});
test('unresolved effective plugins, mismatched engine, missing SDK roles and linked inputs fail closed',()=>{
 const f=fixture(),config=enableFullInputs(f);put(f.root,'Binaries/Win64/Fixture-Shipping.target',{TargetName:'Fixture',TargetType:'Game',Platform:'Win64',Configuration:'Shipping',Version:{MajorVersion:5,MinorVersion:8,PatchVersion:0},BuildPlugins:['Unknown'],PluginNameToEnabledState:{Unknown:true}});assert.throws(()=>captureSource(f.root,{engineRoot:f.engine}),/cannot be resolved/);
 enableFullInputs(f);const wrong={...config,engine_root:f.root};put(f.root,'production/unreal-inputs.local.json',wrong);assert.throws(()=>captureSource(f.root,{engineRoot:f.engine}),/different selected engine/);
 config.toolchain_inputs[0].roles=['compiler'];put(f.root,'production/unreal-inputs.local.json',config);assert.throws(()=>captureSource(f.root,{engineRoot:f.engine}),/Windows SDK/);
 const valid=enableFullInputs(f),external=path.join(f.container,'AliasOutside');fs.mkdirSync(external);fs.symlinkSync(external,path.join(f.engine,'Engine/Source/linked'),process.platform==='win32'?'junction':'dir');try{assert.throws(()=>captureSource(f.root,{engineRoot:f.engine}),/Linked/);}finally{fs.unlinkSync(path.join(f.engine,'Engine/Source/linked'));}
});
test('full input package runs and relocations retain equivalent source identity across PCs',async()=>{
 const f=fixture();enableFullInputs(f);const result=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(result.ok,true,JSON.stringify(result));const before=captureSource(f.root,{engineRoot:f.engine});
 const moved=path.join(f.container,'RenamedEngine');assert.equal(path.dirname(f.engine),f.container);assert.equal(path.dirname(moved),f.container);fs.renameSync(f.engine,moved);f.engine=moved;
 for(const relative of ['production/unreal-inputs.local.json','production/engine-tools.local.json']){const config=readJson(f.root,relative);config.engine_root=moved;put(f.root,relative,config);}
 assert.equal(compareSource(f.root,before,{engineRoot:moved}).ok,true);
});

async function shippingDelivery(f,{format='zip'}={}){
 const built=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(built.ok,true,JSON.stringify(built));core.selectCandidate(f.root,built.receipt_id);const delivered=createDelivery(f.root,{engineRoot:f.engine,format});selectDelivery(f.root,delivered.delivery_id);return delivered;
}
function installedCopy(f){
 const state=load(f.root),manifest=deliveryFacts(f.root,state),destination=path.join(f.container,'Installed-'+Math.random());fs.cpSync(path.join(f.root,manifest.source_folder),destination,{recursive:true});
 const inspected=inspectInstallation(f.root,{install:destination,entryPoint:'Fixture.exe',environmentId:'SIMULATED-clean-windows',userData:'SIMULATED isolated copied user data'});return {...inspected,folder:destination};
}
test('ZIP delivery verifies expanded bytes and independent installation while preserving the original',async()=>{
 const f=fixture();await shippingDelivery(f);const installed=installedCopy(f),state=load(f.root);assert.equal(validateInstallation(f.root,state,installed.installation),true);
 const manifest=deliveryFacts(f.root,state);assert.throws(()=>inspectInstallation(f.root,{install:path.join(f.root,manifest.source_folder),entryPoint:'Fixture.exe',environmentId:'SIMULATED',userData:'SIMULATED'}),/physically separate/);
 const original=fileHash(path.join(f.root,manifest.artifact));put(f.root,manifest.artifact,Buffer.from('SIMULATED corrupted archive'));assert.throws(()=>deliveryFacts(f.root,state),/archive bytes changed/);assert.notEqual(fileHash(path.join(f.root,manifest.artifact)),original);
});
test('directory delivery validates actual contents and refuses nested outputs before touching the candidate',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});assert.equal(validateInstallation(f.root,load(f.root),installedCopy(f).installation),true);
 const candidate=core.currentCandidate(f.root,load(f.root)),raw=readJson(f.root,candidate.report.details.inventory);assert.throws(()=>createDelivery(f.root,{engineRoot:f.engine,out:raw.folder+'/Forbidden'}),/outside the candidate/);assert.equal(fs.existsSync(path.join(f.root,raw.folder+'/Forbidden')),false);
});
test('installation ancestor aliases cannot make the candidate count as a separate copy',async()=>{
 const f=fixture();await shippingDelivery(f);const manifest=deliveryFacts(f.root,load(f.root)),alias=path.join(f.container,'Alias');fs.symlinkSync(path.join(f.root,manifest.source_folder),alias,process.platform==='win32'?'junction':'dir');try{assert.throws(()=>inspectInstallation(f.root,{install:alias,entryPoint:'Fixture.exe',environmentId:'SIMULATED',userData:'SIMULATED'}),/physically separate|Linked/);}finally{fs.unlinkSync(alias);}
});
function fakeSigned(file){const bytes=fs.readFileSync(file),security=152+112+32,certificate=Buffer.alloc(16);certificate.writeUInt32LE(16,0);certificate.writeUInt16LE(0x200,4);certificate.writeUInt16LE(2,6);certificate.write('SIMULATE',8);bytes.writeUInt32LE(bytes.length,security);bytes.writeUInt32LE(16,security+4);fs.writeFileSync(file,Buffer.concat([bytes,certificate]));}
const thumb='a'.repeat(40);
const signatureProof=file=>({schema_version:1,type:'windows-authenticode',path:file,file_sha256:fileHash(file),checked_at:now(),tool:'Get-AuthenticodeSignature',status:'Valid',signature_type:'Authenticode',signer_thumbprint:thumb,timestamped:true});
test('optional signing preserves root and nested executables, seals a derivative and renews final approvals',async()=>{
 const f=fixture(),changed=plan();changed.profile.signing=true;core.updatePlan(f.root,changed,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);
 const policy={entry_point:'Fixture.exe',files:['Fixture.exe','Fixture/Binaries/Win64/Fixture-Shipping.exe'],expected_thumbprints:[thumb],timestamp_required:true};assert.throws(()=>configureSigning(f.root,policy,{}),/approval/);configureSigning(f.root,policy,approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});
 const parent=core.currentCandidate(f.root,load(f.root)),source=readJson(f.root,parent.report.details.inventory),before=source.files.map(file=>[file.path,fileHash(path.join(f.root,file.path))]);for(const file of policy.files)fakeSigned(path.join(f.root,copy.folder,file));
 const sealed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof});assert.equal(sealed.ok,true,JSON.stringify(sealed));core.selectCandidate(f.root,sealed.receipt_id);assert.equal(core.currentCandidate(f.root,load(f.root),{shipping:true}).producer,'signed-copy');for(const [file,hash]of before)assert.equal(fileHash(path.join(f.root,file)),hash);
});
test('signature failures remain registered, only a real-shaped matching recheck resolves them, and changed image bytes fail',async()=>{
 const f=fixture(),changed=plan();changed.profile.signing=true;core.updatePlan(f.root,changed,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);const policy={entry_point:'Fixture.exe',files:['Fixture.exe','Fixture/Binaries/Win64/Fixture-Shipping.exe'],expected_thumbprints:[thumb],timestamp_required:true};configureSigning(f.root,policy,approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});for(const file of policy.files)fakeSigned(path.join(f.root,copy.folder,file));
 const failed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:file=>({...signatureProof(file),status:'NotTrusted'})});assert.equal(failed.ok,false);const passed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof,recheckOf:[failed.receipt_id]});assert.equal(passed.ok,true,JSON.stringify(passed));assert.equal(core.activeFailures(f.root,load(f.root)).length,0);
 const target=path.join(f.root,copy.folder,policy.files[0]),bytes=fs.readFileSync(target);bytes[700]^=1;fs.writeFileSync(target,bytes);assert.equal(sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof}).ok,false);
});

function feedback(){return {human_attestation:true,feedback:{clarity:'SIMULATED clear',enjoyment:'SIMULATED enjoyable',completeness:'SIMULATED complete scope',blockers:'SIMULATED none',follow_up:'SIMULATED none'}};}
async function recordRequired(f,stage){
 const state=load(f.root),proof='production/runs/SIMULATED/proof.txt';put(f.root,proof,'SIMULATED actual review/log evidence');
 for(const rule of rules(stage,state.plan)){
  if(rule.kind==='automation'){const result=await run(f.root,'automation',f.config);assert.equal(result.ok,true,JSON.stringify(result));continue;}
  const kind=rule.kind,context=rule.group?{group:rule.group}:{},artifacts=[proof];let method='review',environment='planning',details={};
  if(['slice','feature','content','performance','hardware','localization','accessibility','prerequisites','install','journey','distribution','support','save','online','purchases','privacy'].includes(kind)){method='human';environment=['release-candidate','ship-ready','launch','live'].includes(stage)?'ShippingGame':'DevelopmentGame';}
  if(kind==='prototype'){method='human';environment='Editor';details={hypothesis:'SIMULATED risk',timebox:'SIMULATED two minutes',observed_result:'SIMULATED observed mechanic',decision:'SIMULATED continue'};}
  if(['slice','journey'].includes(kind))details=feedback();
  if(['performance','hardware'].includes(kind)){context.group??=state.plan.hardware[0].id;details={hardware:{...state.plan.hardware.find(profile=>profile.id===context.group),physical_pc:true},measurements:{frame_time_ms:16,memory_mb:400,loading_seconds:3}};if(kind==='hardware')environment='ActualHardware';}
  if(['feature','content'].includes(kind))details=started=>({coverage:coverageInputs(state.plan,readJson(f.root,readJson(f.root,started.observation_plan).source.path),kind).map(({id,files})=>({id,files}))});
  if(kind==='rights')details=started=>({entries:ownershipRequirements(readJson(f.root,readJson(f.root,started.observation_plan).source.path)).map(group=>({id:group.id,input_hash:group.input_hash,status:'licensed',provider:'SIMULATED provider',rights:'SIMULATED actual reviewed rights',reviewer:'SIMULATED reviewer',reviewed_at:now(),proofs:[proof]}))});
  if(kind==='input-resolution')details=started=>({source_hash:started.source_hash,toolchain_selection:'SIMULATED actual compiler/SDK and build rule review',proofs:[proof]});
  if(['prerequisites','install','distribution'].includes(kind)){
   const installation=f.installation||installedCopy(f);f.installation=installation;artifacts.push(installation.inventory);context.delivery_id=state.delivery;details={installation_inventory:installation.inventory,environment_id:installation.installation.environment_id,user_data_identity:installation.installation.user_data_identity,player_started_at:now()};
   if(kind==='prerequisites'){environment='CleanWindows';Object.assign(details,{baseline:{id:details.environment_id,os:'SIMULATED clean Windows',architecture:'x64',engine_installed:false,development_tools_installed:false,preexisting_non_os_prerequisites:[]},runtime_components:[{id:'simulated-runtime',source:'SIMULATED official runtime',version:'SIMULATED 1'}],before:[],after:[{id:'simulated-runtime',version:'SIMULATED 1',available:true}],delivery_steps:[{action:'SIMULATED actual prerequisite delivery',result:'passed'}],logs:[proof],channels:state.plan.profile.channels});}
   if(kind==='distribution'){environment='CustomerDownload';context.authorization_id=state.publication.id;Object.assign(details,{download_source:'https://example.invalid/SIMULATED-customer-download',channel_build_id:'SIMULATED channel release',download_logs:[proof]});}
  }
  if(kind==='package'){context.delivery_id=state.delivery;environment='ShippingGame';details={product_name:state.plan.project_name,runtime_audit:{unapproved_services_absent:true,credentials_absent:true,private_debug_data_absent:true},maps:state.plan.target.maps,cultures:state.plan.target.cultures,credits_locations:['SIMULATED actual credits screen'],known_issues:[],support:'SIMULATED support',rollback:'SIMULATED known-good rollback',proofs:[proof]};}
  if(['online','purchases','privacy'].includes(kind))details={system:'SIMULATED selected service',test_environment:'SIMULATED approved test environment',production_accounts_untouched:true,proofs:[proof]};
  if(kind==='save'){details={contract_hash:digest(state.plan.save_contract),synthetic_or_copied_data:true,fixtures:state.plan.save_contract.fixtures.map(fixture=>({id:fixture.id,proofs:[fixture.path]}))};artifacts.push(...state.plan.save_contract.fixtures.map(fixture=>fixture.path));}
  if(kind==='support'){details={period_start:new Date(Math.max(...Object.values(state.publication.customer_verifications).map(value=>Date.parse(value.verified_at)))).toISOString(),period_end:new Date(Date.now()-1).toISOString(),incidents:'SIMULATED observed no incidents',handover:'SIMULATED support handover',proofs:[proof]};}
  const result=observation(f,kind,rule.checks,{context,method,environment,details,artifacts});assert.equal(result.ok,true,kind+': '+JSON.stringify(core.receipt(f.root,load(f.root),result.receipt_id).report));
 }
}
test('SIMULATED idea-to-shipment lifecycle requires every actual gate then separately authorizes customer-path completion',async()=>{
 const f=fixture();enableFullInputs(f);
 for(const stage of ['concept','preproduction','prototype']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 const built=await run(f.root,'package',f.config);assert.equal(built.ok,true);core.selectCandidate(f.root,built.receipt_id);
 for(const stage of ['vertical-slice','production','alpha','beta']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 await shippingDelivery(f);await recordRequired(f,'release-candidate');core.approveGate(f.root,'release-candidate',{...approval,engineRoot:f.engine});
 await recordRequired(f,'ship-ready');core.approveGate(f.root,'ship-ready',{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'shipment-ready');assert.equal(core.gateCheck(f.root,'ship-ready',{engineRoot:f.engine}).shipment_ready,true);assert.equal(core.nextAction(f.root,{engineRoot:f.engine}).action,'handover-or-authorized-publication');assert.throws(()=>core.beginLaunch(f.root,{}),/approval/);
 core.beginLaunch(f.root,{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'launch');const originalGrant=load(f.root).publication.id,originalApproval=load(f.root).approvals['ship-ready'].id;assert.equal(core.approveGate(f.root,'ship-ready',{...approval,engineRoot:f.engine}).unchanged,true);assert.equal(load(f.root).publication.id,originalGrant);assert.equal(load(f.root).approvals['ship-ready'].id,originalApproval);assert.equal(core.validPublication(load(f.root)),true);assert.equal(core.gateCheck(f.root,'launch',{engineRoot:f.engine}).ok,false);await recordRequired(f,'launch');core.approveGate(f.root,'launch',{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'complete');assert.equal(core.nextAction(f.root).action,'wait');
 const archived=deliveryFacts(f.root,load(f.root));put(f.root,archived.artifact,'SIMULATED changed after release approval');assert.equal(core.gateCheck(f.root,'launch',{engineRoot:f.engine}).ok,false);
});
test('routine test-map changes preserve development approvals and the unchanged build without asking for product approval',async()=>{
 const f=fixture();observation(f,'vision',['player','core-loop','scope','risks']);core.approveGate(f.root,'concept',approval);const built=await run(f.root,'package',f.config);core.selectCandidate(f.root,built.receipt_id);const before=load(f.root),changed=structuredClone(before.plan);changed.tests.push({name:'Fixture.Added',covers:['complete-loop']});core.updatePlan(f.root,changed,{revision:before.revision});const after=load(f.root);assert.equal(after.approvals.concept.id,before.approvals.concept.id);assert.equal(core.currentCandidate(f.root,after).id,built.receipt_id);assert.equal(core.approvalCurrent(after,'concept'),true);
});
test('required bug checks cannot be marked resolved from an old pre-bug pass and critical bugs cannot be waived',async()=>{
 const f=fixture(),old=await run(f.root,'automation',f.config);core.setDefects(f.root,[{id:'loop-bug',severity:'critical',description:'SIMULATED exact regression',verification:{kind:'automation',checks:['Fixture.Loop']}}],load(f.root).revision);assert.throws(()=>core.resolveDefect(f.root,'loop-bug',old.receipt_id,{engineRoot:f.engine}),/fresh/);assert.throws(()=>core.acceptDefect(f.root,'loop-bug',{...approval,workaround:'SIMULATED',expires:new Date(Date.now()+86400000).toISOString()}),/cannot be accepted/);const fresh=await run(f.root,'automation',f.config);core.resolveDefect(f.root,'loop-bug',fresh.receipt_id,{engineRoot:f.engine});assert.equal(load(f.root).defects[0].status,'resolved');put(f.root,'Source/Loop.cpp','SIMULATED later changed source');assert.match(core.gateCheck(f.root,'concept',{engineRoot:f.engine}).errors.join(' '),/Defect needs/);
});
test('saved fixture changes after a test invalidate fresh coverage but preserve readable historical proof',async()=>{
 const f=fixture(),fixturePath='production/fixtures/input.json';put(f.root,fixturePath,{value:'SIMULATED initial'});const state=load(f.root),changed=structuredClone(state.plan);changed.tests[0].inputs=[fixturePath];core.updatePlan(f.root,changed,{revision:state.revision});const result=await run(f.root,'automation',f.config);assert.equal(result.ok,true);put(f.root,fixturePath,{value:'SIMULATED changed'});assert.equal(core.receipt(f.root,load(f.root),result.receipt_id).result,'passed');assert.equal(core.gateCheck(f.root,'vertical-slice',{engineRoot:f.engine}).ok,false);
});
test('prebuilt Blueprint path avoids compiler setup while native source still requires the native path',async()=>{
 const f=fixture(),config=enableFullInputs(f);config.toolchain_mode='prebuilt';config.toolchain_inputs=[];put(f.root,'production/unreal-inputs.local.json',config);put(f.engine,'Engine/Build/InstalledBuild.txt','SIMULATED installed binary engine');assert.throws(()=>captureSource(f.root,{engineRoot:f.engine}),/native source/);fs.unlinkSync(path.join(f.root,'Source/Loop.cpp'));const state=load(f.root),changed=structuredClone(state.plan);changed.profile.project_type='blueprint';changed.features[0].paths=['Content/Main.umap'];core.updatePlan(f.root,changed,{...approval,revision:state.revision});assert.equal(captureSource(f.root,{engineRoot:f.engine}).inputs_complete,true);const built=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(built.ok,true,JSON.stringify(built));const attempt=load(f.root).runs[built.run_id],command=readJson(f.root,attempt.command.path);assert.equal(command.args.includes('-build'),false);await assert.rejects(run(f.root,'compile',f.config),/prebuilt mode/);
});

test('queue completion requires its own observed checks and cannot be assigned through ordinary queue edits',()=>{
 const f=fixture(),task={id:'vision',stage:'concept',priority:1,status:'ready',owner:'SIMULATED lead',outcome:'SIMULATED player loop',dependencies:[],inputs:[],allowed_paths:['design'],verification:{kind:'vision',checks:['player']},stop_condition:'SIMULATED scope decision'};
 assert.throws(()=>core.setTasks(f.root,[{...task,status:'done'}],0),/finish-task/);
 core.setTasks(f.root,[task],0);const unrelated=observation(f,'vision',['player']);assert.throws(()=>core.finishTask(f.root,task.id,[unrelated.receipt_id]),/own matching/);
 const checked=observation(f,'vision',['player'],{context:{task_id:task.id}});core.finishTask(f.root,task.id,[checked.receipt_id]);assert.equal(load(f.root).tasks[0].status,'done');
 assert.throws(()=>core.setTasks(f.root,[task],load(f.root).revision),/completed task/);
});

test('process recovery distinguishes the actual owner from a later recycled PID without inspecting engines',()=>{
 const acquired='2026-01-01T00:00:10.000Z',record={pid:process.pid,acquired_at:acquired};
 assert.equal(ownerAlive(record,{inspect:()=>({exists:true,created_at:'2026-01-01T00:00:00.000Z'})}),true);
 assert.equal(ownerAlive(record,{inspect:()=>({exists:true,created_at:'2026-01-01T00:00:20.000Z'})}),false);
 assert.equal(ownerAlive(record,{inspect:()=>({exists:false})}),false);
 assert.throws(()=>ownerAlive(record,{inspect:()=>({exists:true,created_at:'unknown'})}),/Cannot verify/);
 assert.throws(()=>ownerAlive({...record,acquired_at:'broken'},{inspect:()=>({exists:true,created_at:acquired})}),/damaged acquisition/);
 assert.equal(ownerAlive({pid:0}),false);
 if(process.platform==='win32')assert.equal(ownerAlive({pid:process.pid,acquired_at:now()}),true);
});

test('built-in Windows signature inspection reports an unsigned fixture honestly without signing it',{skip:process.platform!=='win32'},()=>{
 const f=fixture(),file=put(f.container,'unsigned.exe','SIMULATED unsigned fixture');
 const checked=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(template,'tools/unreal/verify-signature.ps1'),'-Path',file],{encoding:'utf8',timeout:30000});assert.ifError(checked.error);assert.equal(checked.status,0,checked.stdout+checked.stderr);const proof=JSON.parse(checked.stdout);assert.notEqual(proof.status,'Valid');assert.equal(proof.file_sha256,fileHash(file));assert.equal(proof.timestamped,false);
});

test('actual staged Windows wrapper and renamed Blueprint runtime resolve to the playable root',async()=>{
 const f=fixture();put(f.root,'control.json',{wrapper:true,renameRuntime:true});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(built.ok,true,JSON.stringify(built));core.selectCandidate(f.root,built.receipt_id);
 const candidate=core.currentCandidate(f.root,load(f.root),{shipping:true}),inventory=readJson(f.root,candidate.report.details.inventory);assert.ok(inventory.folder.endsWith('/Windows'));assert.ok(inventory.files.some(file=>file.path.endsWith('/RenamedRuntime.exe')));
 const delivery=createDelivery(f.root,{engineRoot:f.engine,format:'directory'});selectDelivery(f.root,delivery.delivery_id);assert.equal(deliveryFacts(f.root,load(f.root)).files.some(file=>file.path==='Fixture.exe'),true);
});

test('standalone built-in PowerShell collector matches delivery bytes without Node or Unreal on the clean environment',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});const installed=installedCopy(f),state=load(f.root),manifest=deliveryFacts(f.root,state),manifestFile=put(f.container,'manifest.json',manifest),output=path.join(f.container,'clean-inspection.json');
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(template,'tools/unreal/player-inventory.ps1'),'-Manifest',manifestFile,'-Artifact',path.join(f.root,manifest.artifact??manifest.directory),'-Install',installed.folder,'-Source',path.join(f.root,manifest.source_folder),'-EntryPoint','Fixture.exe','-EnvironmentId','SIMULATED-clean-windows','-UserData','SIMULATED isolated copied user data','-Out',output];
 const invoked=spawnSync(process.platform==='win32'?'powershell.exe':'pwsh',args,{encoding:'utf8',timeout:30000});assert.ifError(invoked.error);assert.equal(invoked.status,0,invoked.stdout+invoked.stderr);const report=JSON.parse(fs.readFileSync(output,'utf8'));assert.equal(validateInstallation(f.root,state,report),true);const retained=fileHash(output);
 const again=spawnSync(process.platform==='win32'?'powershell.exe':'pwsh',args,{encoding:'utf8',timeout:30000});assert.notEqual(again.status,0);assert.equal(fileHash(output),retained);
});

test('major defect acceptance expires and cannot follow a different candidate or waive a mandatory failed check',async()=>{
 const f=fixture(),built=await run(f.root,'package',f.config);core.selectCandidate(f.root,built.receipt_id);core.setDefects(f.root,[{id:'known-bug',severity:'major',description:'SIMULATED exact issue',verification:{kind:'vision',checks:['risks']}}],load(f.root).revision);
 assert.throws(()=>core.acceptDefect(f.root,'known-bug',{...approval,workaround:'SIMULATED workaround',expires:'2020-01-01T00:00:00.000Z'}),/future/);
 core.acceptDefect(f.root,'known-bug',{...approval,workaround:'SIMULATED workaround',expires:new Date(Date.now()+86400000).toISOString()});assert.doesNotMatch(core.gateCheck(f.root,'concept',{engineRoot:f.engine}).errors.join(' '),/Unresolved major/);
 observation(f,'vision',['risks'],{result:'failed'});assert.match(core.gateCheck(f.root,'concept',{engineRoot:f.engine}).errors.join(' '),/Unresolved failed/);
 const next=await run(f.root,'package',f.config);core.selectCandidate(f.root,next.receipt_id);assert.match(core.gateCheck(f.root,'concept',{engineRoot:f.engine}).errors.join(' '),/Unresolved major/);
});

test('SIMULATED selected saves services purchases privacy and multiple channels require real-shaped checks through live completion',async()=>{
 const f=fixture(),changed=plan();Object.assign(changed.profile,{saves:true,online:true,purchases:true,telemetry:true,live_service:true,channels:['direct','steam']});
 assert.throws(()=>core.updatePlan(f.root,changed,{...approval,revision:0}),/save-contract/);
 const fixturePath='production/fixtures/SIMULATED-save.json';put(f.root,fixturePath,{schema:1,progress:'SIMULATED copied fixture'});
 changed.save_contract={version:1,supported_versions:[1],backup_policy:'SIMULATED backup',migration_policy:'SIMULATED migration',recovery_policy:'SIMULATED recovery',rollback_policy:'SIMULATED rollback',fixtures:[{id:'initial-save',path:fixturePath}]};core.updatePlan(f.root,changed,{...approval,revision:0});enableFullInputs(f);
 for(const stage of ['concept','preproduction','prototype']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 const built=await run(f.root,'package',f.config);core.selectCandidate(f.root,built.receipt_id);
 for(const stage of ['vertical-slice','production','alpha','beta']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 await shippingDelivery(f,{format:'directory'});for(const stage of ['release-candidate','ship-ready']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 core.beginLaunch(f.root,{...approval,engineRoot:f.engine});assert.match(core.gateCheck(f.root,'launch',{engineRoot:f.engine}).errors.join(' '),/distribution \/ steam/);await recordRequired(f,'launch');core.approveGate(f.root,'launch',{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'live');assert.equal(Object.keys(load(f.root).publication.customer_verifications).length,2);
 assert.equal(core.gateCheck(f.root,'live',{engineRoot:f.engine}).ok,false);await recordRequired(f,'live');core.approveGate(f.root,'live',{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'complete');assert.equal(core.nextAction(f.root).action,'wait');
 put(f.root,fixturePath,{schema:1,progress:'SIMULATED later fixture changed'});assert.equal(core.gateCheck(f.root,'live',{engineRoot:f.engine}).ok,false);
});
