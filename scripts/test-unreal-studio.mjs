// SIMULATED engine tools/projects only. Never discovers a real engine or game.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as core from '../assets/unreal-project-template/tools/unreal/studio-core.mjs';
import {load,history,statePath,readJson,now,digest,transaction,recoverState,claim,release,freshJson,artifact,commit,withWrite} from '../assets/unreal-project-template/tools/unreal/records.mjs';
import {automationResults,targetResults} from '../assets/unreal-project-template/tools/unreal/engine-results.mjs';
import {run,abandonRun} from '../assets/unreal-project-template/tools/unreal/run.mjs';
import {main} from '../assets/unreal-project-template/tools/unreal/studio.mjs';
import {captureSource,compareSource} from '../assets/unreal-project-template/tools/unreal/project-facts.mjs';
import {createDelivery,selectDelivery,deliveryFacts,inspectInstallation,validateInstallation} from '../assets/unreal-project-template/tools/unreal/delivery.mjs';
import {configureSigning,prepareSignedCopy,sealSignedCopy} from '../assets/unreal-project-template/tools/unreal/signing.mjs';
import {fileHash} from '../assets/unreal-project-template/tools/unreal/project-facts.mjs';
import {ownershipRequirements,coverageInputs} from '../assets/unreal-project-template/tools/unreal/release-checks.mjs';
import {rules,minimumAffected,windowsOS,planHash,scopeHash} from '../assets/unreal-project-template/tools/unreal/contract.mjs';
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
const image=label=>{const b=Buffer.alloc(1024);b.write('MZ');b.writeUInt32LE(128,60);b.write('PE\0\0',128);b.writeUInt16LE(0x8664,132);b.writeUInt16LE(1,134);b.writeUInt16LE(240,148);b.writeUInt16LE(2,150);b.writeUInt16LE(0x20b,152);b.writeUInt32LE(16,260);b.writeUInt32LE(512,408);b.writeUInt32LE(512,412);b.write('SIMULATED '+label,512);return b;};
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
 if(packaged&&control.generatedCookOrder)for(const name of ['EditorOpenOrder','CookerOpenOrder'])put(path.join(root,'Build/Windows/FileOpenOrder/'+name+'.log'),'SIMULATED generated '+name+' '+Date.now());
 const binary=path.join(root,'Binaries/Win64/'+name+'-'+configuration+'.exe');put(binary,image(name+' '+configuration));
 put(path.join(root,'Binaries/Win64/'+name+'-'+configuration+'.target'),{TargetName:name,Platform:'Win64',Configuration:control.wrongConfiguration?'Development':configuration,TargetType:type,Version:{MajorVersion:5,MinorVersion:control.wrongEngine?7:8,PatchVersion:0},BuildPlugins:['EnginePlugin'],PluginNameToEnabledState:{EnginePlugin:true,InactivePlugin:false},BuildProducts:[{Path:binary,Type:'Executable'}]});
 const archive=get('-archivedirectory');if(archive){const player=control.wrapper?path.join(archive,'Windows'):archive;put(path.join(player,'Fixture.exe'),image('bootstrap'));put(path.join(player,'Fixture/Binaries/Win64/'+(control.renameRuntime?'RenamedRuntime.exe':path.basename(binary))),control.wrongPayload?'MZ WRONG':fs.readFileSync(binary));put(path.join(player,'Fixture/Content/Paks/Fixture.pak'),'SIMULATED cooked payload');}
}
const staged=get('-archivedirectory');if(staged&&control.privatePayload)put(path.join(staged,control.privatePayload),'SIMULATED private studio information');
if(staged&&control.packageExtras){if(!args.includes('-nodebuginfo'))put(path.join(staged,'Fixture/Binaries/Win64/Fixture.pdb'),'SIMULATED private debug symbols');if(args.includes('-prereqs'))put(path.join(staged,'Engine/Extras/Redist/SIMULATED-prerequisite.txt'),'SIMULATED prerequisite marker; not an installer');}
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

test('review Z01 Automation names reject command separators before records or managed launch',async()=>{
 const f=fixture();observation(f,'vision',['player','core-loop','scope','risks']);core.approveGate(f.root,'concept',approval);const before=load(f.root),events=history(f.root),stateBytes=fs.readFileSync(path.join(f.root,statePath));
 for(const name of ['Fixture.Loop,Quit','Fixture.Loop;Quit','Fixture.Loop+Other','Fixture."Loop','Fixture.\rQuit','Fixture.\nQuit']){
  const draft=fixture({initialize:false}),p=plan();p.tests[0].name=name;assert.throws(()=>core.initialize(draft.root,p),/Automation names/);assert.equal(fs.existsSync(path.join(draft.root,statePath)),false);assert.equal(fs.existsSync(path.join(draft.root,'production/unreal/history')),false);
  const changed=structuredClone(before.plan);changed.tests[0].name=name;assert.throws(()=>core.updatePlan(f.root,changed,{revision:before.revision}),/Automation names/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);assert.deepEqual(fs.readFileSync(path.join(f.root,statePath)),stateBytes);
 }
 for(const name of ['Fixture.Named Case','Fixture.Parameter(\u53c2\u6570)','Fixture.Case_01']){const p=structuredClone(before.plan);p.tests[0].name=name;assert.doesNotThrow(()=>core.updatePlan(f.root,p,{revision:load(f.root).revision}));assert.equal(load(f.root).approvals.concept.id,before.approvals.concept.id);}
 transaction(f.root,'SIMULATED-intact-earlier-comma-plan',{},state=>{state.plan.tests[0].name='Fixture.Loop,Quit';state.plan_hash=planHash(state.plan);state.scope_hash=scopeHash(state.plan);});const legacy=load(f.root),legacyEvents=history(f.root),legacyBytes=fs.readFileSync(path.join(f.root,statePath));
 const stub=path.join(f.container,'engine-stub.mjs'),source=fs.readFileSync(stub,'utf8');assert.ok(source.includes("console.log('SIMULATED engine stdout');"));fs.writeFileSync(stub,source.replace("console.log('SIMULATED engine stdout');","put(path.join(root,'SIMULATED-argv.json'),args);console.log('SIMULATED engine stdout');"));
 assert.throws(()=>core.checkedState(f.root),/Automation names/);assert.equal(core.nextAction(f.root).action,'repair-plan');await assert.rejects(()=>run(f.root,'automation',f.config),/Automation names/);assert.equal(fs.existsSync(path.join(f.root,'SIMULATED-argv.json')),false);assert.deepEqual(fs.readFileSync(path.join(f.root,statePath)),legacyBytes);assert.deepEqual(history(f.root),legacyEvents);
 const repaired=structuredClone(legacy.plan);repaired.tests=structuredClone(before.plan.tests);assert.equal(core.updatePlan(f.root,repaired,{revision:legacy.revision}).ok,true);assert.equal(core.status(f.root).ok,true);assert.equal(load(f.root).approvals.concept.id,before.approvals.concept.id);assert.deepEqual(history(f.root).slice(0,legacyEvents.length).map(({state,...event})=>event),legacyEvents.map(({state,...event})=>event));
 const good=await run(f.root,'automation',f.config);assert.equal(good.ok,true);assert.equal(readJson(f.root,'SIMULATED-argv.json').find(value=>value.startsWith('-ExecCmds=')),'-ExecCmds=Automation RunTest Fixture.Loop;Quit');
});

test('review AA01 caught prelaunch log failures close handles and retain failed attempts for ordinary retries',async()=>{
 for(const logName of ['stdout.log','stderr.log']){
  const f=fixture(),stub=path.join(f.container,'engine-stub.mjs'),source=fs.readFileSync(stub,'utf8');assert.ok(source.includes("console.log('SIMULATED engine stdout');"));fs.writeFileSync(stub,source.replace("console.log('SIMULATED engine stdout');","put(path.join(root,'SIMULATED-argv.json'),args);console.log('SIMULATED engine stdout');"));
  const open=fs.openSync,close=fs.closeSync,live=new Set();let injected=false,opened=0,failed;
  try{
   fs.openSync=function(file,...args){if(!injected&&args[0]==='wx'&&path.basename(String(file))===logName){injected=true;const error=Error('SIMULATED '+logName+' creation denied');error.code='EACCES';throw error;}const fd=open.call(this,file,...args);if(args[0]==='wx'&&['stdout.log','stderr.log'].includes(path.basename(String(file)))){live.add(fd);opened++;}return fd;};
   fs.closeSync=function(fd){const result=close.call(this,fd);live.delete(fd);return result;};failed=await run(f.root,'automation',f.config,{signal:new AbortController().signal});assert.equal(live.size,0,'Every opened log handle must close after '+logName+' creation failure');
  }finally{fs.openSync=open;fs.closeSync=close;for(const fd of live)close(fd);}
  assert.equal(injected,true);assert.equal(opened,logName==='stdout.log'?0:1);assert.equal(failed.ok,false);assert.ok(failed.receipt_id);assert.equal(fs.existsSync(path.join(f.root,'SIMULATED-argv.json')),false);const after=load(f.root),attempt=after.runs[failed.run_id],receipt=core.receipt(f.root,after,failed.receipt_id),receiptPath=path.join(f.root,after.receipts[failed.receipt_id].path),receiptBytes=fs.readFileSync(receiptPath);
  assert.equal(attempt.status,'completed');assert.equal(attempt.pid,null);assert.equal(attempt.needs_recheck,undefined);assert.equal(receipt.result,'failed');assert.match(receipt.report.process.error,new RegExp('SIMULATED '+logName));assert.equal(receipt.report.process.exit_code,null);assert.ok(receipt.report.checks.some(check=>check.id==='run-completion'&&check.result==='failed'));assert.ok(receipt.artifacts.some(item=>item.path));assert.equal(fs.existsSync(path.join(f.root,'production/unreal/editor.lock')),false);assert.equal(core.gateCheck(f.root,'concept').ok,false);
  const good=await run(f.root,'automation',f.config,{supersedes:[failed.receipt_id]});assert.equal(good.ok,true);const final=load(f.root);assert.equal(final.runs[failed.run_id].status,'completed');assert.equal(final.runs[good.run_id].status,'completed');assert.ok(core.receipt(f.root,final,good.receipt_id).supersedes.includes(failed.receipt_id));assert.deepEqual(fs.readFileSync(receiptPath),receiptBytes);assert.ok(fs.existsSync(path.join(f.root,'SIMULATED-argv.json')));assert.equal(fs.existsSync(path.join(f.root,'production/unreal/editor.lock')),false);
 }
});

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
test('an unbacked complete label requires revalidation and never reports shipment ready',()=>{
 const f=fixture();transaction(f.root,'SIMULATED terminal setup',{},state=>{state.stage='complete';});assert.equal(core.nextAction(f.root).action,'revalidate-earlier-gate');const result=core.gateCheck(f.root,'ship-ready',{engineRoot:f.engine});assert.equal(result.ok,false);assert.equal(result.shipment_ready,false);assert.match(result.errors.join(' '),/input resolution|finish line/);assert.throws(()=>core.beginLaunch(f.root,approval),/shipment-ready/);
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
test('real-cook regression retains rewritten order logs as managed artifacts and still rejects authored source drift',async()=>{
 const f=fixture();put(f.root,'control.json',{generatedCookOrder:true});
 const first=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(first.ok,true,JSON.stringify(first));
 const second=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(second.ok,true,JSON.stringify(second));
 const receipt=core.receipt(f.root,load(f.root),second.receipt_id);
 for(const name of ['EditorOpenOrder','CookerOpenOrder']){
  const retained=receipt.retained_artifacts.find(item=>item.original_path.endsWith('/cook-order/'+name+'.log'));assert.ok(retained);
  assert.equal(fs.readFileSync(path.join(f.root,retained.path),'utf8'),fs.readFileSync(path.join(f.root,'Build/Windows/FileOpenOrder/'+name+'.log'),'utf8'));
 }
 put(f.root,'control.json',{generatedCookOrder:true,drift:true});const drift=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(drift.ok,false);assert.equal(drift.source_stable,false);
});
test('real-package regression strips Shipping debug data and explicitly stages selected prerequisites',async()=>{
 const f=fixture();put(f.root,'control.json',{packageExtras:true});const config=readJson(f.root,f.config);config.stage_prerequisites=true;put(f.root,f.config,config);
 const shipping=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(shipping.ok,true,JSON.stringify(shipping));const state=load(f.root),proof=core.receipt(f.root,state,shipping.receipt_id),command=readJson(f.root,state.runs[shipping.run_id].command.path),inventory=readJson(f.root,proof.report.details.inventory);
 assert.ok(command.args.includes('-nodebuginfo'));assert.ok(command.args.includes('-prereqs'));assert.equal(inventory.files.some(file=>file.path.endsWith('.pdb')),false);assert.ok(inventory.files.some(file=>file.path.endsWith('SIMULATED-prerequisite.txt')));
 config.stage_prerequisites=false;put(f.root,f.config,config);const development=await run(f.root,'package',f.config);assert.equal(development.ok,true);const later=load(f.root),devCommand=readJson(f.root,later.runs[development.run_id].command.path),devProof=core.receipt(f.root,later,development.receipt_id),devInventory=readJson(f.root,devProof.report.details.inventory);assert.equal(devCommand.args.includes('-nodebuginfo'),false);assert.equal(devCommand.args.includes('-prereqs'),false);assert.ok(devInventory.files.some(file=>file.path.endsWith('.pdb')));
});
test('prerequisite staging rejects mistyped policy before a managed attempt or lease is created',async()=>{
 const f=fixture(),config=readJson(f.root,f.config),before=load(f.root).revision;config.stage_prerequisites='true';put(f.root,f.config,config);await assert.rejects(run(f.root,'package',f.config,{configuration:'Shipping'}),/must be a boolean/);assert.equal(load(f.root).revision,before);assert.equal(fs.existsSync(path.join(f.root,'production/unreal/editor.lock')),false);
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

test('full-input runs use the snapshotted physical launcher and allow an equivalent config file',async()=>{
 const f=fixture(),alternateConfig='production/alternate-tools.json';enableFullInputs(f);
 const config=readJson(f.root,f.config),original=config.tools.package.prefix[0];
 const alternate=put(f.container,'alternate-launcher.mjs',fs.readFileSync(original));
 config.tools.package.prefix=[alternate];put(f.root,alternateConfig,config);
 const before=load(f.root);
 await assert.rejects(run(f.root,'package',alternateConfig,{configuration:'Shipping'}),/tool must match.*full-input snapshot/);
 fs.appendFileSync(alternate,'\n// SIMULATED different launcher');
 await assert.rejects(run(f.root,'package',alternateConfig,{configuration:'Shipping'}),/tool must match.*full-input snapshot/);
 assert.deepEqual(load(f.root),before);
 config.tools.package.prefix=[original];put(f.root,alternateConfig,config);
 const result=await run(f.root,'package',alternateConfig,{configuration:'Shipping'});
 assert.equal(result.ok,true,JSON.stringify(result));
 core.selectCandidate(f.root,result.receipt_id);
 assert.equal(core.currentCandidate(f.root,load(f.root),{shipping:true}).id,result.receipt_id);
});

async function shippingDelivery(f,{format='zip'}={}){
 const built=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(built.ok,true,JSON.stringify(built));core.selectCandidate(f.root,built.receipt_id);const delivered=createDelivery(f.root,{engineRoot:f.engine,format});selectDelivery(f.root,delivered.delivery_id);return delivered;
}
function installedCopy(f){
 const state=load(f.root),manifest=deliveryFacts(f.root,state),destination=path.join(f.container,'Installed-'+Math.random());fs.cpSync(path.join(f.root,manifest.source_folder),destination,{recursive:true});
 const inspected=inspectInstallation(f.root,{install:destination,entryPoint:'Fixture.exe',environmentId:'SIMULATED-clean-windows',userData:'SIMULATED isolated copied user data'});return {...inspected,folder:destination};
}
test('installation reports use recorded hashes when remote paths collide with development paths',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});
 const installed=installedCopy(f),state=load(f.root),manifest=deliveryFacts(f.root,state);
 const unrelated=path.dirname(put(f.container,'UnrelatedDevFolder/other.txt','SIMULATED unrelated local bytes'));
 const remoteHost='a'.repeat(64),remote={...installed.installation,host_id:remoteHost,physical_root:unrelated,requested_install_root:unrelated};
 assert.notEqual(installed.installation.host_id,remoteHost);
 assert.equal(validateInstallation(f.root,state,remote,manifest),true);
 assert.throws(()=>validateInstallation(f.root,state,{...remote,host_id:installed.installation.host_id},manifest),/payload differs/);
 assert.throws(()=>validateInstallation(f.root,state,{...remote,artifact_physical_root:unrelated},manifest),/overlaps its delivery directory/);
 assert.throws(()=>validateInstallation(f.root,state,{...remote,candidate_physical_root:unrelated},manifest),/overlaps its source/);
 const reusedPath={...remote,physical_root:manifest.candidate_physical_root,requested_install_root:manifest.candidate_physical_root,candidate_physical_root:installed.installation.physical_root};
 assert.equal(validateInstallation(f.root,state,reusedPath,manifest),true);
 assert.throws(()=>validateInstallation(f.root,state,{...reusedPath,host_id:manifest.host_id},manifest),/overlaps the captured/);
});

test('ZIP delivery verifies expanded bytes and independent installation while preserving the original',async()=>{
 const f=fixture();await shippingDelivery(f);const installed=installedCopy(f),state=load(f.root);assert.equal(validateInstallation(f.root,state,installed.installation),true);
 const manifest=deliveryFacts(f.root,state);assert.throws(()=>inspectInstallation(f.root,{install:path.join(f.root,manifest.source_folder),entryPoint:'Fixture.exe',environmentId:'SIMULATED',userData:'SIMULATED'}),/physically separate|overlaps the captured/);
 const original=fileHash(path.join(f.root,manifest.artifact));put(f.root,manifest.artifact,Buffer.from('SIMULATED corrupted archive'));assert.throws(()=>deliveryFacts(f.root,state),/archive bytes changed/);assert.notEqual(fileHash(path.join(f.root,manifest.artifact)),original);
});
test('review F02 Unreal collectors and consumers reject hardlinked payloads on Windows',{skip:process.platform!=='win32'},async()=>{
 const f=fixture(),delivered=await shippingDelivery(f,{format:'directory'}),manifest=deliveryFacts(f.root,load(f.root)),installed=installedCopy(f),peer=path.join(f.container,'SIMULATED-peer.exe');fs.copyFileSync(path.join(installed.folder,'Fixture.exe'),peer);
 const collector=fileURLToPath(new URL('../assets/unreal-project-template/tools/unreal/player-inventory.mjs',import.meta.url)),native=fileURLToPath(new URL('../assets/unreal-project-template/tools/unreal/player-inventory.ps1',import.meta.url));let serial=0;
 const collect=(runtime,expected)=>{
  const output=path.join(f.container,'SIMULATED-inventory-'+(++serial)+'.json'),values=[path.join(f.root,delivered.manifest),path.join(f.root,manifest.directory),installed.folder,path.join(f.root,manifest.source_folder),'Fixture.exe','SIMULATED-clean-windows','SIMULATED copied data',output];
  const args=runtime==='node'?[collector,...['manifest','artifact','install','source','entry-point','environment-id','user-data','out'].flatMap((name,index)=>['--'+name,values[index]])]:['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',native,...['Manifest','Artifact','Install','Source','EntryPoint','EnvironmentId','UserData','Out'].flatMap((name,index)=>['-'+name,values[index]])];
  const result=spawnSync(runtime==='node'?process.execPath:runtime,args,{encoding:'utf8',windowsHide:true});assert.equal(result.status===0,expected,result.stdout+result.stderr);assert.equal(fs.existsSync(output),expected);if(!expected)assert.match(result.stdout+result.stderr,/hardlinks/);
 };
 const runtimes=['node','pwsh','powershell.exe'];for(const runtime of runtimes)collect(runtime,true);
 for(const destination of [path.join(installed.folder,'Fixture.exe'),path.join(f.root,manifest.directory,'Fixture.exe'),path.join(f.root,manifest.source_folder,'Fixture.exe')]){
  fs.unlinkSync(destination);fs.linkSync(peer,destination);
  try{
   for(const runtime of runtimes)collect(runtime,false);
   assert.throws(()=>inspectInstallation(f.root,{install:installed.folder,entryPoint:'Fixture.exe',environmentId:'SIMULATED',userData:'SIMULATED'}),/hardlinks/);
   assert.throws(()=>validateInstallation(f.root,load(f.root),installed.installation),/hardlinks/);
  }finally{fs.unlinkSync(destination);fs.copyFileSync(peer,destination);}
  assert.equal(validateInstallation(f.root,load(f.root),installed.installation),true);
 }
 for(const runtime of runtimes)collect(runtime,true);
});

test('review P01 portable Unicode manifests and reports roundtrip across supported Windows collectors',{skip:process.platform!=='win32'},async()=>{
 const f=fixture(),name='Data/\u5730\u56fe.txt';put(f.root,'control.json',{privatePayload:name});
 const delivered=await shippingDelivery(f,{format:'directory'}),manifest=deliveryFacts(f.root,load(f.root)),original=fs.readFileSync(path.join(f.root,delivered.manifest));
 const install=path.join(f.container,'SIMULATED-\u5b89\u88c5');fs.cpSync(path.join(f.root,manifest.source_folder),install,{recursive:true});
 const portableManifest=path.join(f.container,'SIMULATED-\u4ea4\u4ed8.json'),collector=path.join(template,'tools/unreal/player-inventory.mjs'),native=path.join(template,'tools/unreal/player-inventory.ps1');
 const environment='SIMULATED-\u73af\u5883',userData='SIMULATED-\u5b58\u6863';let serial=0;
 const collect=(runtime,expected)=>{
  const output=path.join(f.container,'SIMULATED-\u62a5\u544a-'+(++serial)+'.json'),values=[portableManifest,path.join(f.root,manifest.directory),install,path.join(f.root,manifest.source_folder),'Fixture.exe',environment,userData,output];
  const args=runtime==='node'?[collector,...['manifest','artifact','install','source','entry-point','environment-id','user-data','out'].flatMap((key,index)=>['--'+key,values[index]])]:['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',native,...['Manifest','Artifact','Install','Source','EntryPoint','EnvironmentId','UserData','Out'].flatMap((key,index)=>['-'+key,values[index]])];
  const result=spawnSync(runtime==='node'?process.execPath:runtime,args,{encoding:'utf8',windowsHide:true,timeout:30000});assert.ifError(result.error);assert.equal(result.status===0,expected,result.stdout+result.stderr);assert.equal(fs.existsSync(output),expected);
  if(expected){const report=JSON.parse(fs.readFileSync(output,'utf8'));assert.ok(report.files.some(file=>file.path===name));assert.equal(report.environment_id,environment);assert.equal(report.user_data_identity,userData);assert.equal(fs.realpathSync.native(report.physical_root),fs.realpathSync.native(install));assert.equal(validateInstallation(f.root,load(f.root),report),true);}
 };
 const runtimes=['node','pwsh','powershell.exe'];
 for(const bom of [false,true]){fs.writeFileSync(portableManifest,bom?Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),original]):original);for(const runtime of runtimes)collect(runtime,true);}
 const file=path.join(install,name),bytes=fs.readFileSync(file);fs.appendFileSync(file,'SIMULATED changed payload');for(const runtime of runtimes)collect(runtime,false);
 fs.writeFileSync(file,bytes);for(const runtime of runtimes)collect(runtime,true);assert.deepEqual(fs.readFileSync(path.join(f.root,delivered.manifest)),original);
});

test('review O01 Unreal rejects Windows name aliases in managed packages and all collectors',{skip:process.platform!=='win32'},async()=>{
 for(const name of ['Data/Foo.txt.','Data/Foo.txt ','Data./Foo.txt','Data /Foo.txt','NUL.txt','COM\u00b9.log']){
  const f=fixture();put(f.root,'control.json',{privatePayload:name});const result=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(result.ok,false,name);
  assert.match(JSON.stringify(core.receipt(f.root,load(f.root),result.receipt_id).report),/Windows payload name/);assert.equal(core.activeFailures(f.root,load(f.root)).length,1);
 }
 const f=fixture();put(f.root,'control.json',{privatePayload:'.well-known/valid file.txt'});const delivered=await shippingDelivery(f,{format:'directory'}),manifest=deliveryFacts(f.root,load(f.root)),installed=installedCopy(f);
 const collector=path.join(template,'tools/unreal/player-inventory.mjs'),native=path.join(template,'tools/unreal/player-inventory.ps1');let serial=0;
 const collect=(runtime,expected)=>{
  const output=path.join(f.container,'SIMULATED-O01-inventory-'+(++serial)+'.json'),values=[path.join(f.root,delivered.manifest),path.join(f.root,manifest.directory),installed.folder,path.join(f.root,manifest.source_folder),'Fixture.exe','SIMULATED clean Windows','SIMULATED copied user data',output];
  const args=runtime==='node'?[collector,...['manifest','artifact','install','source','entry-point','environment-id','user-data','out'].flatMap((name,index)=>['--'+name,values[index]])]:['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',native,...['Manifest','Artifact','Install','Source','EntryPoint','EnvironmentId','UserData','Out'].flatMap((name,index)=>['-'+name,values[index]])];
  const result=spawnSync(runtime==='node'?process.execPath:runtime,args,{encoding:'utf8',windowsHide:true,timeout:30000});assert.ifError(result.error);assert.equal(result.status===0,expected,result.stdout+result.stderr);assert.equal(fs.existsSync(output),expected);if(!expected)assert.match(result.stdout+result.stderr,/Windows payload name/);
 };
 const runtimes=['node','pwsh','powershell.exe'];for(const runtime of runtimes)collect(runtime,true);
 for(const name of ['SIMULATED-empty.','SIMULATED-empty ']){
  const folder=path.join(installed.folder,name);fs.mkdirSync(path.toNamespacedPath(folder));
  for(const runtime of runtimes)collect(runtime,false);
  assert.throws(()=>inspectInstallation(f.root,{install:installed.folder,entryPoint:'Fixture.exe',environmentId:'SIMULATED',userData:'SIMULATED'}),/Windows payload name/);
  assert.throws(()=>validateInstallation(f.root,load(f.root),installed.installation),/Windows payload name/);fs.rmdirSync(path.toNamespacedPath(folder));
 }
 for(const runtime of runtimes)collect(runtime,true);
 const bad=path.join(f.root,manifest.source_folder,'SIMULATED-late ');fs.mkdirSync(path.toNamespacedPath(bad));assert.throws(()=>createDelivery(f.root,{engineRoot:f.engine,format:'directory'}),/Windows payload name/);
});

test('review F01 Unreal delivery rejects file-directory ZIP conflicts in either order',async()=>{
 const f=fixture();await shippingDelivery(f);const initial=deliveryFacts(f.root,load(f.root)),helper=fileURLToPath(new URL('./fixtures/make-layout-zip.ps1',import.meta.url));let serial=0;
 for(const mode of ['file-directory','file-descendant','directory-data','trailing-dot','trailing-space','reserved-name','invalid-name','superscript-device','overlong-name','empty-directory'])for(const first of [false,true]){
  const id='simulated-layout-'+(++serial),relative='Builds/'+id+'.zip',output=path.join(f.root,relative);
  const generated=spawnSync('pwsh',['-NoProfile','-File',helper,'-ProjectPath',f.root,'-Archive',path.join(f.root,initial.artifact),'-Output',output,'-EntryPoint','Fixture.exe','-Mode',mode,...(first?['-DirectoryFirst']:[]),...(mode==='empty-directory'?['-ExtractTo',output+'.extracted']:[])],{encoding:'utf8',windowsHide:true});assert.equal(generated.status,0,generated.stderr);
  if(mode==='empty-directory')assert.equal(fileHash(path.join(output+'.extracted','Fixture.exe')),initial.files.find(file=>file.path==='Fixture.exe').sha256);
  const manifest={...initial,id,artifact:relative,artifact_sha256:fileHash(output)},record='production/runs/'+id+'/delivery.json';freshJson(f.root,record,manifest);
  transaction(f.root,'SIMULATED-admit-layout-fixture',{},state=>{state.deliveries[id]=artifact(f.root,record);});
  const before=fs.readFileSync(path.join(f.root,statePath),'utf8');
  if(mode==='empty-directory'){assert.equal(selectDelivery(f.root,id).ok,true);assert.equal(deliveryFacts(f.root,load(f.root)).id,id);}
  else{assert.throws(()=>selectDelivery(f.root,id),/duplicate ZIP|hierarchy|file data|trailing-dot|Windows ZIP path/);assert.equal(fs.readFileSync(path.join(f.root,statePath),'utf8'),before);}
 }
});

test('directory delivery validates actual contents and refuses nested outputs before touching the candidate',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});assert.equal(validateInstallation(f.root,load(f.root),installedCopy(f).installation),true);
 const candidate=core.currentCandidate(f.root,load(f.root)),raw=readJson(f.root,candidate.report.details.inventory);assert.throws(()=>createDelivery(f.root,{engineRoot:f.engine,out:raw.folder+'/Forbidden'}),/outside the candidate/);assert.equal(fs.existsSync(path.join(f.root,raw.folder+'/Forbidden')),false);
});
test('installation ancestor aliases cannot make the candidate count as a separate copy',async()=>{
 const f=fixture();await shippingDelivery(f);const manifest=deliveryFacts(f.root,load(f.root)),alias=path.join(f.container,'Alias');fs.symlinkSync(path.join(f.root,manifest.source_folder),alias,process.platform==='win32'?'junction':'dir');try{assert.throws(()=>inspectInstallation(f.root,{install:alias,entryPoint:'Fixture.exe',environmentId:'SIMULATED',userData:'SIMULATED'}),/physically separate|overlaps the captured|Linked/);}finally{fs.unlinkSync(alias);}
});
function fakeSigned(file){const bytes=fs.readFileSync(file),security=152+112+32,certificate=Buffer.alloc(16);certificate.writeUInt32LE(16,0);certificate.writeUInt16LE(0x200,4);certificate.writeUInt16LE(2,6);certificate.write('SIMULATE',8);bytes.writeUInt32LE(bytes.length,security);bytes.writeUInt32LE(16,security+4);fs.writeFileSync(file,Buffer.concat([bytes,certificate]));}
const thumb='a'.repeat(40);
const signatureProof=file=>({schema_version:1,type:'windows-authenticode',path:file,file_sha256:fileHash(file),checked_at:now(),tool:'Get-AuthenticodeSignature',status:'Valid',signature_type:'Authenticode',signer_thumbprint:thumb,timestamped:true});
test('optional signing preserves root and nested executables, seals a derivative and renews final approvals',async()=>{
 const f=fixture(),changed=plan();changed.profile.signing=true;core.updatePlan(f.root,changed,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);
 const policy={entry_point:'Fixture.exe',files:['Fixture.exe','Fixture/Binaries/Win64/Fixture-Shipping.exe'],expected_thumbprints:[thumb],timestamp_required:true};assert.throws(()=>configureSigning(f.root,policy,{}),/approval/);configureSigning(f.root,policy,approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});
 const parent=core.currentCandidate(f.root,load(f.root)),source=readJson(f.root,parent.report.details.inventory),before=source.files.map(file=>[file.path,fileHash(path.join(f.root,file.path))]);for(const file of policy.files)fakeSigned(path.join(f.root,copy.folder,file));
 const sealed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof});assert.equal(sealed.ok,true,JSON.stringify(sealed));core.selectCandidate(f.root,sealed.receipt_id);assert.equal(core.currentCandidate(f.root,load(f.root),{shipping:true}).producer,'signed-copy');for(const [file,hash]of before)assert.equal(fileHash(path.join(f.root,file)),hash);
 const parents=Object.values(load(f.root).runs).filter(run=>['signature-verification','signed-copy-seal'].includes(run.action));assert.equal(parents.length,2);for(const parent of parents){assert.equal(parent.pid,process.pid);assert.equal(parent.pid_recorded_at,parent.started_at);assert.ok(Number.isFinite(Date.parse(parent.pid_recorded_at)));}
});

test('signature proof cannot name a different physical file even when its bytes match',async()=>{
 const f=fixture(),changed=plan();changed.profile.signing=true;core.updatePlan(f.root,changed,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);
 const policy={entry_point:'Fixture.exe',files:['Fixture.exe','Fixture/Binaries/Win64/Fixture-Shipping.exe'],expected_thumbprints:[thumb],timestamp_required:true};configureSigning(f.root,policy,approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});for(const file of policy.files)fakeSigned(path.join(f.root,copy.folder,file));
 const result=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:file=>{const other=put(f.root,'production/runs/other-proof/'+path.basename(file),fs.readFileSync(file));return signatureProof(other);}});
 assert.equal(result.ok,false);assert.equal(core.activeFailures(f.root,load(f.root)).length,1);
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
   const installation=f.installation||installedCopy(f);f.installation=installation;artifacts.push(installation.inventory);context.delivery_id=state.delivery;details={installation_inventory:installation.inventory,environment_id:installation.installation.environment_id,user_data_identity:installation.installation.user_data_identity};
   if(kind==='prerequisites'){environment='CleanWindows';Object.assign(details,{baseline:{id:details.environment_id,os:'SIMULATED clean Windows',architecture:'x64',engine_installed:false,development_tools_installed:false,preexisting_non_os_prerequisites:[]},runtime_components:[{id:'simulated-runtime',source:'SIMULATED official runtime',version:'SIMULATED 1'}],before:[],after:[{id:'simulated-runtime',version:'SIMULATED 1',available:true}],delivery_steps:[{action:'SIMULATED actual prerequisite delivery',result:'passed'}],logs:[proof],channels:state.plan.profile.channels});}
   if(kind==='distribution'){environment='CustomerDownload';context.authorization_id=state.publication.id;Object.assign(details,{download_source:'https://example.invalid/SIMULATED-customer-download',channel_build_id:'SIMULATED channel release',download_logs:[proof]});}
   const installationDetails=details;
   details=()=>({...installationDetails,player_started_at:now()});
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

test('review K01 Windows package privacy checks reject mixed-case private paths and preserve harmless names',async()=>{
 for(const [name,blocked] of [['.codex/config.toml',true],['.CODEX/config.toml',true],['Data/.AgEnTs/skills/private.md',true],['unreal-studio-state.json',true],['Production/UNREAL-STUDIO-STATE.JSON',true],['Data/.codex-sample/readme.txt',false],['Docs/unreal-studio-state.json.txt',false],['Docs/.agents-guide.txt',false]]){
  const f=fixture();put(f.root,'control.json',{privatePayload:name});await shippingDelivery(f,{format:'directory'});
  const state=load(f.root),manifest=deliveryFacts(f.root,state),manifestBytes=fs.readFileSync(path.join(f.root,state.deliveries[state.delivery].path));
  assert.ok(manifest.files.some(file=>file.path===name),'Original manifest spelling must be retained');
  const proof='production/runs/SIMULATED/package-review.log';put(f.root,proof,'SIMULATED observed package review');
  const details={product_name:state.plan.project_name,runtime_audit:{unapproved_services_absent:true,credentials_absent:true,private_debug_data_absent:true},maps:state.plan.target.maps,cultures:state.plan.target.cultures,credits_locations:['SIMULATED credits'],known_issues:[],support:'SIMULATED support',rollback:'SIMULATED rollback',proofs:[proof]};
  const result=observation(f,'package',['payload','prerequisites','credits','known-issues','support-rollback'],{context:{delivery_id:state.delivery},environment:'ShippingGame',details,artifacts:[proof]});
  assert.equal(result.result,blocked?'blocked':'passed',name);
  const report=core.receipt(f.root,load(f.root),result.receipt_id).report,contract=report.checks.find(check=>check.id==='evidence-contract');
  assert.equal(contract.result,blocked?'blocked':'passed',name);if(blocked)assert.match(contract.observation,/Private studio configuration/);
  const gate=core.gateCheck(f.root,'ship-ready',{engineRoot:f.engine});assert.equal(gate.errors.some(error=>error.startsWith('Missing current package:')),blocked,name);
  assert.equal(core.activeFailures(f.root,load(f.root)).some(value=>value.id===result.receipt_id),blocked,name);
  assert.deepEqual(fs.readFileSync(path.join(f.root,state.deliveries[state.delivery].path)),manifestBytes);
 }
});

test('review J01 unsafe plan keys fail before writes and intact legacy plans can be repaired',()=>{
 for(const key of ['constructor','__proto__']){
  for(const location of ['root','profile','array']){
   const f=fixture({initialize:false}),bad=plan();bad.metadata={nested:[{}]};
   const target=location==='root'?bad:location==='profile'?bad.profile:bad.metadata.nested[0];
   Object.defineProperty(target,key,{value:'SIMULATED imported field',enumerable:true,configurable:true});
   assert.throws(()=>core.initialize(f.root,bad),/Unsupported protected plan key/);
   assert.equal(fs.existsSync(path.join(f.root,statePath)),false);
   assert.equal(fs.existsSync(path.join(f.root,'production/unreal/history')),false);
   core.initialize(f.root,plan());const before=fs.readFileSync(path.join(f.root,statePath));
   assert.throws(()=>core.updatePlan(f.root,bad,{...approval,revision:0}),/Unsupported protected plan key/);
   assert.deepEqual(fs.readFileSync(path.join(f.root,statePath)),before);assert.equal(history(f.root).length,1);
  }
  // Simulate an intact snapshot admitted by the earlier validator. Do not edit
  // or rehash existing journal bytes to manufacture a repairable legacy record.
  const f=fixture({initialize:false}),seed=load(fixture().root);seed.adoption=null;
  Object.defineProperty(seed.plan.profile,key,{value:'SIMULATED older imported field',enumerable:true,configurable:true});
  seed.plan_hash=planHash(seed.plan);seed.scope_hash=scopeHash(seed.plan);
  withWrite(f.root,()=>commit(f.root,seed,'SIMULATED older initialization',{},-1));
  const original=fs.readFileSync(path.join(f.root,'production/unreal/history/00000000.json'));
  assert.equal(core.nextAction(f.root).action,'repair-plan');assert.throws(()=>core.status(f.root),/Unsupported protected plan key/);
  assert.throws(()=>core.updatePlan(f.root,plan(),{revision:0}),/approval/);
  assert.throws(()=>core.updatePlan(f.root,plan(),{...approval,revision:1}),/revision conflict/);
  core.updatePlan(f.root,plan(),{...approval,revision:0});
  assert.equal(core.status(f.root).stage,'concept');assert.deepEqual(load(f.root).plan,plan());
  assert.deepEqual(fs.readFileSync(path.join(f.root,'production/unreal/history/00000000.json')),original);
  const events=history(f.root);assert.equal(events.length,2);
  assert.ok(events[1].changes.some(change=>JSON.stringify(change.path)==='["plan","profile"]'));
  assert.ok(events[1].changes.every(change=>!change.path.some(part=>['constructor','__proto__'].includes(part))));
  core.updatePlan(f.root,{...plan(),project_name:'SIMULATED later authorized update'},{...approval,revision:1});assert.equal(load(f.root).revision,2);
  const damaged=fixture(),event=readJson(damaged.root,'production/unreal/history/00000000.json');
  event.changes.push({path:['plan','profile',key],value:'SIMULATED invalid journal path'});
  const {hash,...body}=event;event.hash=digest(body);put(damaged.root,'production/unreal/history/00000000.json',event);
  assert.throws(()=>load(damaged.root),/Invalid Unreal journal change/);
 }
 const f=fixture({initialize:false}),valid=plan();valid.metadata={labels:['constructor','__proto__']};valid.features[0].id='constructor';
 core.initialize(f.root,valid);assert.deepEqual(load(f.root).plan,valid);
});

test('review J02 journal changes roundtrip own keys that also exist on Object prototype',()=>{
 const f=fixture({initialize:false}),original=plan();original.metadata={};core.initialize(f.root,original);
 const firstEvent=fs.readFileSync(path.join(f.root,'production/unreal/history/00000000.json'));
 for(const key of ['toString','valueOf','hasOwnProperty','toLocaleString','isPrototypeOf','propertyIsEnumerable','__defineGetter__','__lookupSetter__']){
  for(const value of ['SIMULATED added','SIMULATED changed',null]){
   const changed=structuredClone(load(f.root).plan);
   if(value===null)delete changed.metadata[key];else changed.metadata[key]=value;
   core.updatePlan(f.root,changed,{revision:load(f.root).revision});
   assert.deepEqual(load(f.root).plan,changed);assert.equal(Object.hasOwn(load(f.root).plan.metadata,key),value!==null);
  }
 }
 assert.equal(load(f.root).revision,24);assert.deepEqual(load(f.root).plan,original);assert.equal(history(f.root).length,25);
 assert.deepEqual(fs.readFileSync(path.join(f.root,'production/unreal/history/00000000.json')),firstEvent);
});

test('review I01 caught fresh-record IO failures preserve readable history and safe retry',()=>{
 const inject=(eventPath,mode,operation)=>{
  const open=fs.openSync,write=fs.writeFileSync,sync=fs.fsyncSync;let owned=null,triggered=false;
  fs.openSync=function(file,...args){const fd=open.call(this,file,...args);if(path.basename(String(file))===path.basename(eventPath)&&fs.realpathSync.native(file).toLowerCase()===fs.realpathSync.native(eventPath).toLowerCase())owned=fd;return fd;};
  fs.writeFileSync=function(fd,...args){
   if(fd===owned&&!triggered&&mode!=='sync-error'){
    triggered=true;write.call(this,fd,'{"SIMULATED partial');
    if(mode==='replacement'){fs.renameSync(eventPath,eventPath+'.SIMULATED-owned');write.call(this,eventPath,'SIMULATED unrelated replacement');}
    throw Object.assign(Error('SIMULATED write failure'),{code:'ENOSPC'});
   }return write.call(this,fd,...args);
  };
  fs.fsyncSync=function(fd){if(fd===owned&&!triggered&&mode==='sync-error'){triggered=true;throw Object.assign(Error('SIMULATED sync failure'),{code:'EIO'});}return sync.call(this,fd);};
  try{assert.throws(operation,/SIMULATED (?:write|sync) failure/);}finally{fs.openSync=open;fs.writeFileSync=write;fs.fsyncSync=sync;}
  assert.equal(triggered,true);
 };
 for(const mode of ['partial-write','sync-error']){
  const f=fixture(),before=load(f.root),events=history(f.root),event=path.join(f.root,'production/unreal/history/00000001.json');
  inject(event,mode,()=>transaction(f.root,'SIMULATED failed operation',{},state=>{state.review_note='SIMULATED uncommitted';}));
  assert.equal(fs.existsSync(event),false);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);assert.equal(fs.existsSync(path.join(f.root,'production/unreal/write.lock')),false);
  transaction(f.root,'SIMULATED successful retry',{},state=>{state.review_note='SIMULATED committed retry';});assert.equal(load(f.root).review_note,'SIMULATED committed retry');
  const fresh=fixture({initialize:false}),first=path.join(fresh.root,'production/unreal/history/00000000.json');
  inject(first,mode,()=>core.initialize(fresh.root,plan()));assert.equal(fs.existsSync(path.join(fresh.root,'production/unreal/history')),false);assert.equal(fs.existsSync(path.join(fresh.root,statePath)),false);
  assert.equal(core.initialize(fresh.root,plan()).ok,true);assert.equal(load(fresh.root).revision,0);
 }
 const replaced=fixture(),beforeBytes=fs.readFileSync(path.join(replaced.root,statePath)),event=path.join(replaced.root,'production/unreal/history/00000001.json');
 inject(event,'replacement',()=>transaction(replaced.root,'SIMULATED failed replaced write',{},state=>{state.review_note='SIMULATED';}));
 assert.equal(fs.readFileSync(event,'utf8'),'SIMULATED unrelated replacement');assert.ok(fs.existsSync(event+'.SIMULATED-owned'));assert.deepEqual(fs.readFileSync(path.join(replaced.root,statePath)),beforeBytes);
 const existing=put(replaced.root,'production/runs/SIMULATED-existing.json','SIMULATED preserved');assert.throws(()=>freshJson(replaced.root,'production/runs/SIMULATED-existing.json',{SIMULATED:true}),/EEXIST/);assert.equal(fs.readFileSync(existing,'utf8'),'SIMULATED preserved');
 const cached=fixture(),rename=fs.renameSync;let failed=false;
 fs.renameSync=function(source,destination){if(!failed&&path.basename(String(destination))===path.basename(statePath)&&fs.realpathSync.native(destination).toLowerCase()===fs.realpathSync.native(path.join(cached.root,statePath)).toLowerCase()){failed=true;throw Error('SIMULATED state cache replacement failure');}return rename.call(this,source,destination);};
 try{assert.throws(()=>transaction(cached.root,'SIMULATED committed journal',{},state=>{state.review_note='SIMULATED retain committed event';}),/state cache replacement failure/);}finally{fs.renameSync=rename;}
 assert.equal(failed,true);assert.equal(history(cached.root).length,2);assert.throws(()=>load(cached.root),/state differs/);
 recoverState(cached.root,approval);assert.equal(load(cached.root).review_note,'SIMULATED retain committed event');assert.equal(history(cached.root).length,3);
});

test('review H01 native Windows plans reject negated labels and older plans remain repairable',()=>{
 const f=fixture();
 for(const os of ['Linux (not Windows)','Ubuntu Linux with Windows compatibility','macOS / Windows compatibility layer','not Windows','non-Windows','no Windows']){
  assert.equal(windowsOS(os),false);const invalid=plan();invalid.hardware[0].os=os;const before=fs.readFileSync(path.join(f.root,statePath),'utf8');
  assert.throws(()=>core.updatePlan(f.root,invalid,{...approval,revision:load(f.root).revision}),/Windows/);assert.equal(fs.readFileSync(path.join(f.root,statePath),'utf8'),before);
 }
 for(const os of ['Windows 11 x64','Microsoft Windows 10 Pro','SIMULATED WINDOWS 11'])assert.equal(windowsOS(os),true);
 const legacy=plan();legacy.hardware[0].os='not Windows';
 transaction(f.root,'SIMULATED-retained-plan-from-older-validation',{},state=>{state.plan=legacy;state.plan_hash=planHash(legacy);state.scope_hash=scopeHash(legacy);});
 const retained=history(f.root).length;assert.equal(core.nextAction(f.root).action,'repair-plan');assert.equal(history(f.root).length,retained);
 assert.throws(()=>core.updatePlan(f.root,plan(),{revision:load(f.root).revision}),/Actual user approval/);
 assert.throws(()=>core.updatePlan(f.root,plan(),{...approval,revision:load(f.root).revision-1}),/revision conflict/);assert.equal(history(f.root).length,retained);
 assert.equal(core.updatePlan(f.root,plan(),{...approval,revision:load(f.root).revision}).ok,true);assert.equal(core.checkedState(f.root).plan.hardware[0].os,'SIMULATED Windows');
 assert.equal(history(f.root).length,retained+1);
 const corrupted=readJson(f.root,statePath);corrupted.plan.hardware[0].os='not Windows';put(f.root,statePath,corrupted);
 assert.equal(core.nextAction(f.root).action,'recover-records');assert.throws(()=>core.updatePlan(f.root,plan(),{...approval,revision:corrupted.revision}),/state differs|protected history/);
});

test('review G02 interrupted signing parents retain usable process birth identity',()=>{
 for(const action of ['signature-verification','signed-copy-seal']){
  const record={pid:process.pid,action,started_at:'2026-01-01T00:00:10.000Z'};
  assert.equal(ownerAlive(record,{inspect:()=>({exists:true,created_at:'2026-01-01T00:00:00.000Z'})}),true);
  assert.equal(ownerAlive(record,{inspect:()=>({exists:true,created_at:'2026-01-01T00:00:20.000Z'})}),false);
  assert.throws(()=>ownerAlive({...record,started_at:'broken'},{inspect:()=>({exists:true,created_at:now()})}),/damaged acquisition/);
  assert.equal(ownerAlive({...record,pid_recorded_at:now()},{inspect:()=>({exists:true,created_at:'2026-01-01T00:00:20.000Z'})}),true);
  if(process.platform==='win32'){assert.equal(ownerAlive({...record,started_at:'2000-01-01T00:00:00.000Z'}),false);assert.equal(ownerAlive({...record,started_at:now()}),true);}
 }
 assert.equal(ownerAlive({pid:process.pid,action:'package',started_at:'2000-01-01T00:00:00.000Z'},{inspect:()=>{throw Error('Do not guess child ownership from a pre-spawn time');}}),true);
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
 const invoked=spawnSync(process.platform==='win32'?'powershell.exe':'pwsh',args,{encoding:'utf8',timeout:30000});assert.ifError(invoked.error);assert.equal(invoked.status,0,invoked.stdout+invoked.stderr);const report=JSON.parse(fs.readFileSync(output,'utf8'));assert.equal(validateInstallation(f.root,state,report),true);assert.equal(report.host_id,installed.installation.host_id);assert.equal(report.artifact_physical_root,installed.installation.artifact_physical_root);const retained=fileHash(output);
 const remoteManifest={...manifest,host_id:'a'.repeat(64),candidate_physical_root:installed.installation.physical_root};
 const remoteArgs=[...args];remoteArgs[remoteArgs.indexOf('-Manifest')+1]=put(f.container,'remote-manifest.json',remoteManifest);
 const remoteOutput=path.join(f.container,'remote-inspection.json');remoteArgs[remoteArgs.indexOf('-Out')+1]=remoteOutput;
 const remote=spawnSync(process.platform==='win32'?'powershell.exe':'pwsh',remoteArgs,{encoding:'utf8',timeout:30000});
 assert.ifError(remote.error);assert.equal(remote.status,0,remote.stdout+remote.stderr);
 assert.equal(validateInstallation(f.root,state,JSON.parse(fs.readFileSync(remoteOutput,'utf8')),remoteManifest),true);
 const again=spawnSync(process.platform==='win32'?'powershell.exe':'pwsh',args,{encoding:'utf8',timeout:30000});assert.notEqual(again.status,0);assert.equal(fileHash(output),retained);
});

test('clean Windows prerequisite reports reconcile availability and verify the required runtime version',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});
 const installed=installedCopy(f),environmentId=installed.installation.environment_id,proof='production/runs/prerequisite-proof.txt';
 put(f.root,proof,'SIMULATED prerequisite evidence');
 const details={installation_inventory:installed.inventory,environment_id:environmentId,user_data_identity:installed.installation.user_data_identity,
  baseline:{id:environmentId,os:'SIMULATED Windows 11',architecture:'x64',engine_installed:false,development_tools_installed:false,preexisting_non_os_prerequisites:[]},
  runtime_components:[{id:'runtime',source:'SIMULATED selected package',version:'2'}],before:[{id:'runtime',available:false}],after:[{id:'runtime',available:true,version:'2'}],
  delivery_steps:[{action:'SIMULATED prerequisite delivery',result:'passed'}],logs:[proof],channels:['direct']};
 const check=changes=>{
  const result=observation(f,'prerequisites',['clean-baseline','delivery','first-launch'],{environment:'CleanWindows',method:'human',context:{delivery_id:load(f.root).delivery},artifacts:[installed.inventory,proof],details:{...details,...changes}});
  return {result,contract:core.receipt(f.root,load(f.root),result.receipt_id).report.checks.find(item=>item.id==='evidence-contract')};
 };
 const present=[{id:'runtime',available:true,version:'2'}];
 const masked=check({before:present});assert.equal(masked.result.ok,false);assert.match(masked.contract.observation,/already available/);
 const wrong=check({after:[{id:'runtime',available:true,version:'1'}]});assert.equal(wrong.result.ok,false);assert.match(wrong.contract.observation,/Required runtime version/);
 const duplicate=check({after:[...present,...present]});assert.equal(duplicate.result.ok,false);assert.match(duplicate.contract.observation,/duplicates/);
 assert.equal(check({}).result.ok,true);
 assert.equal(check({before:present,runtime_components:[{...details.runtime_components[0],source:'SIMULATED Windows component',provided_by_os:true}]}).result.ok,true);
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

import {inspectLocal} from '../assets/unreal-project-template/tools/unreal/player-inventory.mjs';
import {assertWin64} from '../assets/unreal-project-template/tools/unreal/pe-payload.mjs';
import {definitionHash} from '../assets/unreal-project-template/tools/unreal/contract.mjs';
test('broad repair B06 stale compile products cannot certify changed source',async()=>{
 const f=fixture(),first=await run(f.root,'compile',f.config);assert.equal(first.ok,true);
 const targetFile=path.join(f.root,'Binaries/Win64/FixtureEditor-Development.target'),stamp=fs.statSync(targetFile).mtimeMs;
 put(f.root,'Source/Loop.cpp','SIMULATED changed code requiring compilation');put(f.root,'control.json',{missing:true});
 const next=await run(f.root,'compile',f.config);assert.equal(next.ok,false);assert.equal(fs.statSync(targetFile).mtimeMs,stamp);
 assert.notEqual(core.receipt(f.root,load(f.root),first.receipt_id).source_hash,core.receipt(f.root,load(f.root),next.receipt_id).source_hash);
 return {new_source_certified:true,target_receipt_rewritten:false};
});
test('broad repair B07 content coverage requires every declared file',async()=>{
 const f=fixture();put(f.root,'Content/Required.uasset','SIMULATED required content');const p=plan();p.content[0].paths=['Content/Main.umap','Content/Required.uasset'];core.updatePlan(f.root,p,{revision:load(f.root).revision});
 const b=await run(f.root,'package',f.config);core.selectCandidate(f.root,b.receipt_id);
 const result=observation(f,'content',['main-map'],{environment:'DevelopmentGame',method:'human',details:started=>({coverage:coverageInputs(load(f.root).plan,readJson(f.root,readJson(f.root,started.observation_plan).source.path),'content').map(entry=>({...entry,files:entry.files.filter(file=>file.path!=='Content/Required.uasset')}))})});
 assert.equal(result.ok,false);
});
test('broad repair R03 portable collector rejects unrelated source and candidate-as-install',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});const m=deliveryFacts(f.root,load(f.root)),empty=path.join(f.container,'UnrelatedEmpty');fs.mkdirSync(empty);const candidate=path.join(f.root,m.source_folder),installed=installedCopy(f);
 assert.throws(()=>inspectLocal({manifest:m,artifact:path.join(f.root,m.directory),install:installed.folder,source:empty,entryPoint:'Fixture.exe',environmentId:'SIMULATED remote',userData:'SIMULATED isolated'}),/payload differs/);
 assert.throws(()=>inspectLocal({manifest:m,artifact:path.join(f.root,m.directory),install:candidate,source:path.join(f.root,m.directory),entryPoint:'Fixture.exe',environmentId:'SIMULATED remote',userData:'SIMULATED isolated'}),/overlaps/);
 const moved=path.join(f.container,'MovedGame');fs.renameSync(f.root,moved);f.root=moved;assert.equal(validateInstallation(f.root,load(f.root),installed.installation),true);
 const forged={...installed.installation,physical_root:m.candidate_physical_root,requested_install_root:m.candidate_physical_root};assert.throws(()=>validateInstallation(f.root,load(f.root),forged),/overlaps/);
});
test('broad repair B14 task completion rejects another runtime candidate',async()=>{
 const f=fixture(),task={id:'observe-loop',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:['Source/Loop.cpp'],outcome:'SIMULATED verify current candidate',stop_condition:'SIMULATED done',dependencies:[],verification:{kind:'feature',checks:['complete-loop']}};
 core.setTasks(f.root,[task],load(f.root).revision);const a=await run(f.root,'package',f.config);core.selectCandidate(f.root,a.receipt_id);
 const observed=observation(f,'feature',['complete-loop'],{environment:'DevelopmentGame',method:'human',context:{task_id:task.id},details:started=>({coverage:coverageInputs(load(f.root).plan,readJson(f.root,readJson(f.root,started.observation_plan).source.path),'feature')})});assert.equal(observed.ok,true);
 const b=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,b.receipt_id);assert.notEqual(a.receipt_id,b.receipt_id);
 assert.throws(()=>core.finishTask(f.root,task.id,[observed.receipt_id],{engineRoot:f.engine}),/fresh passed/);
});
test('broad repair B15 completed task evidence cannot be rewritten',()=>{
 const f=fixture(),task={id:'review',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:[],outcome:'SIMULATED review',stop_condition:'SIMULATED done',dependencies:[],verification:{kind:'vision',checks:['player']}};core.setTasks(f.root,[task],load(f.root).revision);
 const first=observation(f,'vision',['player'],{context:{task_id:task.id}});core.finishTask(f.root,task.id,[first.receipt_id]);const old=load(f.root).tasks[0].evidence;
 assert.throws(()=>observation(f,'vision',['player'],{context:{task_id:task.id}}),/actionable current-stage task/);assert.throws(()=>core.finishTask(f.root,task.id,[first.receipt_id]),/immutable/);assert.deepEqual(load(f.root).tasks[0].evidence,old);
});
test('broad repair B16 defect resolution rejects an obsolete verification definition',async()=>{
 const f=fixture();core.setDefects(f.root,[{id:'bug',severity:'major',description:'SIMULATED bug',verification:{kind:'automation',checks:['Fixture.Loop']}}],load(f.root).revision);
 const checked=await run(f.root,'automation',f.config);assert.equal(checked.ok,true);const old=core.receipt(f.root,load(f.root),checked.receipt_id);
 put(f.root,'production/new-fixture.txt','SIMULATED required new verification input');const p=plan();p.tests[0].inputs=['production/new-fixture.txt'];core.updatePlan(f.root,p,{revision:load(f.root).revision});assert.notEqual(old.definition_hash,definitionHash(load(f.root).plan,'automation'));
 assert.throws(()=>core.resolveDefect(f.root,'bug',checked.receipt_id,{engineRoot:f.engine}),/fresh current-candidate/);assert.notEqual(load(f.root).defects[0].status,'resolved');
});
test('broad repair B17 local additional roots receive ownership coverage',()=>{
 const f=fixture();enableFullInputs(f);put(f.root,'Fixture.uproject',{FileVersion:3,AdditionalRootDirectories:['ThirdParty']});put(f.root,'ThirdParty/Library/Source.cpp','SIMULATED external-origin source');
 const snapshot=captureSource(f.root,{engineRoot:f.engine}),file=snapshot.files.find(file=>file.path==='ThirdParty/Library/Source.cpp');assert.ok(file);
 const groups=ownershipRequirements(snapshot),covered=groups.some(g=>g.paths.some(p=>file.path===p||file.path.startsWith(p.endsWith('/')?p:p+'/')));assert.equal(covered,true);

});
test('broad repair B21 truncated x64 PE headers are rejected',()=>{
 const f=fixture(),bytes=Buffer.alloc(70);bytes.write('MZ');bytes.writeUInt32LE(64,60);bytes.write('PE\0\0',64);bytes.writeUInt16LE(0x8664,68);const file=put(f.root,'Builds/bad.exe',bytes);assert.throws(()=>assertWin64(file),/Windows/);
});
test('review T01 Unreal keeps DLL-marked executable products as failed attempts and permits actual library products',async()=>{
 const f=fixture(),stub=path.join(f.container,'engine-stub.mjs'),original=fs.readFileSync(stub,'utf8');assert.ok(original.includes('b.writeUInt16LE(2,150);'));fs.writeFileSync(stub,original.replace('b.writeUInt16LE(2,150);','b.writeUInt16LE(0x2002,150);'));
 const failed=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(failed.result,'failed');const retained=core.receipt(f.root,load(f.root),failed.receipt_id);assert.match(retained.report.details.validation_error,/DLL image cannot launch directly/);assert.equal(core.activeFailures(f.root,load(f.root)).length,1);assert.throws(()=>core.selectCandidate(f.root,failed.receipt_id),/successful managed/);assert.equal(load(f.root).candidate,null);
 fs.writeFileSync(stub,original);const retried=await run(f.root,'package',f.config,{configuration:'Shipping',recheckOf:[failed.receipt_id]});assert.equal(retried.result,'passed');assert.equal(core.activeFailures(f.root,load(f.root)).length,0);core.selectCandidate(f.root,retried.receipt_id);assert.equal(load(f.root).candidate,retried.receipt_id);assert.equal(core.receipt(f.root,load(f.root),failed.receipt_id).result,'failed');
 const raw=readJson(f.root,'Binaries/Win64/Fixture-Shipping.target'),bytes=fs.readFileSync(raw.BuildProducts[0].Path),flags=bytes.readUInt32LE(0x3c)+22;bytes.writeUInt16LE(bytes.readUInt16LE(flags)|0x2000,flags);const dll=put(f.root,'Binaries/Win64/ActualLibrary.dll',bytes);raw.BuildProducts.push({Path:fs.realpathSync.native(dll),Type:'DynamicLibrary'});
 const expected={name:'Fixture',configuration:'Shipping',type:'Game'},project=fs.realpathSync.native(f.root),engine=fs.realpathSync.native(f.engine);assert.equal(targetResults(project,engine,raw,expected).products.length,2);assert.equal(assertWin64(dll),true);raw.BuildProducts[1].Type='Executable';assert.throws(()=>targetResults(project,engine,raw,expected),/DLL image cannot launch directly/);
});
test('broad repair R09 Windows hardware rejects a Linux profile before changing state',()=>{const f=fixture(),p=plan(),before=load(f.root);p.hardware[0].os='SIMULATED Ubuntu Linux';assert.throws(()=>core.updatePlan(f.root,p,{...approval,revision:before.revision}),/Windows/);assert.deepEqual(load(f.root),before);});
test('broad repair B18 prerequisites reject a contradictory non-Windows baseline',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});const installed=installedCopy(f),proof='production/runs/broad-proof.txt';put(f.root,proof,'SIMULATED observations');
 const details={installation_inventory:installed.inventory,environment_id:installed.installation.environment_id,user_data_identity:installed.installation.user_data_identity,baseline:{id:installed.installation.environment_id,os:'SIMULATED Ubuntu Linux',architecture:'x64',engine_installed:false,development_tools_installed:false,preexisting_non_os_prerequisites:[]},runtime_components:[],before:[],after:[],delivery_steps:[{action:'SIMULATED delivery',result:'passed'}],logs:[proof],channels:['direct']};
 for(const [os,expected] of [['SIMULATED Ubuntu Linux',false],['not Windows',false],['SIMULATED Windows 11 x64',true]]){
  details.baseline.os=os;details.player_started_at=now();const result=observation(f,'prerequisites',['clean-baseline','delivery','first-launch'],{environment:'CleanWindows',method:'human',context:{delivery_id:load(f.root).delivery},details,artifacts:[proof,installed.inventory]});assert.equal(result.ok,expected,JSON.stringify(result));
 }
});
test('broad repair B03 reserved incoming check IDs leave state and history unchanged',()=>{const f=fixture(),spec={kind:'vision',checks:['player'],actor:'SIMULATED observer',environment:'planning',context:{}},planned=core.planObservation(f.root,spec),proof='production/runs/broad-proof.txt';put(f.root,proof,'SIMULATED proof');const report='production/runs/broad-reserved-report.json';put(f.root,report,{schema_version:1,kind:'vision',method:'review',result:'passed',actor:spec.actor,environment:spec.environment,observation_plan:planned.observation_plan,started_at:now(),finished_at:now(),context:{},checks:[{id:'player',result:'passed',observation:'SIMULATED actual player'},{id:'candidate-stability',result:'passed',observation:'SIMULATED extra check'}],artifacts:[proof]});const before=load(f.root),events=history(f.root);assert.throws(()=>core.recordObservation(f.root,report),/reserved/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);});

test('broad repair B06 accepts a no-op compile only with the same managed source and tool binding',async()=>{const f=fixture(),first=await run(f.root,'compile',f.config);assert.equal(first.ok,true);put(f.root,'control.json',{missing:true});const next=await run(f.root,'compile',f.config);assert.equal(next.ok,true);assert.equal(core.receipt(f.root,load(f.root),next.receipt_id).report.details.compile_provenance.reused,true);});


test('version 0.24.1 C01 rejects an oversized pretty state before changing journal or cache',()=>{
 const f=fixture(),task=index=>({id:'queued-'+index,stage:'production',status:'ready',priority:index,owner:'SIMULATED owner',inputs:[],allowed_paths:[],outcome:'SIMULATED '+ 'x'.repeat(350),stop_condition:'SIMULATED stop',dependencies:[],verification:{kind:'vision',checks:['player']}}),tasks=Array.from({length:3436},(_,i)=>task(i)),before=load(f.root),events=history(f.root),bytes=fs.readFileSync(path.join(f.root,statePath));assert.ok(Buffer.byteLength(JSON.stringify({...before,tasks}))<2*1024*1024);assert.ok(Buffer.byteLength(JSON.stringify({...before,tasks},null,2))>2*1024*1024);
 assert.throws(()=>core.setTasks(f.root,tasks,before.revision),/supported record size/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);assert.deepEqual(fs.readFileSync(path.join(f.root,statePath)),bytes);
});
test('version 0.24.1 C01 exact stored-size boundaries and journal limits fail before mutation',()=>{
 const limit=2*1024*1024;for(const wanted of [limit-1,limit]){const f=fixture(),base={...load(f.root),review_padding:''};base.revision++;const count=wanted-Buffer.byteLength(JSON.stringify(base,null,2)+'\n');transaction(f.root,'SIMULATED boundary',{},state=>{state.review_padding='x'.repeat(count);});assert.equal(fs.statSync(path.join(f.root,statePath)).size,wanted);const before=load(f.root),events=history(f.root);assert.throws(()=>transaction(f.root,'SIMULATED overflow',{},state=>{state.review_padding+='xx';}),/supported record size/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);}
 const f=fixture(),before=load(f.root),events=history(f.root);assert.throws(()=>transaction(f.root,'SIMULATED huge detail',{note:'x'.repeat(8*1024*1024)},()=>{}),/history event.*supported record size/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);
});
test('version 0.24.1 C01 recovery replaces an oversized cache from a valid supported head',()=>{
 const f=fixture(),before=load(f.root);fs.writeFileSync(path.join(f.root,statePath),' '.repeat(2*1024*1024)+JSON.stringify(before));assert.throws(()=>load(f.root),/bounded regular JSON/);const recovered=recoverState(f.root,approval);assert.equal(load(f.root).revision,before.revision+1);assert.ok(fs.statSync(path.join(f.root,recovered.backup)).size>2*1024*1024);assert.ok(fs.statSync(path.join(f.root,statePath)).size<2*1024*1024);
});
test('version 0.24.1 C02 compile Automation and package tasks finish with managed task context',async()=>{
 for(const [action,kind,checks]of [['compile','compile',['target-receipt','run-completion']],['automation','automation',['Fixture.Loop']],['package','build',['target-receipt','package-payload','run-completion']]]){const f=fixture(),task={id:'verify-loop',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:['Source/Loop.cpp'],outcome:'SIMULATED '+kind,stop_condition:'SIMULATED verified',dependencies:[],verification:{kind,checks}};core.setTasks(f.root,[task],load(f.root).revision);const checked=await run(f.root,action,f.config,{taskId:task.id});assert.equal(checked.ok,true,JSON.stringify(checked));assert.equal(core.receipt(f.root,load(f.root),checked.receipt_id).report.context.task_id,task.id);assert.equal(core.finishTask(f.root,task.id,[checked.receipt_id],{engineRoot:f.engine}).ok,true);}
 const f=fixture(),p=plan();p.profile.signing=true;core.updatePlan(f.root,p,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);const files=['Fixture.exe','Fixture/Binaries/Win64/Fixture-Shipping.exe'];configureSigning(f.root,{entry_point:files[0],files,expected_thumbprints:[thumb],timestamp_required:true},approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});for(const file of files)fakeSigned(path.join(f.root,copy.folder,file));const task={id:'verify-signing',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:['Builds'],outcome:'SIMULATED verify signed copy',stop_condition:'SIMULATED trusted',dependencies:[],verification:{kind:'signing',checks:['payload','trust','signer']}};core.setTasks(f.root,[task],load(f.root).revision);const sealed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof,taskId:task.id});assert.equal(sealed.ok,true);assert.equal(core.finishTask(f.root,task.id,[sealed.signing_receipt_id],{engineRoot:f.engine}).ok,true);
});
test('version 0.24.1 C02 wrong task identities cannot launch or consume another task proof',async()=>{
 const f=fixture(),task=id=>({id,stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:[],outcome:'SIMULATED compile',stop_condition:'SIMULATED compiled',dependencies:[],verification:{kind:'compile',checks:['target-receipt']}});core.setTasks(f.root,[task('first'),task('second')],load(f.root).revision);const before=load(f.root);await assert.rejects(run(f.root,'compile',f.config,{taskId:'missing'}),/actionable current-stage task/);assert.deepEqual(load(f.root),before);const checked=await run(f.root,'compile',f.config,{taskId:'first'});assert.equal(checked.ok,true);assert.throws(()=>core.finishTask(f.root,'second',[checked.receipt_id],{engineRoot:f.engine}),/own matching/);
});
test('version 0.24.1 C04 task completion rechecks declared fixture bytes',async()=>{
 const f=fixture(),p=plan(),input='production/fixture.txt';put(f.root,input,'SIMULATED before');p.profile.saves=true;p.save_contract={version:1,supported_versions:[1],backup_policy:'SIMULATED backup',migration_policy:'SIMULATED migrate',recovery_policy:'SIMULATED recovery',rollback_policy:'SIMULATED rollback',fixtures:[{id:'fresh',path:input}]};core.updatePlan(f.root,p,{...approval,revision:load(f.root).revision});const task={id:'verify-save',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[input],allowed_paths:[],outcome:'SIMULATED verify fixture',stop_condition:'SIMULATED verified',dependencies:[],verification:{kind:'save',checks:['new-save']}};core.setTasks(f.root,[task],load(f.root).revision);const built=await run(f.root,'package',f.config);core.selectCandidate(f.root,built.receipt_id);
 const checked=observation(f,'save',['new-save'],{context:{task_id:task.id},method:'human',environment:'DevelopmentGame',artifacts:[input],details:{contract_hash:digest(p.save_contract),synthetic_or_copied_data:true,fixtures:[{id:'fresh',proofs:[input]}]}});assert.equal(checked.ok,true);put(f.root,input,'SIMULATED after');assert.throws(()=>core.finishTask(f.root,task.id,[checked.receipt_id],{engineRoot:f.engine}),/fresh passed/);assert.notEqual(load(f.root).tasks[0].status,'done');put(f.root,input,'SIMULATED before');assert.equal(core.finishTask(f.root,task.id,[checked.receipt_id],{engineRoot:f.engine}).ok,true);
});
test('version 0.24.1 C05 objective edits invalidate task proof while administrative edits preserve it',()=>{
 const f=fixture(),task={id:'review',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:[],outcome:'SIMULATED original design',stop_condition:'SIMULATED original',dependencies:[],verification:{kind:'vision',checks:['player']}};core.setTasks(f.root,[task],load(f.root).revision);const old=observation(f,'vision',['player'],{context:{task_id:task.id}});task.outcome='SIMULATED incompatible design';task.stop_condition='SIMULATED revised';core.setTasks(f.root,[task],load(f.root).revision);assert.throws(()=>core.finishTask(f.root,task.id,[old.receipt_id]),/fresh passed/);const current=observation(f,'vision',['player'],{context:{task_id:task.id}});task.owner='SIMULATED new owner';task.priority=5;task.notes='SIMULATED administrative note';core.setTasks(f.root,[task],load(f.root).revision);assert.equal(core.finishTask(f.root,task.id,[current.receipt_id]).ok,true);
});
test('version 0.24.1 C05 task changes during an observation retain a failed attempt',()=>{
 const f=fixture(),task={id:'review',stage:'concept',status:'ready',priority:0,owner:'SIMULATED',inputs:[],allowed_paths:[],outcome:'SIMULATED original',stop_condition:'SIMULATED done',dependencies:[],verification:{kind:'vision',checks:['player']}};core.setTasks(f.root,[task],load(f.root).revision);const failed=observation(f,'vision',['player'],{context:{task_id:task.id},mutate:()=>{task.outcome='SIMULATED changed during observation';core.setTasks(f.root,[task],load(f.root).revision);}});assert.equal(failed.ok,false);assert.equal(core.receipt(f.root,load(f.root),failed.receipt_id).report.checks.find(check=>check.id==='task-stability').result,'failed');const fresh=observation(f,'vision',['player'],{context:{task_id:task.id},supersedes:[failed.receipt_id]});assert.equal(fresh.ok,true);assert.equal(core.finishTask(f.root,task.id,[fresh.receipt_id]).ok,true);
});
test('version 0.24.1 C08 completed releases reject governing edits until an approved reopen',async()=>{
 const f=fixture();enableFullInputs(f);for(const stage of ['concept','preproduction','prototype']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}const built=await run(f.root,'package',f.config);core.selectCandidate(f.root,built.receipt_id);for(const stage of ['vertical-slice','production','alpha','beta']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}await shippingDelivery(f,{format:'directory'});for(const stage of ['release-candidate','ship-ready']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}core.beginLaunch(f.root,{...approval,engineRoot:f.engine});await recordRequired(f,'launch');core.approveGate(f.root,'launch',{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'complete');
 const before=load(f.root),events=history(f.root),p=structuredClone(before.plan);put(f.root,'production/new-input.txt','SIMULATED required fixture');p.tests[0].inputs=['production/new-input.txt'];assert.throws(()=>core.updatePlan(f.root,p,{revision:before.revision}),/Reopen the completed workflow/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);core.reopen(f.root,'release-candidate',approval);core.updatePlan(f.root,p,{revision:load(f.root).revision});assert.notEqual(core.nextAction(f.root,{engineRoot:f.engine}).action,'wait');assert.equal(core.gateCheck(f.root,'ship-ready',{engineRoot:f.engine}).ok,false);
});
test('version 0.24.1 C09 delivery and installation keep the approved signed launch entry point',async()=>{
 const f=fixture(),p=plan();p.profile.signing=true;core.updatePlan(f.root,p,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);const runtime='Fixture/Binaries/Win64/Fixture-Shipping.exe';configureSigning(f.root,{entry_point:runtime,files:[runtime],expected_thumbprints:[thumb],timestamp_required:true},approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});fakeSigned(path.join(f.root,copy.folder,runtime));const sealed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof});assert.equal(sealed.ok,true);core.selectCandidate(f.root,sealed.receipt_id);const delivery=createDelivery(f.root,{engineRoot:f.engine,format:'directory'});selectDelivery(f.root,delivery.delivery_id);assert.equal(deliveryFacts(f.root,load(f.root)).entry_point,runtime);assert.throws(()=>installedCopy(f),/approved signed entry point/);
 const destination=path.join(f.container,'DirectRuntimeInstall');fs.cpSync(path.join(f.root,copy.folder),destination,{recursive:true});const good=inspectInstallation(f.root,{install:destination,entryPoint:runtime,environmentId:'SIMULATED clean',userData:'SIMULATED isolated'});assert.equal(validateInstallation(f.root,load(f.root),good.installation),true);assert.throws(()=>validateInstallation(f.root,load(f.root),{...good.installation,entry_point:'Fixture.exe'}),/approved signed entry point/);
 const manifest=deliveryFacts(f.root,load(f.root)),output=path.join(f.container,'should-not-exist.json'),args=['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(template,'tools/unreal/player-inventory.ps1'),'-Manifest',path.join(f.root,load(f.root).deliveries[load(f.root).delivery].path),'-Artifact',path.join(f.root,manifest.directory),'-Install',destination,'-Source',path.join(f.root,manifest.source_folder),'-EntryPoint','Fixture.exe','-EnvironmentId','SIMULATED clean','-UserData','SIMULATED isolated','-Out',output];const rejected=spawnSync('powershell.exe',args,{encoding:'utf8',timeout:30000});assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/approved signed entry point/);assert.equal(fs.existsSync(output),false);
});
test('version 0.24.1 C10 cross-file changes fail sealing and a stable retry clears the failure',async()=>{
 const f=fixture(),p=plan();p.profile.signing=true;core.updatePlan(f.root,p,{...approval,revision:load(f.root).revision});const built=await run(f.root,'package',f.config,{configuration:'Shipping'});core.selectCandidate(f.root,built.receipt_id);const files=['Fixture.exe','Fixture/Binaries/Win64/Fixture-Shipping.exe'];configureSigning(f.root,{entry_point:files[0],files,expected_thumbprints:[thumb],timestamp_required:true},approval);const copy=prepareSignedCopy(f.root,{...approval,engineRoot:f.engine});for(const file of files)fakeSigned(path.join(f.root,copy.folder,file));const saved=new Map(files.map(file=>[path.join(f.root,copy.folder,file),fs.readFileSync(path.join(f.root,copy.folder,file))]));let first;
 const failed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:file=>{const proof=signatureProof(file);if(first){const bytes=fs.readFileSync(first);bytes[700]^=1;fs.writeFileSync(first,bytes);}else first=file;return proof;}});assert.equal(failed.ok,false);assert.equal(core.receipt(f.root,load(f.root),failed.receipt_id).report.checks.find(check=>check.id==='payload-stability').result,'failed');assert.equal(Object.keys(load(f.root).receipts).map(id=>core.receipt(f.root,load(f.root),id)).some(value=>value.producer==='signed-copy'),false);for(const [file,bytes]of saved)fs.writeFileSync(file,bytes);const passed=sealSignedCopy(f.root,copy.copy_id,{engineRoot:f.engine,verify:signatureProof,recheckOf:[failed.receipt_id]});assert.equal(passed.ok,true);core.selectCandidate(f.root,passed.receipt_id);assert.equal(core.activeFailures(f.root,load(f.root)).length,0);
});
test('version 0.24.1 C12 Unreal rejects nonexistent calendar dates in rights observations',async()=>{
 const {timestamp}=await import('../assets/unreal-project-template/tools/unreal/contract.mjs');assert.throws(()=>timestamp('2026-02-30T00:00:00Z','SIMULATED'),/observed UTC/);const invalid=fixture();assert.throws(()=>core.acceptDefect(invalid.root,'missing',{...approval,workaround:'SIMULATED',expires:'2028-02-30T00:00:00Z'}),/future review\/expiry date/);timestamp('2024-02-29T00:00:00Z','SIMULATED valid leap day');const f=fixture(),proof='production/rights-proof.txt';put(f.root,proof,'SIMULATED reviewed rights');const checked=observation(f,'rights',['engine-terms','assets-plugins','credits-notices'],{artifacts:[proof],details:started=>({entries:ownershipRequirements(readJson(f.root,readJson(f.root,started.observation_plan).source.path)).map(group=>({id:group.id,input_hash:group.input_hash,status:'licensed',provider:'SIMULATED',rights:'SIMULATED',reviewer:'SIMULATED',reviewed_at:'2026-02-30T00:00:00Z',proofs:[proof]}))})});assert.equal(checked.ok,false);
});

test('hardening D01 native Unreal project boundaries reject nonregular and ambiguous descriptors before writes',()=>{
 const f=fixture(),nested=path.join(f.root,'Nested');fs.mkdirSync(path.join(nested,'Other.uproject'),{recursive:true});put(f.root,'production/hardening-queue.json',[]);const before=load(f.root),events=history(f.root);
 assert.throws(()=>main(['set-tasks','--project',nested,'--file','production/hardening-queue.json','--revision',String(before.revision)]),/nonregular/);
 assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);
 const normal=path.join(f.root,'OrdinaryFolder');fs.mkdirSync(normal);assert.equal(main(['status','--project',normal]).revision,before.revision);
 const ambiguous=path.join(f.root,'Ambiguous');put(ambiguous,'A.uproject',{FileVersion:3});put(ambiguous,'B.uproject',{FileVersion:3});assert.throws(()=>main(['status','--project',ambiguous]),/exactly one/);
});

test('hardening D02 retirement freshness binds original plan rather than report filing date',()=>{
 const f=fixture(),checks=['player','core-loop','scope','risks'],spec={kind:'vision',checks,environment:'planning',actor:'SIMULATED observer',context:{}},planned=core.planObservation(f.root,spec),proof='production/runs/hardening/proof.txt';put(f.root,proof,'SIMULATED observed proof');
 const raw={schema_version:1,kind:'vision',method:'review',result:'passed',actor:spec.actor,environment:spec.environment,observation_plan:planned.observation_plan,started_at:now(),finished_at:now(),context:{},checks:checks.map(id=>({id,result:'passed',observation:'SIMULATED actual observation'})),artifacts:[proof]},relative='production/runs/hardening/original.json';put(f.root,relative,raw);assert.equal(core.recordObservation(f.root,relative).ok,true);
 const failed=observation(f,'vision',checks,{result:'failed'});core.retireEvidence(f.root,[failed.receipt_id],approval);assert.equal(core.gateCheck(f.root,'concept').ok,false);
 const replay=core.recordObservation(f.root,relative);assert.equal(replay.ok,false);assert.equal(core.receipt(f.root,load(f.root),replay.receipt_id).report.checks.find(check=>check.id==='recovery-stability').result,'failed');
 const relabelled='production/runs/hardening/relabelled.json';put(f.root,relabelled,{...raw,started_at:now(),finished_at:now()});const second=core.recordObservation(f.root,relabelled);assert.equal(second.ok,false);
 const fresh=observation(f,'vision',checks,{supersedes:[replay.receipt_id,second.receipt_id]});assert.equal(fresh.ok,true);assert.equal(core.activeFailures(f.root,load(f.root)).length,0);assert.equal(core.gateCheck(f.root,'concept').ok,true);
 assert.throws(()=>core.planObservation(f.root,{...spec,checks:['recovery-stability']}),/reserved/);
});

test('hardening D02 in-flight managed attempts retain recovery drift and require a new matching retry',async()=>{
 const f=fixture(),old=observation(f,'vision',['player','core-loop','scope','risks']),stub=path.join(f.container,'engine-stub.mjs'),moduleUrl=new URL('../assets/unreal-project-template/tools/unreal/studio-core.mjs',import.meta.url).href;
 const source=fs.readFileSync(stub,'utf8'),marker="console.log('SIMULATED engine stdout');";assert.ok(source.includes(marker));fs.writeFileSync(stub,source.replace(marker,marker+"\nif(control.retireId){const {retireEvidence}=await import("+JSON.stringify(moduleUrl)+");retireEvidence(root,[control.retireId],{confirm:true,approver:'SIMULATED',reason:'SIMULATED concurrent authorized retirement'});}\n"));
 put(f.root,'control.json',{retireId:old.receipt_id});const drifted=await run(f.root,'compile',f.config);assert.equal(drifted.ok,false);assert.equal(load(f.root).runs[drifted.run_id].status,'completed');assert.equal(core.receipt(f.root,load(f.root),drifted.receipt_id).report.checks.find(check=>check.id==='recovery-stability').result,'failed');
 put(f.root,'control.json',{});const retry=await run(f.root,'compile',f.config,{supersedes:[drifted.receipt_id]});assert.equal(retry.ok,true,JSON.stringify(retry));assert.equal(core.activeFailures(f.root,load(f.root)).length,0);
});

test('hardening D03 changed completed-task inputs invalidate milestone and defect consumption',()=>{
 const f=fixture(),input='production/vision-input.txt',checks=['player','core-loop','scope','risks'];put(f.root,input,'SIMULATED A');
 const task={id:'vision',stage:'concept',priority:1,status:'ready',owner:'SIMULATED',outcome:'SIMULATED review current inputs',dependencies:[],inputs:[input],allowed_paths:['design'],verification:{kind:'vision',checks},stop_condition:'SIMULATED inputs reviewed'};
 core.setTasks(f.root,[task],load(f.root).revision);core.setDefects(f.root,[{id:'vision-input-bug',severity:'critical',description:'SIMULATED wrong input interpretation',verification:{kind:'vision',checks:['player']}}],load(f.root).revision);
 const proof=observation(f,'vision',checks,{context:{task_id:'vision'}});core.finishTask(f.root,'vision',[proof.receipt_id]);
 put(f.root,input,'SIMULATED B');assert.throws(()=>core.resolveDefect(f.root,'vision-input-bug',proof.receipt_id),/fresh/);assert.equal(core.gateCheck(f.root,'concept').ok,false);
 put(f.root,input,'SIMULATED A');core.resolveDefect(f.root,'vision-input-bug',proof.receipt_id);assert.equal(core.gateCheck(f.root,'concept').ok,true);
 fs.unlinkSync(path.join(f.root,input));assert.equal(core.gateCheck(f.root,'concept').ok,false);put(f.root,input,'SIMULATED A');assert.equal(core.gateCheck(f.root,'concept').ok,true);
 put(f.root,input,'SIMULATED B');core.setTasks(f.root,[...load(f.root).tasks,{...task,id:'vision-followup'}],load(f.root).revision);const followup=observation(f,'vision',checks,{context:{task_id:'vision-followup'}});core.finishTask(f.root,'vision-followup',[followup.receipt_id]);assert.equal(core.gateCheck(f.root,'concept').ok,true);core.approveGate(f.root,'concept',approval);assert.equal(load(f.root).stage,'preproduction');
});

async function hardeningCompletedFixture(){
 const f=fixture();enableFullInputs(f);for(const stage of ['concept','preproduction','prototype']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 const built=await run(f.root,'package',f.config);core.selectCandidate(f.root,built.receipt_id);for(const stage of ['vertical-slice','production','alpha','beta']){await recordRequired(f,stage);core.approveGate(f.root,stage,{...approval,engineRoot:f.engine});}
 await shippingDelivery(f,{format:'directory'});await recordRequired(f,'release-candidate');core.approveGate(f.root,'release-candidate',{...approval,engineRoot:f.engine});await recordRequired(f,'ship-ready');core.approveGate(f.root,'ship-ready',{...approval,engineRoot:f.engine});core.beginLaunch(f.root,{...approval,engineRoot:f.engine});await recordRequired(f,'launch');core.approveGate(f.root,'launch',{...approval,engineRoot:f.engine});assert.equal(load(f.root).stage,'complete');return f;
}

test('hardening D04 completed releases preserve harmless retries and block replacement until reopening',async()=>{
 const f=await hardeningCompletedFixture(),original=load(f.root);assert.equal(core.nextAction(f.root,{engineRoot:f.engine}).action,'wait');assert.equal(core.selectCandidate(f.root,original.candidate).unchanged,true);assert.equal(selectDelivery(f.root,original.delivery).unchanged,true);
 const replacement=createDelivery(f.root,{engineRoot:f.engine,format:'directory'}),before=load(f.root),events=history(f.root);assert.throws(()=>selectDelivery(f.root,replacement.delivery_id),/Reopen/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);
 const other=await run(f.root,'package',f.config,{configuration:'Shipping'});assert.equal(other.ok,true);const candidateBefore=load(f.root);assert.throws(()=>core.selectCandidate(f.root,other.receipt_id),/Reopen/);assert.deepEqual(load(f.root),candidateBefore);
 const manifest=deliveryFacts(f.root,load(f.root)),file=path.join(f.root,manifest.source_folder,'Fixture.exe'),bytes=fs.readFileSync(file);fs.appendFileSync(file,'SIMULATED drift');assert.equal(core.nextAction(f.root).action,'repair-release-checks');fs.writeFileSync(file,bytes);
 core.reopen(f.root,'release-candidate',approval);assert.equal(selectDelivery(f.root,replacement.delivery_id).ok,true);assert.notEqual(core.nextAction(f.root,{engineRoot:f.engine}).action,'wait');
});

test('hardening D04 authorized retirement reopens completed recovery and legacy invalid completion cannot wait',()=>{
 const f=fixture(),proof=observation(f,'vision',['player','core-loop','scope','risks']);transaction(f.root,'SIMULATED legacy completion',{},s=>{s.stage='complete';});
 assert.equal(core.nextAction(f.root).action,'revalidate-earlier-gate');core.retireEvidence(f.root,[proof.receipt_id],approval);assert.equal(load(f.root).stage,'concept');assert.equal(Object.keys(load(f.root).approvals).length,0);assert.notEqual(core.nextAction(f.root).action,'wait');
});

test('hardening D04 completed signing-policy changes require reopening while exact retries stay harmless',()=>{
 const f=fixture(),p=plan();p.profile.signing=true;core.updatePlan(f.root,p,{...approval,revision:load(f.root).revision});const policy={entry_point:'Fixture.exe',files:['Fixture.exe'],expected_thumbprints:[thumb],timestamp_required:true};const configured=configureSigning(f.root,policy,approval);
 transaction(f.root,'SIMULATED terminal policy preflight',{},s=>{s.stage='complete';});assert.equal(configureSigning(f.root,policy,approval).policy_id,configured.policy_id);
 const before=load(f.root),events=history(f.root);assert.throws(()=>configureSigning(f.root,{...policy,timestamp_required:false},approval),/Reopen/);assert.deepEqual(load(f.root),before);assert.deepEqual(history(f.root),events);
 core.reopen(f.root,'release-candidate',approval);assert.equal(configureSigning(f.root,{...policy,timestamp_required:false},approval).ok,true);
});

function hardeningCollector(f,{shell='node',out}={}){
 const m=deliveryFacts(f.root,load(f.root)),installed=f.installation||(f.installation=installedCopy(f)),manifest=path.join(f.root,load(f.root).deliveries[m.id].path),artifactPath=path.join(f.root,m.artifact??m.directory),source=path.join(f.root,m.source_folder);
 const args=shell==='node'?[path.resolve('assets/unreal-project-template/tools/unreal/player-inventory.mjs'),'--manifest',manifest,'--artifact',artifactPath,'--install',installed.folder,'--source',source,'--entry-point','Fixture.exe','--environment-id','SIMULATED','--user-data','SIMULATED','--out',out]:['-NoProfile','-NonInteractive',...(shell==='powershell.exe'?['-ExecutionPolicy','Bypass']:[]),'-File',path.resolve('assets/unreal-project-template/tools/unreal/player-inventory.ps1'),'-Manifest',manifest,'-Artifact',artifactPath,'-Install',installed.folder,'-Source',source,'-EntryPoint','Fixture.exe','-EnvironmentId','SIMULATED','-UserData','SIMULATED','-Out',out];
 return spawnSync(shell==='node'?process.execPath:shell,args,{encoding:'utf8',timeout:30000});
}

test('hardening D08 portable report output accepts short paths and rejects linked parents',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});f.installation=installedCopy(f);const physical=fs.realpathSync.native(f.container);
 for(const [i,parent]of [f.container,physical].entries()){const output=path.join(parent,'report-'+i+'.json'),result=hardeningCollector(f,{out:output});assert.equal(result.status,0,result.stdout+result.stderr);assert.equal(JSON.parse(fs.readFileSync(output,'utf8')).type,'unreal-installation');assert.notEqual(hardeningCollector(f,{out:output}).status,0);}
 const alias=path.join(f.container,'ReportAlias');fs.symlinkSync(physical,alias,'junction');try{const output=path.join(alias,'linked-report.json');for(const shell of ['node','pwsh','powershell.exe'])assert.notEqual(hardeningCollector(f,{shell,out:output}).status,0);assert.equal(fs.existsSync(path.join(physical,'linked-report.json')),false);}finally{fs.unlinkSync(alias);}
});

test('hardening D10 portable collectors refuse alternate streams on supported Windows runtimes',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});f.installation=installedCopy(f);const physical=fs.realpathSync.native(f.container),base=put(physical,'inventory.txt','SIMULATED original base');
 for(const [i,shell]of ['node','pwsh','powershell.exe'].entries()){const output=base+':stream-'+i,result=hardeningCollector(f,{shell,out:output});assert.notEqual(result.status,0,result.stdout+result.stderr);assert.equal(fs.existsSync(output),false);assert.equal(fs.readFileSync(base,'utf8'),'SIMULATED original base');const good=hardeningCollector(f,{shell,out:path.join(physical,'normal-'+i+'.json')});assert.equal(good.status,0,good.stdout+good.stderr);}
});

test('hardening D12 portable report writes cannot change any inspected payload',async()=>{
 const f=fixture();await shippingDelivery(f,{format:'directory'});f.installation=installedCopy(f);const m=deliveryFacts(f.root,load(f.root));
 for(const shell of ['node','pwsh','powershell.exe'])for(const folder of [f.installation.folder,path.join(f.root,m.source_folder),path.join(f.root,m.directory)]){const output=path.join(fs.realpathSync.native(folder),'inventory.json'),result=hardeningCollector(f,{shell,out:output});assert.notEqual(result.status,0,result.stdout+result.stderr);assert.equal(fs.existsSync(output),false);}
 assert.equal(validateInstallation(f.root,load(f.root),f.installation.installation),true);assert.equal(core.currentCandidate(f.root,load(f.root)).id,m.build_id);
});

test('hardening D11 Unreal entry points return one structured error for inherited and unknown commands',()=>{
 const f=fixture();for(const module of ['studio','signing','delivery'])for(const command of ['toString','constructor','__proto__','SIMULATED-unknown']){const result=spawnSync(process.execPath,[path.resolve('assets/unreal-project-template/tools/unreal/'+module+'.mjs'),command,'--project',f.root],{encoding:'utf8'});assert.equal(result.status,1,result.stdout+result.stderr);assert.equal(JSON.parse(result.stdout).ok,false);}
 const result=spawnSync(process.execPath,[path.resolve('assets/unreal-project-template/tools/unreal/studio.mjs'),'status','--project',f.root],{encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);assert.equal(JSON.parse(result.stdout).engine,'Unreal');
});
