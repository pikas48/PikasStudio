// Template regression tests. All builds, tools and observations are SIMULATED;
// passing this suite is never evidence that a Unity game ran or shipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import {main} from '../assets/unity-project-template/tools/studio/studio.mjs';
import {read,sourceIdentity,newReceipt,validateReceipt,validateState,evaluateGate,requirements,hash} from '../assets/unity-project-template/tools/studio/lib.mjs';
import {createPackage,inspectInstallation} from '../assets/unity-project-template/tools/studio/delivery-tools.mjs';
import {publicationAuthorization,publicationIdentity,supportRelease} from '../assets/unity-project-template/tools/studio/delivery.mjs';
import {exclusive,unresolvedFailures,unresolvedStageFailures,recoveryRechecks} from '../assets/unity-project-template/tools/studio/lib.mjs';
import {observationKinds,executionKinds} from '../assets/unity-project-template/tools/studio/evidence.mjs';
import {buildPlan,definitionHash,captureRequirements,storyAcceptance,hardwareDefinition,hardwareCheck,languageDefinition} from '../assets/unity-project-template/tools/studio/requirements.mjs';
import {captureOwnership} from '../assets/unity-project-template/tools/studio/ownership.mjs';
import {prepareSignedCopy,sealSignedCopy,verifySignedBuild,sameSigningPayload} from '../assets/unity-project-template/tools/studio/signing.mjs';
const packageRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const template=path.join(packageRoot,'assets/unity-project-template');
const roots=[];
const target='StandaloneWindows64';
const now=()=>new Date().toISOString();
const put=(root,rel,value)=>{const f=path.join(root,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value,null,2));return rel;};
const state=root=>read(path.join(root,'production/studio-state.json'));
const cli=(root,...args)=>main([...args,'--project',root]);
function saveFixture(root){put(root,'production/save-contract.json',{schema_version:1,enabled:true,current_version:1,backup_policy:'SIMULATED keep previous generation',migration_policy:'SIMULATED migrate supported saves',corruption_recovery:'SIMULATED offer backup recovery',fixtures:[]});}
function hardwareFixture(root,{separate=false}={}){
 const configuration={os:'SIMULATED Windows 11 x64',cpu:'SIMULATED CPU',gpu:'SIMULATED GPU',memory_gb:8,graphics_api:'SIMULATED Direct3D 11',resolution:'SIMULATED 1280x720',graphics_settings:'SIMULATED low',storage:'SIMULATED SSD with sufficient free space',input_devices:['keyboard-mouse']};
 const minimum={id:'minimum-pc',target,roles:separate?['minimum']:['minimum','recommended'],configuration,acceptance:'SIMULATED usable representative loop within the agreed limits'};
 const profiles=separate?[minimum,{...minimum,id:'recommended-pc',roles:['recommended'],configuration:{...configuration,gpu:'SIMULATED recommended GPU',memory_gb:16,graphics_settings:'SIMULATED high'}}]:[minimum];
 put(root,'production/hardware-matrix.json',{schema_version:1,profiles});return profiles;
}
function waiveBug(root,bug,gate){return cli(root,'waive','--gate',gate,'--criterion','defect:'+bug.id,'--scope',bug.target,'--review-at',new Date(Date.now()+86400000).toISOString(),'--approver','SIMULATED','--reason','SIMULATED accepted exact known issue and workaround','--confirm-user-approval');}
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'codex-studio-test-'));roots.push(root);fs.cpSync(template,root,{recursive:true});
 put(root,'Packages/manifest.json',{dependencies:{'com.unity.test-framework':'fixture-only'}});
 put(root,'production/asset-ledger.json',{schema_version:1,entries:[],package_exclusions:[{package_id:'com.unity.test-framework',package_reference:'fixture-only',reason:'SIMULATED Editor test runner; not player content',reviewer:'SIMULATED'}]});
 put(root,'ProjectSettings/ProjectVersion.txt','m_EditorVersion: 6000.fixture\n');
 const s=state(root);s.project={name:'SIMULATED TEST GAME',engine:'Unity',engine_version:'6000.fixture'};
 s.profile={configured:true,dimension:'2d',render_pipeline:'urp',platforms:[target],storefronts:['direct'],input_devices:['keyboard-mouse'],online:false,saves:false,languages:['en'],commercial_model:'free',telemetry:false,signing:false,live_service:false};
 s.scope.must_have=['core-loop'];s.budgets={frame_time_ms:20,memory_mb:512,build_size_mb:512,loading_seconds:10};put(root,'production/studio-state.json',s);
 hardwareFixture(root);
 put(root,'production/engine-setup.json',{checked_at:now(),editor_version:s.project.engine_version,cli:{status:'missing',latest_status:'unknown'},pipeline:{status:'missing',latest_status:'unknown'},mcp:{status:'missing',latest_status:'unknown'},selected_path:'batch',user_choice:'SIMULATED fixture'});
 put(root,'production/build-targets.json',{targets:[{target,configuration:'release',scripting_backend:'Mono',architecture:'x64',output:'Builds/fixture/Game.exe',scenes:['Assets/_Game/Main.unity'],verification:'SIMULATED fixture'}]});
 put(root,'production/traceability.json',{items:[{feature_id:'core-loop',player_acceptance:['SIMULATED player completes the core loop'],stories:[],acceptance:[],playtests:[],builds:[],gates:['production','alpha']}]});
 put(root,'production/content-inventory.json',{entries:[{id:'core-content',required:true,status:'incomplete',paths:['Assets/_Game/Runtime/CodexGameStudio.Runtime.asmdef'],acceptance:[]}]});
 return root;
}
function build(root,{configuration='release',bytes=Buffer.from('MZ SIMULATED NOT A REAL PLAYER'),extras={},reportPatch={}}={}){
 const source_hash=sourceIdentity(root),output=put(root,'Builds/fixture-'+cryptoId()+'/Game.exe',bytes);
 const files=[output,...Object.entries(extras).map(([name,content])=>put(root,path.posix.dirname(output)+'/'+name,content))];
 const recipe=buildPlan(root,target);
 const report=put(root,'production/runs/'+cryptoId()+'/build.json',{schema_version:1,type:'build',target,source_hash,result:'Succeeded',errors:0,configuration,editor_version:'6000.fixture',scripting_backend:recipe.plan.scripting_backend,architecture:recipe.plan.architecture,build_plan_hash:recipe.build_plan_hash,scenes:['Assets/_Game/Main.unity'],asset_dependencies:[],plugin_dependencies:[],output,files,build_started_at:now(),built_at:now(),...reportPatch});
 return newReceipt(root,{kind:'build',target,owner:'SIMULATED fixture',method:'automated',status:'completed',result:'passed',artifacts:[report,...files],inputs:['Packages/manifest.json'],source_hash,details:{report},notes:'SIMULATED test, not a real Unity build'});
}
let serial=0;const cryptoId=()=>String(++serial);
function evidence(root,kind,{buildReceipt=null,xml=null,patch={},result='passed',supersedes=[],mutatePackage=null,extraArtifacts=[],method:methodOverride=null,channel='direct',targetOverride=null}={}){
 const execution=executionKinds.includes(kind),built=buildReceipt;
 const receiptTarget=targetOverride||(built&&kind!=='prototype-playtest'?target:'project');
 const source_hash=execution?sourceIdentity(root):null;
 const report={schema_version:1,type:kind,target:receiptTarget,source_hash,build_id:built?.id||null,covered_feature_ids:['core-loop'],covered_content_ids:['core-content']};
 const dir='production/runs/'+cryptoId(),reportPath=dir+'/report.json',artifacts=[reportPath];
 const inputs=['Packages/manifest.json'];
 if(kind==='asset-audit'&&result==='passed'){
  const snapshot=captureOwnership(root,state(root),built.id),snapshotPath=put(root,dir+'/ownership.json',snapshot);artifacts.push(snapshotPath);inputs.push(snapshotPath);Object.assign(report,{ownership_snapshot:snapshotPath,ownership_hash:snapshot.ownership_hash});
 }
 if(execution){
  const snapshotPath=dir+'/requirements.json',snapshot=captureRequirements(root,state(root),kind,{...report,...patch});
  put(root,snapshotPath,snapshot);artifacts.push(snapshotPath);inputs.push(snapshotPath);
  Object.assign(report,{requirements_snapshot:snapshotPath,requirements_hash:snapshot.requirements_hash,started_at:now()});
 }
 let method='review';
 if(kind==='automated-tests'||kind.startsWith('tests-')){
  method='automated';report.modes=[];report.coverage=[];
  for(const mode of kind==='automated-tests'?['editmode','playmode']:[kind.slice(6)]){
   const relative=put(root,dir+'/'+mode+'.xml',xml||'<test-run total="1" passed="1" failed="0" result="Passed"><test-case name="SIMULATED" result="Passed" /></test-run>');artifacts.push(relative);report.modes.push({mode,xml:relative});report.coverage.push({mode,test_case:'SIMULATED',feature_ids:['core-loop'],content_ids:['core-content'],defect_ids:[]});
  }
 }else if(kind==='performance'){
  method='automated';const measurement=put(root,dir+'/measurements.json',{SIMULATED:true});artifacts.push(measurement);
  Object.assign(report,{runtime:'player',scenario:'SIMULATED representative loop',hardware:'SIMULATED fixture',measurements:[measurement],metrics:{frame_time_p95_ms:10,memory_peak_mb:100,build_size_mb:1,startup_seconds:1},budgets:state(root).budgets});
 }else if(observationKinds.includes(kind)){
  method='observed';const log=put(root,dir+'/observations.txt','SIMULATED expected observations for validator test only');artifacts.push(log);
  const required=read(path.join(root,'production/quality-scenarios.json')).scenarios.filter(s=>s.applies_to?.includes(kind)).map(s=>s.id);
  Object.assign(report,{runtime:'player',observer:'SIMULATED fixture observer',observed_at:now(),environment:'SIMULATED fixture',scenarios:(required.length?required:['fixture']).map(id=>({id,expected:'SIMULATED',observed:'SIMULATED',result:'passed'})),logs:[log]});
  if(kind==='hardware')report.hardware_results=hardwareDefinition(root,state(root)).profiles.map(profile=>({profile_id:profile.id,configuration:profile.configuration,scenarios:structuredClone(report.scenarios),logs:[log]}));
  if(kind==='localization')report.language_results=languageDefinition(state(root)).map(language=>({language,scenarios:structuredClone(report.scenarios),logs:[log]}));
  if(kind==='player-journey')report.human_feedback={clarity:'SIMULATED clear',enjoyment:'SIMULATED feedback, not real enjoyment',completeness:'SIMULATED launch-to-ending-to-exit',blocking_issues:[],followups:[]};
  if(kind==='signing'){
   const buildReport=read(path.join(root,built.details.report)),signature=put(root,dir+'/signature.json',{schema_version:1,type:'windows-authenticode',SIMULATED:true,path:path.join(root,buildReport.output),relative_path:buildReport.output,file_sha256:hash(path.join(root,buildReport.output)),checked_at:now(),tool:'Get-AuthenticodeSignature',status:'Valid',signature_type:'Authenticode',signer_thumbprint:'a'.repeat(40),timestamped:true});artifacts.push(signature);report.signature_reports=[signature];report.runtime='tool';
  }
  if(kind==='package-verification'||kind==='distribution-verification'){
   const packaged=createPackage(root,{id:built.id,out:'Builds/delivery-'+cryptoId()});
   const buildReport=read(path.join(root,built.details.report));
   const manifest=read(path.join(root,packaged.package_manifest)),inventoryPath=put(root,dir+'/installed-inventory.json',{schema_version:1,type:'windows-installation',root:'C:\\SIMULATED-install\\'+dir.replaceAll('/','-'),physical_root:'C:\\SIMULATED-install\\'+dir.replaceAll('/','-'),candidate_physical_root:fs.realpathSync.native(path.join(root,path.posix.dirname(buildReport.output))),files:manifest.files});
   const installation={root:'C:\\SIMULATED-install\\'+dir.replaceAll('/','-'),launched_executable:'C:\\SIMULATED-install\\'+dir.replaceAll('/','-')+'\\Game.exe',user_data_identity:'SIMULATED isolated user',inventory:inventoryPath};
   Object.assign(report,{clean_install:true,fresh_user_data:true,...packaged,installation});artifacts.push(...packaged.artifacts,inventoryPath);
   if(mutatePackage){mutatePackage(root,report);report.tested_sha256=hash(path.join(root,report.tested_artifact));}
   if(kind==='distribution-verification'){
    const delivered_at=now(),receipt=put(root,dir+'/download-receipt.json',{schema_version:1,type:'customer-delivery',SIMULATED:true,channel,build_id:built.id,release_id:built.id,download_identity:'SIMULATED customer download',downloaded_at:delivered_at,downloaded_sha256:report.tested_sha256});artifacts.push(receipt);
    report.delivery={channel,release_id:built.id,download_identity:'SIMULATED customer download',delivered_at,receipt};report.observed_at=now();
   }
  }
 }else {
  Object.assign(report,{reviewer:'SIMULATED reviewer',reviewed_at:now(),checks:[{id:'fixture',finding:'SIMULATED test only',result:'passed'}]});
  if(kind==='support-review')Object.assign(report,{release:supportRelease(state(root)),period_started_at:now(),period_ended_at:now(),reviewed_at:now()});
 }
 if(execution){report.finished_at=now();if(observationKinds.includes(kind))report.observed_at=now();}
 artifacts.push(...extraArtifacts);Object.assign(report,patch);put(root,reportPath,report);
 return newReceipt(root,{kind,target:receiptTarget,owner:'SIMULATED fixture',method:methodOverride||method,status:'completed',result,supersedes,artifacts,inputs,build_id:built?.id||null,source_hash,details:{report:reportPath},notes:'SIMULATED test only'});
}
function links(root,built,tests,journey,{storyText='SIMULATED story'}={}){
 const story=put(root,'production/stories/core.md',storyText);
 put(root,'production/traceability.json',{items:[{feature_id:'core-loop',player_acceptance:['SIMULATED player completes the core loop'],stories:[story],acceptance:[tests.id],playtests:[journey.id],builds:[built.id],gates:['production','alpha']}]});
 put(root,'production/content-inventory.json',{entries:[{id:'core-content',required:true,status:'complete',paths:['Assets/_Game/Runtime/CodexGameStudio.Runtime.asmdef'],acceptance:[journey.id]}]});
}
function approve(root,gate){return cli(root,'advance','--gate',gate,'--approver','SIMULATED','--reason','Fixture test authorization','--confirm-user-approval');}
test.after(()=>{for(const root of roots){assert.ok(root.startsWith(path.join(os.tmpdir(),'codex-studio-test-')));fs.rmSync(root,{recursive:true,force:true});}});
test('untouched template is valid but cannot pass concept',()=>{assert.deepEqual(validateState(template,state(template)),[]);assert.ok(evaluateGate(template,state(template),'concept').errors.length);});
test('generic document and null fingerprint cannot certify a build',()=>{
 const root=fixture();assert.throws(()=>build(root,{bytes:Buffer.from('ordinary document')}),/unexpected file format/);
 const built=build(root);const changed={...built,source_hash:null};assert.ok(validateReceipt(root,changed,{fresh:true}).some(e=>e.includes('fingerprint')));
});
test('tests reject zero counts, failed XML, missing Play Mode and wrong source',()=>{
 const root=fixture(),built=build(root);
 for(const xml of ['<test-run total="0" passed="0" failed="0" result="Passed"></test-run>','<test-run total="1" passed="0" failed="1" result="Failed"><test-case result="Failed" /></test-run>'])assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:built,xml}),/NUnit/);
 const r=evidence(root,'automated-tests',{buildReceipt:built});assert.deepEqual(validateReceipt(root,r,{fresh:true}),[]);
 put(root,'Assets/_Game/change.cs','// SIMULATED source change');assert.ok(validateReceipt(root,r,{fresh:true}).some(e=>e.includes('stale')));
});
test('modified registered receipt is detected',()=>{
 const root=fixture(),r=build(root);put(root,'production/evidence/'+r.id+'.json',{...r,owner:'altered'});assert.ok(validateState(root,state(root)).some(e=>e.includes('modified')));
});
test('empty completion links and unresolved placeholders are rejected',()=>{
 const root=fixture();assert.equal(cli(root,'trace-check','--strict').ok,false);assert.equal(cli(root,'content-check','--strict').ok,false);
 put(root,'production/asset-ledger.json',{entries:[{id:'missing',status:'placeholder',license:'unknown',path:'Assets/not-real.png'}]});assert.equal(cli(root,'asset-check','--strict').ok,false);
});
test('foundation rejects mismatched saves and unset budgets',()=>{
 const root=fixture();assert.equal(cli(root,'foundation-check').ok,true);put(root,'production/save-contract.json',{enabled:true});assert.equal(cli(root,'foundation-check').ok,false);
});
test('player journey needs complete named scenarios',()=>{
 const root=fixture(),built=build(root);assert.throws(()=>evidence(root,'player-journey',{buildReceipt:built,patch:{scenarios:[{id:'fresh-user-smoke',expected:'boot',observed:'boot',result:'passed'}]}}),/missing required player scenario/);
});
test('measured performance must satisfy budgets',()=>{const root=fixture(),built=build(root);assert.throws(()=>evidence(root,'performance',{buildReceipt:built,patch:{metrics:{frame_time_p95_ms:99,memory_peak_mb:100,build_size_mb:1,startup_seconds:1}}}),/performance budget/);});
test('package observation cannot replace the actual installed candidate payload',()=>{
 const root=fixture(),built=build(root);assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,patch:{installation:{root:'C:\\SIMULATED',launched_executable:'C:\\SIMULATED\\Game.exe',user_data_identity:'fixture'}}}),/inventory|hashed artifact/);
});
function shippedFixture({channels=['direct'],journeyOptions={},stopGate='ship-ready',profilePatch={},buildOptions={},setup=null,storyText='SIMULATED story'}={}){
 const root=fixture(),configured=state(root);configured.profile.storefronts=channels;Object.assign(configured.profile,profilePatch);put(root,'production/studio-state.json',configured);if(configured.profile.saves)saveFixture(root);if(setup)setup(root);
 if(storyText!=='SIMULATED story'){const trace=read(path.join(root,'production/traceability.json'));trace.items[0].stories=[put(root,'production/stories/core.md',storyText)];put(root,'production/traceability.json',trace);}
 const built=build(root,buildOptions);cli(root,'candidate','--target',target,'--id',built.id);
 const tests=evidence(root,'automated-tests',{buildReceipt:built}),journey=evidence(root,'player-journey',{buildReceipt:built,...journeyOptions});links(root,built,tests,journey,{storyText});
 const added=new Set(['build','automated-tests','player-journey']);
 for(const gate of ['concept','preproduction','prototype','vertical-slice','production','alpha','beta','release-candidate','ship-ready']){
  for(const kind of requirements(state(root),gate))if(!added.has(kind)){evidence(root,kind,{buildReceipt:!['concept-brief','technical-plan','scope-estimate','prototype-decision'].includes(kind)?built:null});added.add(kind);}
  const check=cli(root,'gate-check','--gate',gate);assert.equal(check.ok,true,JSON.stringify(check));approve(root,gate);
  if(gate===stopGate)break;
 }
 return{root,built,tests,journey};
}
test('full simulated lifecycle stops shipment-ready, then publication and reopen retain history',()=>{
 const {root,built}=shippedFixture();
 assert.equal(state(root).stage,'shipment-ready');assert.equal(cli(root,'ready-check').ok,true);
 assert.throws(()=>cli(root,'begin-launch'),/authorization/);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','Simulated publication','--confirm-user-approval');
 evidence(root,'distribution-verification',{buildReceipt:built});approve(root,'launch');assert.equal(state(root).stage,'complete');
 cli(root,'reopen','--gate','prototype','--approver','SIMULATED','--reason','Retest hypothesis','--confirm-user-approval');
 assert.equal(state(root).stage,'prototype');assert.equal(state(root).gate_history.length,1);assert.equal(state(root).gates['ship-ready'].status,'pending');assert.deepEqual(state(root).candidate_builds,{});
});
test('release gates reject development candidates',()=>{
 const root=fixture(),plan=read(path.join(root,'production/build-targets.json'));plan.targets[0].configuration='development';put(root,'production/build-targets.json',plan);
 const built=build(root,{configuration:'development'});cli(root,'candidate','--target',target,'--id',built.id);evidence(root,'hardware',{buildReceipt:built});assert.ok(evaluateGate(root,state(root),'beta').errors.some(e=>e.includes('release configuration')));
});
test('scope updates require decision ID and revision checks',()=>{
 const root=fixture();const decision=cli(root,'record-decision','--kind','scope','--gate','concept','--reason','Fixture scope','--approver','SIMULATED');
 const candidate=state(root);candidate.scope.should_have=['extra'];put(root,'production/pending.json',candidate);
 assert.throws(()=>cli(root,'update-state','--file','production/pending.json','--revision',String(candidate.revision)),/scope-decision/);
 cli(root,'update-state','--file','production/pending.json','--revision',String(candidate.revision),'--scope-decision',decision.id);assert.deepEqual(state(root).scope.should_have,['extra']);
});
test('v2 migration preserves original and resets unverified gates',()=>{
 const root=fixture(),original=state(root);original.schema_version=2;put(root,'production/studio-state.json',original);
 const result=cli(root,'migrate','--confirm');assert.deepEqual(read(path.join(root,result.backup)),original);assert.equal(state(root).schema_version,3);assert.equal(state(root).profile.configured,false);assert.deepEqual(state(root).evidence,[]);assert.equal(state(root).stage,'concept');
});
const pwsh=process.platform==='win32'?'pwsh.exe':'pwsh';
const shellAvailable=spawnSync(pwsh,['-NoProfile','-Command','$PSVersionTable.PSVersion.Major']).status===0;
test('C# build helper compiles against mock API-shape stubs (not Unity)',{skip:!shellAvailable},()=>{
 const output=execFileSync(pwsh,['-NoProfile','-File',path.join(packageRoot,'scripts/fixtures/compile-build-helper.ps1'),'-SourcePath',path.join(template,'Assets/Editor/StudioBuild.cs')],{encoding:'utf8'});assert.match(output,/check passed/);
});
test('all Windows hook commands run from a nested path with spaces and without Git',{skip:!shellAvailable},()=>{
 const root=fixture(),nested=path.join(root,'Assets','nested space');fs.mkdirSync(nested);
 const doc=read(path.join(root,'.codex/hooks.json'));
 for(const groups of Object.values(doc.hooks))for(const group of groups)for(const hook of group.hooks){
  const result=spawnSync(pwsh,['-NoProfile','-Command',hook.commandWindows],{cwd:nested,input:JSON.stringify({cwd:nested,hook_event_name:'SessionStart'}),encoding:'utf8'});assert.equal(result.status,0,result.stderr);
 }
});
test('installer dry run is inert and update preserves owned files',{skip:!shellAvailable},()=>{
 const root=fixture();fs.rmSync(path.join(root,'tools/studio/install-manifest.json'),{force:true});
 const script=path.join(packageRoot,'scripts/install-unity-project.ps1');
 const before=fs.readdirSync(root);execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-InstallSkills','-DryRun']);assert.deepEqual(fs.readdirSync(root),before);
 execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-InstallSkills']);
 put(root,'design/game-vision.md','USER OWNED');const original=fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8');
 execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-Mode','Update']);assert.equal(fs.readFileSync(path.join(root,'design/game-vision.md'),'utf8'),'USER OWNED');assert.equal(fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8'),original);
 assert.ok(fs.existsSync(path.join(root,'.agents/skills/game-studio/SKILL.md')));
 assert.equal(read(path.join(root,'tools/studio/install-manifest.json')).version,read(path.join(packageRoot,'.codex-plugin/plugin.json')).version);
});
test('CLI parses complete JSON and rejects failure/wrong-project connections',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/check-cli.ps1'),mock=path.join(packageRoot,'scripts/fixtures/mock-cli.ps1');
 const check=env=>JSON.parse(execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityCliPath',mock],{encoding:'utf8',env:{...process.env,...env}}));
 const result=check({});assert.equal(result.cli_version,'1.2.3');assert.equal(result.latest_version,'1.2.4');assert.equal(result.editor_connected,true);
 assert.equal(check({STUDIO_MOCK_CLI_FAILURE:'1'}).editor_connected,false);assert.equal(check({STUDIO_MOCK_WRONG_PROJECT:'1'}).editor_connected,false);
});
test('integration discovery with no tools never claims a connection/latest',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/check-integrations.ps1');
 const result=JSON.parse(execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityCliPath',path.join(root,'not-installed'),'-SkipOnline'],{encoding:'utf8'}));
 assert.equal(result.cli.cli_available,false);assert.equal(result.cli.latest_status,'unknown');assert.equal(result.mcp.connection,'unverified-use-Codex-session-handshake');
});
test('batch verification imports before snapshot and binds both test modes to its candidate',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/verify-project.ps1'),mock=path.join(packageRoot,'scripts/fixtures/mock-editor.ps1');
 const result=JSON.parse(execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityPath',mock],{encoding:'utf8'}));
 assert.equal(result.shipment_ready,false);assert.ok(result.build_id);const current=state(root);assert.equal(current.candidate_builds[target],result.build_id);
 const tests=read(path.join(root,'production/evidence/'+result.tests_id+'.json'));assert.equal(tests.build_id,result.build_id);assert.equal(tests.target,target);assert.deepEqual(validateReceipt(root,tests,{fresh:true}),[]);
 assert.ok(read(path.join(root,tests.details.report)).modes.length===2);
});
test('batch verification rejects empty test suites and keeps a failed receipt',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/verify-project.ps1'),mock=path.join(packageRoot,'scripts/fixtures/mock-editor.ps1');
 const result=spawnSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityPath',mock],{encoding:'utf8',env:{...process.env,STUDIO_MOCK_ZERO_TESTS:'1'}});
 assert.notEqual(result.status,0);assert.ok(state(root).evidence.map(id=>read(path.join(root,'production/evidence/'+id+'.json'))).some(r=>r.kind==='automated-tests'&&r.result==='failed'));
});

test('XML is parsed completely and contradictory case counts cannot pass',()=>{
 const root=fixture(),built=build(root);
 for(const xml of ['<test-run total="1" passed="1" failed="0" result="Passed"><test-case result="Passed" />','<test-run total="1" passed="1" failed="0" result="Passed"><test-case name="SIMULATED" result="Failed" /></test-run>','<!DOCTYPE test-run [<!ENTITY bad SYSTEM "file:///not-read">]><test-run total="1" passed="1" failed="0" result="Passed"><test-case name="SIMULATED" result="Passed" /></test-run>'])assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:built,xml}),/NUnit/);
});
test('coverage rejects strings, unmapped IDs, missing cases and wrong modes',()=>{
 const root=fixture(),built=build(root);
 assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:built,patch:{covered_feature_ids:'prefix core-loop suffix'}}),/unique list|coverage map/);
 assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:built,patch:{coverage:[]}}),/coverage map/);
 assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:built,patch:{coverage:[{mode:'playmode',test_case:'DoesNotExist',feature_ids:['core-loop'],content_ids:['core-content']}]}}),/did not pass/);
 assert.throws(()=>evidence(root,'tests-editmode',{buildReceipt:built,patch:{coverage:[{mode:'playmode',test_case:'SIMULATED',feature_ids:['core-loop'],content_ids:['core-content']}]}}),/mode is not part/);
});
test('a later failure blocks readiness until explicit matching recheck',()=>{
 const {root,built}=shippedFixture();assert.equal(cli(root,'ready-check').ok,true);
 const failed=evidence(root,'regression',{buildReceipt:built,result:'failed',patch:{scenarios:[{id:'fixture-failure',expected:'works',observed:'SIMULATED failure',result:'failed'}]}});
 assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'next').kind,'failed-check');
 assert.throws(()=>evidence(root,'regression',{buildReceipt:built,supersedes:[failed.id]}),/failed scenario has not been rechecked/);
 const required=read(path.join(root,'production/quality-scenarios.json')).scenarios.filter(item=>item.required!==false&&item.applies_to?.includes('regression')).map(item=>({id:item.id,expected:'SIMULATED planned regression',observed:'SIMULATED verified',result:'passed'}));
 evidence(root,'regression',{buildReceipt:built,supersedes:[failed.id],patch:{scenarios:[...required,{id:'fixture-failure',expected:'works',observed:'SIMULATED recheck',result:'passed'}]}});
 assert.equal(cli(root,'ready-check').ok,true);assert.deepEqual(unresolvedFailures(root,state(root),target,built.id),[]);
 assert.ok(state(root).evidence.includes(failed.id));assert.equal(cli(root,'next').kind,'publication-choice');
});
test('candidate replacement resets final approvals and old failures do not certify its checks',()=>{
 const {root,built}=shippedFixture();evidence(root,'regression',{buildReceipt:built,result:'blocked'});
 const replacement=build(root);cli(root,'candidate','--target',target,'--id',replacement.id);
 assert.equal(state(root).stage,'release-candidate');assert.equal(state(root).gates['release-candidate'].status,'pending');assert.equal(state(root).gates['ship-ready'].status,'pending');assert.equal(cli(root,'ready-check').ok,false);
 assert.deepEqual(unresolvedFailures(root,state(root),target,replacement.id),[]);
});
test('invalid ZIP and unrelated contents fail despite a matching installed inventory',()=>{
 const root=fixture(),built=build(root,{extras:{'UnityPlayer.dll':'SIMULATED DLL','Game_Data/data.bin':'SIMULATED data'}});
 assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,mutatePackage:(r,report)=>put(r,report.tested_artifact,Buffer.from([80,75,3,4,0,0,0,0]))}),/actual archive|cannot verify/);
 const other=build(root,{bytes:Buffer.from('MZ UNRELATED SIMULATED player')});
 const unrelated=createPackage(root,{id:other.id,out:'Builds/unrelated-'+cryptoId()});
 assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,mutatePackage:(r,report)=>fs.copyFileSync(path.join(r,unrelated.tested_artifact),path.join(r,report.tested_artifact))}),/actual archive.*differs/);
 const valid=evidence(root,'package-verification',{buildReceipt:built});assert.deepEqual(validateReceipt(root,valid,{fresh:true}),[]);
});
test('directory delivery inspects its actual contents and separate installation inventory',()=>{
 const root=fixture(),built=build(root,{extras:{'UnityPlayer.dll':'SIMULATED DLL','Game_Data/data.bin':'SIMULATED data'}});
 const packaged=createPackage(root,{id:built.id,format:'directory',out:'Builds/directory-'+cryptoId()}),manifest=read(path.join(root,packaged.package_manifest));
 const install=fs.mkdtempSync(path.join(os.tmpdir(),'codex-studio-test-'));roots.push(install);
 fs.cpSync(path.join(root,manifest.directory),install,{recursive:true});
 const installed=inspectInstallation(root,{id:built.id,install,userData:'SIMULATED isolated profile'});
 const receipt=evidence(root,'package-verification',{buildReceipt:built,patch:{...packaged,installation:installed.installation},extraArtifacts:[...packaged.artifacts,...installed.artifacts]});
 // New artifacts must be registered in a spec, not silently added to an old receipt.
 assert.deepEqual(validateReceipt(root,receipt,{fresh:true}),[]);
 put(root,manifest.directory+'/Game_Data/data.bin','SIMULATED changed installed payload');
 assert.ok(validateReceipt(root,receipt,{fresh:true}).some(error=>error.includes('actual directory')));
});
test('all potential runtime payload extensions and locked packages need ownership coverage',()=>{
 const root=fixture();assert.equal(cli(root,'asset-check','--strict').ok,true);
 const binary=put(root,'Assets/StreamingAssets/Editor/custom.bin','SIMULATED payload'),native=put(root,'Assets/Plugins/example.dll','SIMULATED plugin');
 assert.equal(cli(root,'asset-check','--strict').ok,false);
 const license=put(root,'production/licenses/owned.txt','SIMULATED ownership only');
 const ledger=read(path.join(root,'production/asset-ledger.json'));ledger.entries=[{id:'owned-streaming',status:'admitted',route:'authored',source:'SIMULATED',path:'Assets/StreamingAssets',files:[{path:binary,sha256:hash(path.join(root,binary))}],license:'SIMULATED owned',license_file:license,license_sha256:hash(path.join(root,license)),reviewer:'SIMULATED',import_settings:{},dependencies:[]},{id:'owned-plugin',status:'admitted',route:'authored',source:'SIMULATED',path:native,sha256:hash(path.join(root,native)),license:'SIMULATED owned',license_file:license,license_sha256:hash(path.join(root,license)),reviewer:'SIMULATED',import_settings:{},dependencies:[]}];put(root,'production/asset-ledger.json',ledger);
 assert.equal(cli(root,'asset-check','--strict').ok,true);
 put(root,'Packages/packages-lock.json',{dependencies:{'com.example.runtime':{version:'1.0.0'}}});
 assert.equal(cli(root,'asset-check','--strict').ok,false);
 ledger.package_exclusions.push({package_id:'com.example.runtime',package_reference:'1.0.0',reason:'SIMULATED reviewed Editor-only package',reviewer:'SIMULATED'});put(root,'production/asset-ledger.json',ledger);assert.equal(cli(root,'asset-check','--strict').ok,true);
});
test('batch recovery retires multiple damaged receipts and cascaded rechecks with audit backup',()=>{
 const root=fixture(),a=build(root),b=build(root);
 const failed=evidence(root,'regression',{buildReceipt:a,result:'failed'}),rechecked=evidence(root,'regression',{buildReceipt:a,supersedes:[failed.id]});
 fs.unlinkSync(path.join(root,read(path.join(root,a.details.report)).output));fs.unlinkSync(path.join(root,read(path.join(root,b.details.report)).output));
 const plan=cli(root,'recovery-plan');assert.ok(plan.proposed_ids.includes(a.id)&&plan.proposed_ids.includes(b.id));
 assert.equal(cli(root,'next').kind,'recovery');
 assert.throws(()=>cli(root,'retire-evidence','--id',a.id,'--approver','SIMULATED','--reason','broken fixture','--confirm-user-approval'),/artifact/);
 const result=cli(root,'retire-evidence','--ids',a.id+','+b.id,'--approver','SIMULATED','--reason','broken fixture','--confirm-user-approval');
 assert.ok(result.retired.includes(failed.id)&&result.retired.includes(rechecked.id));assert.deepEqual(validateState(root,state(root)),[]);
 const backup=read(path.join(root,result.backup));assert.ok(backup.state.evidence.includes(a.id)&&backup.state.evidence.includes(b.id));assert.ok(fs.existsSync(path.join(root,'production/evidence/'+a.id+'.json')));
});
test('writer recovery refuses active writers, preserves backups and excludes simultaneous writers',()=>{
 const root=fixture();put(root,'production/.studio-write.lock',{pid:process.pid,at:now()});assert.throws(()=>cli(root,'recover-write-lock','--reason','SIMULATED','--confirm-user-approval'),/still alive/);
 put(root,'production/.studio-write.lock',{pid:2147483647,at:now()});const result=cli(root,'recover-write-lock','--reason','SIMULATED dead process','--confirm-user-approval');assert.equal(result.recovered,true);assert.ok(fs.existsSync(path.join(root,result.backup)));
 put(root,'production/.studio-recovery.lock',{pid:process.pid,at:now()});assert.throws(()=>exclusive(root,()=>{}),/recovery is in progress/);
});
test('next follows current tasks and dependencies, blockers, and completed-stage boundaries',()=>{
 const root=fixture(),task=(id,depends_on,status='todo')=>({id,stage:'concept',status,depends_on,next:'SIMULATED '+id,inputs:['idea'],output:'SIMULATED outcome',verification:'SIMULATED check',stop_condition:'Needs scope choice'});
 put(root,'production/work-queue.json',{schema_version:1,items:[task('finish-loop',['decide-loop']),task('decide-loop',[])]});assert.equal(cli(root,'next').task_id,'decide-loop');
 put(root,'production/work-queue.json',{schema_version:1,items:[task('finish-loop',['decide-loop']),task('decide-loop',[],'done')]});assert.equal(cli(root,'next').task_id,'finish-loop');
 const s=state(root);s.blockers=['SIMULATED missing input'];put(root,'production/studio-state.json',s);assert.equal(cli(root,'next').kind,'blocker');
 const shipped=shippedFixture();cli(shipped.root,'begin-launch','--approver','SIMULATED','--reason','Fixture publication','--confirm-user-approval');evidence(shipped.root,'distribution-verification',{buildReceipt:shipped.built});approve(shipped.root,'launch');
 assert.equal(cli(shipped.root,'next').kind,'complete');assert.equal(cli(shipped.root,'next').completed,true);
});
test('new required scenarios preserve history but invalidate fresh approvals',()=>{
 const {root,built,tests}=shippedFixture();const catalog=read(path.join(root,'production/quality-scenarios.json'));catalog.scenarios.push({id:'new-required-path',required:true,applies_to:['player-journey']});put(root,'production/quality-scenarios.json',catalog);
 assert.deepEqual(validateState(root,state(root)),[]);assert.equal(cli(root,'ready-check').ok,false);
 const renewed=evidence(root,'player-journey',{buildReceipt:built});assert.equal(cli(root,'ready-check').ok,false);links(root,built,tests,renewed);assert.equal(cli(root,'ready-check').ok,false);
 cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED approved extra check','--confirm-user-approval');
 for(const gate of ['production','alpha','beta','release-candidate','ship-ready'])approve(root,gate);
 assert.equal(cli(root,'ready-check').ok,true);
});
test('test helper emits actual coverage and refuses nonexistent mapped tests',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/verify-project.ps1'),mock=path.join(packageRoot,'scripts/fixtures/mock-editor.ps1');
 put(root,'production/defects.json',{items:[{id:'bug-001',severity:'minor',status:'fixed',owner:'SIMULATED',summary:'SIMULATED assertion fixture',target,found_build_id:'SIMULATED-earlier-build',reproduction:['SIMULATED exercise the asserted rule'],expected:'SIMULATED the rule holds'}]});
 put(root,'production/test-coverage.json',{schema_version:1,entries:[{mode:'playmode',test_case:'SIMULATED',feature_ids:['core-loop'],content_ids:[],defect_ids:['bug-001']}]});
 const result=JSON.parse(execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityPath',mock],{encoding:'utf8'})),r=read(path.join(root,'production/evidence/'+result.tests_id+'.json')),report=read(path.join(root,r.details.report));
 assert.deepEqual(report.covered_feature_ids,['core-loop']);assert.deepEqual(report.covered_defect_ids,['bug-001']);assert.equal(report.coverage[0].test_case,'SIMULATED');
 const planned=read(path.join(root,report.requirements_snapshot));assert.equal(planned.definitions.defects[0].id,'bug-001');assert.deepEqual(validateReceipt(root,r,{fresh:true}),[]);
 const defects=read(path.join(root,'production/defects.json'));defects.items[0].reproduction=['SIMULATED changed assertion path'];put(root,'production/defects.json',defects);assert.ok(validateReceipt(root,r,{fresh:true}).length);
 put(root,'production/test-coverage.json',{schema_version:1,entries:[{mode:'playmode',test_case:'SIMULATED',feature_ids:['core-loop']}]});
 const optional=JSON.parse(execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityPath',mock,'-SkipBuild','-BuildId',result.build_id],{encoding:'utf8'})),optionalReceipt=read(path.join(root,'production/evidence/'+optional.tests_id+'.json')),optionalReport=read(path.join(root,optionalReceipt.details.report));assert.deepEqual(optionalReport.covered_defect_ids,[]);assert.deepEqual(optionalReport.covered_content_ids,[]);assert.deepEqual(validateReceipt(root,optionalReceipt,{fresh:true}),[]);
 put(root,'production/test-coverage.json',{schema_version:1,entries:[{mode:'playmode',test_case:'DoesNotExist',feature_ids:['core-loop']}]});
 const failed=spawnSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityPath',mock,'-SkipBuild','-BuildId',result.build_id],{encoding:'utf8'});assert.notEqual(failed.status,0);
 assert.ok(unresolvedFailures(root,state(root),target,result.build_id).some(r=>r.kind==='automated-tests'));
});
test('defects remain blocked until explicit current-candidate bug verification',()=>{
 const root=fixture(),built=build(root);cli(root,'candidate','--target',target,'--id',built.id);
 const bug={id:'bug-001',severity:'critical',status:'fixed',owner:'SIMULATED',summary:'SIMULATED missing progress',reproduction:['SIMULATED complete the objective','SIMULATED restart'],expected:'SIMULATED progress retained',target,found_build_id:built.id,verification:null};
 put(root,'production/defects.json',{schema_version:1,items:[bug]});assert.equal(cli(root,'defect-check').ok,false);
 const unchecked=evidence(root,'regression',{buildReceipt:built});bug.status='verified';bug.verification=unchecked.id;put(root,'production/defects.json',{items:[bug]});assert.equal(cli(root,'defect-check').ok,false);
 const checked=evidence(root,'regression',{buildReceipt:built,patch:{covered_defect_ids:['bug-001']}});bug.verification=checked.id;put(root,'production/defects.json',{items:[bug]});assert.equal(cli(root,'defect-check').ok,true);
 const next=build(root);cli(root,'candidate','--target',target,'--id',next.id);assert.equal(cli(root,'defect-check').ok,false);
});
test('save and update scenarios apply only to profiles with saving, normal-user install is always required',()=>{
 const root=fixture(),s=state(root);s.profile.saves=true;put(root,'production/studio-state.json',s);saveFixture(root);const built=build(root);
 const journey=evidence(root,'player-journey',{buildReceipt:built});const report=read(path.join(root,journey.details.report));
 assert.throws(()=>evidence(root,'player-journey',{buildReceipt:built,patch:{scenarios:report.scenarios.filter(item=>item.id!=='user-data-save-recovery')}}),/user-data-save-recovery/);
 const install=evidence(root,'package-verification',{buildReceipt:built}),packageReport=read(path.join(root,install.details.report));
 assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,patch:{scenarios:packageReport.scenarios.filter(item=>item.id!=='standard-user-install')}}),/standard-user-install/);
 assert.throws(()=>evidence(root,'save-compatibility',{buildReceipt:built,patch:{scenarios:[{id:'fixture',expected:'SIMULATED',observed:'SIMULATED',result:'passed'}]}}),/update-save-compatibility/);
});
test('a recheck cannot clear a failure on a different candidate',()=>{
 const root=fixture(),built=build(root),failed=evidence(root,'regression',{buildReceipt:built,result:'failed'}),other=build(root);
 assert.throws(()=>evidence(root,'regression',{buildReceipt:other,supersedes:[failed.id]}),/same build\/source\/target/);
});
test('ZIP traversal and case-insensitive duplicate entries are rejected',{skip:!shellAvailable},()=>{
 const root=fixture(),built=build(root),script=path.join(packageRoot,'scripts/fixtures/make-unsafe-zip.ps1');
 for(const mode of ['traversal','duplicate']){
  const unsafe=path.join(root,'Builds','unsafe-'+cryptoId()+'.zip');execFileSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-Output',unsafe,'-Mode',mode]);
  assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,mutatePackage:(r,report)=>fs.copyFileSync(unsafe,path.join(r,report.tested_artifact))}),/Unsafe ZIP|Duplicate ZIP/);
 }
});
test('fresh player folders prevent stale companion files entering a new build',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/build-unity.ps1'),mock=path.join(packageRoot,'scripts/fixtures/mock-editor.ps1');
 put(root,'Builds/stale/old.dll','SIMULATED stale companion');
 const result=spawnSync(pwsh,['-NoProfile','-File',script,'-ProjectPath',root,'-UnityPath',mock,'-BuildTarget',target,'-OutputPath','Builds/stale/Game.exe'],{encoding:'utf8'});
 assert.notEqual(result.status,0);assert.match(result.stderr,/fresh player folder/);assert.equal(fs.existsSync(path.join(root,'Builds/stale/Game.exe')),false);
});

test('new failed asset, release and support reviews block an older passing release',()=>{
 const {root,built}=shippedFixture();
 for(const kind of ['asset-audit','release-readiness','support-plan']){
  const id='failed-'+kind,failed=evidence(root,kind,{buildReceipt:built,result:'failed',patch:{checks:[{id,finding:'SIMULATED discovered problem',result:'failed'}]}});
  assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'next').kind,'failed-check');
  assert.throws(()=>evidence(root,kind,{buildReceipt:built,supersedes:[failed.id]}),/failed review check has not been rechecked/);
  evidence(root,kind,{buildReceipt:built,supersedes:[failed.id],patch:{checks:[{id,finding:'SIMULATED verified repair',result:'passed'}]}});
  assert.equal(cli(root,'ready-check').ok,true);assert.ok(state(root).evidence.includes(failed.id));
 }
});
test('editing an existing scenario definition cannot reuse its old passing result',()=>{
 const {root,journey}=shippedFixture(),catalog=read(path.join(root,'production/quality-scenarios.json'));
 catalog.scenarios.find(item=>item.id==='start-core-loop').purpose='SIMULATED changed requirement: complete two different endings';put(root,'production/quality-scenarios.json',catalog);
 assert.deepEqual(validateState(root,state(root)),[]);assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'next').kind,'requirements-choice');
 assert.ok(validateReceipt(root,journey,{fresh:true}).some(error=>error.includes('requirements changed')));
 assert.throws(()=>cli(root,'approve-requirements','--approver','SIMULATED','--reason','Not authorized'),/explicit user approval/);
 const original=state(root).requirements_baseline;cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED approved revised ending check','--confirm-user-approval');
 assert.equal(state(root).stage,'production');assert.ok(fs.existsSync(path.join(root,original.path)));assert.equal(cli(root,'ready-check').ok,false);
 assert.ok(validateReceipt(root,journey,{fresh:true}).some(error=>error.includes('requirements changed')));
});
test('removing or demoting required content and weakening scenarios requires approval',()=>{
 const {root}=shippedFixture(),original=read(path.join(root,'production/content-inventory.json'));
 for(const replacement of [{entries:[]},{entries:[{...original.entries[0],required:false,status:'incomplete',paths:[],acceptance:[]}]}]){
  put(root,'production/content-inventory.json',replacement);assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'requirements-check').ok,false);
 }
 put(root,'production/content-inventory.json',original);
 const catalog=read(path.join(root,'production/quality-scenarios.json'));catalog.scenarios.find(item=>item.id==='start-core-loop').required=false;put(root,'production/quality-scenarios.json',catalog);assert.equal(cli(root,'requirements-check').ok,false);
 const proposed=state(root);proposed.requirements_baseline=null;put(root,'production/forged-baseline.json',proposed);
 assert.throws(()=>cli(root,'update-state','--file','production/forged-baseline.json','--revision',String(proposed.revision)),/Protected state field/);
});
test('build identity must match the actual project and approved recipe',()=>{
 const root=fixture();
 for(const reportPatch of [{editor_version:'6000.SIMULATED-OTHER'},{scripting_backend:'IL2CPP'},{architecture:'x86'},{build_plan_hash:'0'.repeat(64)},{scenes:['Assets/_Game/Other.unity']},{configuration:'development'}])assert.throws(()=>build(root,{reportPatch}),/differs from the approved/);
 const built=build(root),plan=read(path.join(root,'production/build-targets.json'));plan.targets[0].scenes.reverse();plan.targets[0].scenes.push('Assets/_Game/Ending.unity');put(root,'production/build-targets.json',plan);
 assert.ok(validateReceipt(root,built,{fresh:true}).some(error=>error.includes('approved recipe')));assert.deepEqual(validateReceipt(root,built,{fresh:false}),[]);
});
test('completed foundation selects technical planning, not repeated engine setup',()=>{
 const root=fixture();evidence(root,'concept-brief');approve(root,'concept');assert.equal(cli(root,'foundation-check').ok,true);
 assert.equal(cli(root,'next').criterion,'technical-plan');assert.notEqual(cli(root,'next').kind,'engine-setup');
 evidence(root,'technical-plan');assert.equal(cli(root,'next').criterion,'scope-estimate');
});
test('work queue rejects misspelled stages, dependency loops and wrong field types',()=>{
 const root=fixture(),task=id=>({id,stage:'concept',status:'todo',depends_on:[],next:'SIMULATED action',inputs:['idea'],output:'SIMULATED result',verification:'SIMULATED test',stop_condition:'Scope decision'});
 for(const items of [[{...task('a'),stage:'prodution'}],[{...task('a'),depends_on:['b']},{...task('b'),depends_on:['a']}],[{...task('a'),id:17}],[{...task('a'),inputs:[{}]}],[{...task('a'),priority:'high'}]]){
  put(root,'production/work-queue.json',{schema_version:1,items});assert.equal(cli(root,'next').kind,'planning');assert.equal(cli(root,'next').ok,false);
 }
});
test('MCP resolves the active locked package and refuses ambiguous caches',{skip:!shellAvailable},()=>{
 const root=fixture(),id='com.coplaydev.unity-mcp',reference='https://github.com/CoplayDev/unity-mcp.git?path=/MCPForUnity#main';
 put(root,'Packages/manifest.json',{dependencies:{[id]:reference}});put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'git',hash:'999-current'}}});
 put(root,'Library/PackageCache/'+id+'@000-old/package.json',{name:id,version:'1.0.0'});put(root,'Library/PackageCache/'+id+'@999-current/package.json',{name:id,version:'2.0.0'});
 const check=()=>JSON.parse(execFileSync(pwsh,['-NoProfile','-File',path.join(root,'tools/unity/check-integrations.ps1'),'-ProjectPath',root,'-UnityCliPath',path.join(root,'not-installed'),'-SkipOnline'],{encoding:'utf8'}));
 assert.equal(check().mcp.package_version,'2.0.0');assert.equal(check().mcp.metadata_status,'resolved-active-package');
 put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'git'}}});assert.equal(check().mcp.package_version,null);
 put(root,'Packages/'+id+'/package.json',{name:id,version:'3.0.0'});assert.equal(check().mcp.package_version,'3.0.0');
});
test('package admission must reference active metadata and matching ownership identity',()=>{
 const root=fixture(),id='com.example.runtime',reference='1.0.0',metadata=put(root,'Library/PackageCache/'+id+'@1.0.0/package.json',{name:id,version:reference}),license=put(root,'production/licenses/runtime.txt','SIMULATED ownership receipt for '+id);
 put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'registry'}}});
 const ledger=read(path.join(root,'production/asset-ledger.json')),entry={id:'runtime-package',status:'admitted',route:'authored',source:'SIMULATED package',path:license,sha256:hash(path.join(root,license)),license:'SIMULATED owned',license_file:license,reviewer:'SIMULATED',import_settings:{},dependencies:[],package_id:id,package_reference:reference};ledger.entries.push(entry);put(root,'production/asset-ledger.json',ledger);
 assert.equal(cli(root,'asset-check','--strict').ok,false);
 entry.path=metadata;entry.sha256=hash(path.join(root,metadata));entry.package_identity=cli(root,'package-identity','--id',id,'--license-file',license).package_identity;assert.equal(entry.package_identity.metadata,metadata);assert.equal(entry.package_identity.version,reference);put(root,'production/asset-ledger.json',ledger);assert.equal(cli(root,'asset-check','--strict').ok,true);
 put(root,metadata,{name:'com.unrelated.package',version:reference});assert.equal(cli(root,'asset-check','--strict').ok,false);
});
test('customer delivery needs selected channel, download identity and prior authorization',()=>{
 const {root,built}=shippedFixture();assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built}),/publication authorization/);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED approved direct release','--confirm-user-approval');
 assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built,patch:{delivery:null}}),/selected channel|hashed/);
 assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built,channel:'steam'}),/selected channel/);
 const delivered=evidence(root,'distribution-verification',{buildReceipt:built});assert.deepEqual(validateReceipt(root,delivered,{fresh:true}),[]);approve(root,'launch');
});
test('every selected delivery channel needs its own customer-path check',()=>{
 const {root,built}=shippedFixture({channels:['direct','steam']});cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED approved two-channel release','--confirm-user-approval');
 evidence(root,'distribution-verification',{buildReceipt:built});assert.ok(cli(root,'gate-check','--gate','launch').errors.some(error=>error.includes('steam')));
 evidence(root,'distribution-verification',{buildReceipt:built,channel:'steam'});assert.equal(cli(root,'gate-check','--gate','launch').ok,true);approve(root,'launch');
});
test('final candidate requires fresh human gameplay feedback, not automated-only journeys',()=>{
 const {root}=shippedFixture(),built=build(root);cli(root,'candidate','--target',target,'--id',built.id);
 let tests,journey;for(const kind of requirements(state(root),'release-candidate'))if(kind!=='build'){
  const r=evidence(root,kind,{buildReceipt:built,...(kind==='player-journey'?{method:'automated',patch:{human_feedback:null}}:{})});if(kind==='automated-tests')tests=r;if(kind==='player-journey')journey=r;
 }
 links(root,built,tests,journey);let check=cli(root,'gate-check','--gate','release-candidate');assert.ok(check.missing.some(item=>item.criterion==='final-human-playtest'));
 const incomplete=evidence(root,'player-journey',{buildReceipt:built,patch:{human_feedback:null}});links(root,built,tests,incomplete);assert.equal(cli(root,'gate-check','--gate','release-candidate').ok,false);
 assert.throws(()=>evidence(root,'player-journey',{buildReceipt:built,patch:{human_feedback:{clarity:'SIMULATED',enjoyment:'SIMULATED',completeness:'SIMULATED',followups:[],blocking_issues:['SIMULATED blocker']}}}),/blocking issues/);
 const human=evidence(root,'player-journey',{buildReceipt:built});links(root,built,tests,human);assert.equal(cli(root,'gate-check','--gate','release-candidate').ok,true);
});
test('batch build preserves a failed receipt for actual Editor/backend mismatches',{skip:!shellAvailable},()=>{
 for(const flag of ['STUDIO_MOCK_WRONG_EDITOR','STUDIO_MOCK_WRONG_BACKEND']){
  const root=fixture(),result=spawnSync(pwsh,['-NoProfile','-File',path.join(root,'tools/unity/verify-project.ps1'),'-ProjectPath',root,'-UnityPath',path.join(packageRoot,'scripts/fixtures/mock-editor.ps1')],{encoding:'utf8',env:{...process.env,[flag]:'1'}});
  assert.notEqual(result.status,0);assert.ok(state(root).evidence.map(id=>read(path.join(root,'production/evidence/'+id+'.json'))).some(r=>r.kind==='build'&&r.result==='failed'));assert.deepEqual(state(root).candidate_builds,{});
 }
});
test('changed feature acceptance invalidates old automated tests and snapshot helper binds definitions',()=>{
 const root=fixture(),built=build(root),tested=evidence(root,'automated-tests',{buildReceipt:built}),features=read(path.join(root,'production/traceability.json'));
 features.items[0].player_acceptance=['SIMULATED changed win condition'];put(root,'production/traceability.json',features);
 assert.deepEqual(validateReceipt(root,tested,{fresh:false}),[]);assert.ok(validateReceipt(root,tested,{fresh:true}).some(error=>error.includes('requirements changed')));
 put(root,'production/planned-report.json',{target,build_id:built.id,source_hash:built.source_hash,covered_feature_ids:['core-loop'],covered_content_ids:['core-content']});
 const collected=cli(root,'requirements-snapshot','--kind','automated-tests','--report','production/planned-report.json','--out','production/new-requirements.json');
 assert.equal(collected.requirements_hash,definitionHash(collected.definitions));assert.deepEqual(collected.definitions.features[0].player_acceptance,['SIMULATED changed win condition']);
 const refreshed=evidence(root,'automated-tests',{buildReceipt:built,patch:{requirements_hash:collected.requirements_hash}});assert.deepEqual(validateReceipt(root,refreshed,{fresh:true}),[]);
});
test('delivery rechecks cannot clear a failed different channel',()=>{
 const {root,built}=shippedFixture({channels:['direct','steam']});cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED channel test','--confirm-user-approval');
 const failed=evidence(root,'distribution-verification',{buildReceipt:built,result:'failed',channel:'steam'});
 assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built,channel:'direct',supersedes:[failed.id]}),/same channel/);
 evidence(root,'distribution-verification',{buildReceipt:built,channel:'steam',supersedes:[failed.id]});assert.deepEqual(unresolvedFailures(root,state(root),target,built.id),[]);
});

function tightenBudget(root){
 const decision=cli(root,'record-decision','--kind','scope','--gate',state(root).stage,'--reason','SIMULATED approved tighter performance limit','--approver','SIMULATED');
 const proposed=state(root);proposed.budgets.frame_time_ms=5;put(root,'production/tighter-budget.json',proposed);
 cli(root,'update-state','--file','production/tighter-budget.json','--revision',String(proposed.revision),'--scope-decision',decision.id);
}
test('ship-ready cannot bypass a freshly failing release-candidate prerequisite',()=>{
 const {root,built}=shippedFixture({stopGate:'release-candidate'});
 for(const kind of ['package-verification','support-plan'])evidence(root,kind,{buildReceipt:built});tightenBudget(root);
 assert.equal(cli(root,'ready-check').ok,false);assert.throws(()=>approve(root,'ship-ready'),/performance/);
 const next=cli(root,'next');assert.equal(next.criterion,'performance');assert.equal(next.gate,'release-candidate');assert.equal(state(root).stage,'ship-ready');
});
test('launch cannot complete when earlier release evidence becomes invalid',()=>{
 const {root,built}=shippedFixture();cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED launch','--confirm-user-approval');
 evidence(root,'distribution-verification',{buildReceipt:built});tightenBudget(root);
 assert.throws(()=>approve(root,'launch'),/performance/);assert.equal(state(root).stage,'launch');assert.equal(state(root).gates.launch.status,'pending');
 assert.equal(cli(root,'next').criterion,'performance');
});
test('same requirements approval is a true no-op, earlier reopening archives the old finish line',()=>{
 const {root,built}=shippedFixture(),original=state(root);
 assert.equal(cli(root,'approve-requirements','--approver','SIMULATED','--reason','Same finish line','--confirm-user-approval').updated,false);
 assert.deepEqual(state(root),original);
 cli(root,'reopen','--gate','concept','--approver','SIMULATED','--reason','SIMULATED reconsider concept','--confirm-user-approval');
 assert.equal(state(root).requirements_baseline,null);assert.deepEqual(state(root).gate_history.at(-1).requirements_baseline,original.requirements_baseline);
 const catalog=read(path.join(root,'production/quality-scenarios.json'));catalog.scenarios[0].purpose='SIMULATED revised concept check';put(root,'production/quality-scenarios.json',catalog);
 assert.notEqual(cli(root,'next').kind,'requirements-choice');assert.ok(fs.existsSync(path.join(root,original.requirements_baseline.path)));
 cli(root,'candidate','--target',target,'--id',built.id);
 for(const gate of ['concept','preproduction','prototype','vertical-slice']){
  if(gate==='prototype')evidence(root,'prototype-playtest',{buildReceipt:built});
  if(gate==='vertical-slice'){evidence(root,'slice-playtest',{buildReceipt:built});evidence(root,'automated-tests',{buildReceipt:built});evidence(root,'performance',{buildReceipt:built});}
  approve(root,gate);
 }
 assert.notEqual(state(root).requirements_baseline.sha256,original.requirements_baseline.sha256);assert.equal(cli(root,'requirements-check').ok,true);
});
test('late Windows channel selection preserves the game and revokes old publication authority',()=>{
 const {root,built}=shippedFixture(),before=state(root);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED direct launch','--confirm-user-approval');
 assert.throws(()=>cli(root,'select-channels','--channels','steam'),/explicit approval/);
 assert.throws(()=>cli(root,'select-channels','--channels','android','--approver','SIMULATED','--reason','Unsupported','--confirm-user-approval'),/Windows channels/);
 cli(root,'select-channels','--channels','steam','--approver','SIMULATED','--reason','SIMULATED choose Steam late','--confirm-user-approval');
 const after=state(root);assert.equal(after.stage,'release-candidate');assert.deepEqual(after.candidate_builds,before.candidate_builds);
 for(const gate of ['concept','preproduction','prototype','vertical-slice','production','alpha','beta'])assert.deepEqual(after.gates[gate],before.gates[gate]);
 assert.deepEqual(after.requirements_baseline,before.requirements_baseline);assert.equal(after.gates['ship-ready'].status,'pending');assert.equal(after.gates.launch.status,'pending');
 assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built,channel:'steam'}),/publication authorization/);
 assert.equal(cli(root,'select-channels','--channels','steam','--approver','SIMULATED','--reason','Same choice','--confirm-user-approval').updated,false);assert.deepEqual(state(root),after);
 approve(root,'release-candidate');approve(root,'ship-ready');cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED Steam authorization','--confirm-user-approval');
 evidence(root,'distribution-verification',{buildReceipt:built,channel:'steam'});approve(root,'launch');assert.equal(state(root).stage,'complete');
});
test('content file remapping requires new checks but not another scope approval',()=>{
 const {root,built,tests,journey}=shippedFixture(),original=state(root).requirements_baseline;
 const content=read(path.join(root,'production/content-inventory.json'));content.entries[0].paths=['Assets/Tests/Editor/CodexGameStudio.Tests.Editor.asmdef'];put(root,'production/content-inventory.json',content);
 assert.equal(cli(root,'requirements-check').ok,true);assert.equal(cli(root,'content-check').ok,false);assert.equal(cli(root,'ready-check').ok,false);
 for(const receipt of [tests,journey])assert.ok(validateReceipt(root,receipt,{fresh:true}).some(error=>error.includes('requirements changed')));
 assert.deepEqual(validateReceipt(root,journey,{fresh:false}),[]);assert.equal(cli(root,'next').kind,'trace-repair');
 const refreshedTests=evidence(root,'automated-tests',{buildReceipt:built}),refreshedJourney=evidence(root,'player-journey',{buildReceipt:built});
 links(root,built,refreshedTests,refreshedJourney);const corrected=read(path.join(root,'production/content-inventory.json'));corrected.entries[0].paths=content.entries[0].paths;put(root,'production/content-inventory.json',corrected);
 evidence(root,'performance',{buildReceipt:built});evidence(root,'regression',{buildReceipt:built});evidence(root,'accessibility',{buildReceipt:built});evidence(root,'hardware',{buildReceipt:built});evidence(root,'rollback',{buildReceipt:built});evidence(root,'package-verification',{buildReceipt:built});
 assert.equal(cli(root,'content-check').ok,true);assert.equal(cli(root,'ready-check').ok,true);assert.deepEqual(state(root).requirements_baseline,original);
});
test('damaged and missing requirement snapshots have a backed-up approved recovery path',()=>{
 const {root}=shippedFixture(),original=state(root),broken='{ SIMULATED broken requirements';put(root,original.requirements_baseline.path,broken);
 assert.equal(cli(root,'next').kind,'recovery');assert.ok(cli(root,'recovery-plan').requirements_recovery);assert.deepEqual(cli(root,'recovery-plan').proposed_ids,[]);
 assert.throws(()=>cli(root,'recover-requirements','--approver','SIMULATED','--reason','Restore finish line'),/explicit approval/);
 const recovered=cli(root,'recover-requirements','--approver','SIMULATED','--reason','SIMULATED reviewed full current finish line','--confirm-user-approval');
 const backup=read(path.join(root,recovered.backup));assert.deepEqual(backup.state,original);assert.equal(backup.original_snapshot_text,broken);
 assert.equal(fs.readFileSync(path.join(root,original.requirements_baseline.path),'utf8'),broken);assert.deepEqual(validateState(root,state(root)),[]);assert.equal(state(root).stage,'production');assert.equal(cli(root,'ready-check').ok,false);
 fs.unlinkSync(path.join(root,state(root).requirements_baseline.path));assert.ok(cli(root,'recovery-plan').requirements_recovery);
 const missing=cli(root,'recover-requirements','--approver','SIMULATED','--reason','SIMULATED recover missing file','--confirm-user-approval');assert.equal(read(path.join(root,missing.backup)).original_snapshot_text,null);assert.deepEqual(validateState(root,state(root)),[]);
});
test('requirements recovery does not bypass other damaged immutable records',()=>{
 const {root,built}=shippedFixture({stopGate:'vertical-slice'});put(root,state(root).requirements_baseline.path,'SIMULATED damaged');put(root,built.details.report,'SIMULATED damaged build');
 assert.throws(()=>cli(root,'recover-requirements','--approver','SIMULATED','--reason','SIMULATED recovery','--confirm-user-approval'),/Repair other damaged records first/);
});
test('next names structural trace, content and ownership repairs, including after shipment-ready',()=>{
 const {root}=shippedFixture(),trace=read(path.join(root,'production/traceability.json')),content=read(path.join(root,'production/content-inventory.json'));
 trace.items[0].stories=[];put(root,'production/traceability.json',trace);assert.equal(cli(root,'next').kind,'trace-repair');assert.ok(cli(root,'next').inputs.includes('production/traceability.json'));
 trace.items[0].stories=['production/stories/core.md'];put(root,'production/traceability.json',trace);
 content.entries[0].status='incomplete';put(root,'production/content-inventory.json',content);assert.equal(cli(root,'next').kind,'content-repair');
 content.entries[0].status='complete';put(root,'production/content-inventory.json',content);
 put(root,'production/asset-ledger.json',{entries:[],package_exclusions:[]});assert.equal(cli(root,'next').kind,'assets-repair');assert.match(cli(root,'next').next,/ownership/);
});

function exportedPackages(root,items){
 const dir='production/runs/packages-'+cryptoId();
 const packages=items.map(item=>{const metadata=put(root,dir+'/package-metadata/'+item.name+'/package.json',read(path.join(item.resolved_path,'package.json')));return {...item,metadata,metadata_sha256:hash(path.join(root,metadata))};});
 const lock=path.join(root,'Packages/packages-lock.json');
 const report=put(root,dir+'/packages.json',{schema_version:1,type:'unity-package-export',editor_version:'6000.fixture',captured_at:now(),manifest_sha256:hash(path.join(root,'Packages/manifest.json')),lock_sha256:fs.existsSync(lock)?hash(lock):null,packages});
 cli(root,'import-package-export','--report',report);return report;
}
test('built-in and external local runtime packages use real resolved facts with portable ownership copies',()=>{
 const root=fixture(),external=fs.mkdtempSync(path.join(os.tmpdir(),'codex-studio-test-'));roots.push(external);
 const builtin='com.unity.modules.audio',local='com.example.external',builtinPath=path.join(root,'SIMULATED-Editor','BuiltInPackages',builtin);
 put(root,path.relative(root,path.join(builtinPath,'package.json')),{name:builtin,version:'1.0.0'});put(external,'package.json',{name:local,version:'2.0.0'});
 const localReference='file:'+external.replaceAll('\\','/');put(root,'Packages/manifest.json',{dependencies:{[builtin]:'1.0.0',[local]:localReference}});put(root,'Packages/packages-lock.json',{dependencies:{[builtin]:{version:'1.0.0',source:'builtin'},[local]:{version:localReference,source:'local'}}});
 assert.throws(()=>cli(root,'package-identity','--id',local,'--license-file','production/licenses/none.txt'),/read-only Editor export/);
 const report=exportedPackages(root,[{name:builtin,version:'1.0.0',source:'builtin',resolved_path:builtinPath},{name:local,version:'2.0.0',source:'local',resolved_path:external}]);
 const license=put(root,'production/licenses/packages.txt','SIMULATED verified package rights'),entries=[];
 for(const id of [builtin,local]){const identity=cli(root,'package-identity','--id',id,'--license-file',license).package_identity;assert.equal(identity.resolution_report,report);assert.ok(identity.metadata.startsWith('production/runs/'));entries.push({id,status:'admitted',route:'authored',source:'SIMULATED ownership review',path:identity.metadata,sha256:identity.metadata_sha256,license:'SIMULATED rights',license_file:license,reviewer:'SIMULATED',import_settings:{},dependencies:[],package_id:id,package_reference:identity.reference,package_identity:identity});}
 put(root,'production/asset-ledger.json',{entries,package_exclusions:[]});assert.equal(cli(root,'asset-check','--strict').ok,true);
 assert.equal(read(path.join(root,report)).packages.length,2);assert.equal(read(path.join(external,'package.json')).version,'2.0.0');
 put(external,'package.json',{name:local,version:'3.0.0'});assert.equal(cli(root,'asset-check','--strict').ok,false);
 assert.equal(read(path.join(root,entries[1].path)).version,'2.0.0');
});
test('package exports reject stale engine/lock and tampered copies or wrong resolved locations',()=>{
 const root=fixture(),id='com.example.local',actual=path.join(root,'SIMULATED-local');put(root,'SIMULATED-local/package.json',{name:id,version:'1.0.0'});
 put(root,'Packages/manifest.json',{dependencies:{[id]:'file:../SIMULATED-local'}});put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:'file:../SIMULATED-local',source:'local'}}});
 const reportPath=exportedPackages(root,[{name:id,version:'1.0.0',source:'local',resolved_path:actual}]),original=read(path.join(root,reportPath));
 for(const changed of [{...original,editor_version:'6000.wrong'},{...original,lock_sha256:'0'.repeat(64)},{...original,packages:[{...original.packages[0],metadata_sha256:'0'.repeat(64)}]},{...original,packages:[{...original.packages[0],resolved_path:root}]}]){put(root,reportPath,changed);assert.throws(()=>cli(root,'import-package-export','--report',reportPath),/stale|identity differs|ENOENT|location differs/);}
 put(root,reportPath,original);assert.equal(cli(root,'import-package-export','--report',reportPath).ok,true);
});
test('verification requires an actual hashed pre-run snapshot bound to the tested build',()=>{
 const root=fixture(),built=build(root),other=build(root);
 for(const patch of [{requirements_snapshot:null},{requirements_hash:'0'.repeat(64)},{target:'project'},{build_id:other.id}])assert.throws(()=>evidence(root,'player-journey',{buildReceipt:built,patch}),/hashed artifact|snapshot|report schema|tested build/);
 const valid=evidence(root,'automated-tests',{buildReceipt:built}),snapshot=read(path.join(root,read(path.join(root,valid.details.report)).requirements_snapshot));
 assert.equal(snapshot.kind,'automated-tests');assert.equal(snapshot.build_id,built.id);assert.equal(snapshot.schema_version,2);
 const missingInput={...valid,inputs:valid.inputs.filter(item=>!item.path.endsWith('/requirements.json'))};assert.ok(validateReceipt(root,missingInput,{fresh:true}).some(error=>error.includes('hashed input')));
});
test('verification timestamps reject old observations, post-run stamps and inverted/future runs',()=>{
 const root=fixture(),built=build(root),old='2000-01-01T00:00:00.000Z',future=new Date(Date.now()+60000).toISOString();
 for(const patch of [{observed_at:old},{observed_at:future},{started_at:old,finished_at:old},{started_at:future},{finished_at:future}])assert.throws(()=>evidence(root,'player-journey',{buildReceipt:built,patch}),/predates|later than|requirements snapshot|sensible|finishes after/);
 for(const reportPatch of [{build_started_at:future},{built_at:future},{build_started_at:null,built_at:null}])assert.throws(()=>build(root,{reportPatch}),/timestamps|later than/);
});
test('legacy evidence stays readable as history but cannot pass fresh verification unchanged',()=>{
 const root=fixture(),built=build(root),oldReport=read(path.join(root,built.details.report));delete oldReport.build_started_at;delete oldReport.built_at;
 const report=put(root,'production/runs/legacy-build.json',oldReport),legacy={...built,artifacts:built.artifacts.map(item=>item.path===built.details.report?{path:report,sha256:hash(path.join(root,report))}:item),details:{report}};
 assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('timestamps')));
 const observed=evidence(root,'player-journey',{buildReceipt:built}),oldObservation=read(path.join(root,observed.details.report));delete oldObservation.requirements_snapshot;delete oldObservation.started_at;delete oldObservation.finished_at;
 const oldPath=put(root,'production/runs/legacy-observation.json',oldObservation),oldReceipt={...observed,details:{report:oldPath},artifacts:observed.artifacts.map(item=>item.path===observed.details.report?{path:oldPath,sha256:hash(path.join(root,oldPath))}:item)};
 assert.deepEqual(validateReceipt(root,oldReceipt,{fresh:false}),[]);assert.ok(validateReceipt(root,oldReceipt,{fresh:true}).some(error=>error.includes('hashed artifact')));
});
test('a newly registered old review cannot supersede a failure found afterward',()=>{
 const root=fixture(),built=build(root),failed=evidence(root,'asset-audit',{buildReceipt:built,result:'failed',patch:{checks:[{id:'bad-rights',finding:'SIMULATED failure',result:'failed'}]}});
 assert.throws(()=>evidence(root,'asset-audit',{buildReceipt:built,supersedes:[failed.id],patch:{reviewed_at:'2000-01-01T00:00:00.000Z',checks:[{id:'bad-rights',finding:'SIMULATED old result',result:'passed'}]}}),/predates/);
});

test('early concept and prototype failures block older passes and guide a real recheck',()=>{
 const concept=fixture();evidence(concept,'concept-brief');const failedConcept=evidence(concept,'concept-brief',{result:'failed'});
 assert.equal(cli(concept,'gate-check','--gate','concept').ok,false);assert.equal(cli(concept,'next').kind,'failed-check');assert.throws(()=>approve(concept,'concept'),/Unresolved failed check/);
 evidence(concept,'concept-brief',{supersedes:[failedConcept.id]});approve(concept,'concept');
 const {root,built}=shippedFixture({stopGate:'preproduction'});evidence(root,'prototype-playtest',{buildReceipt:built});evidence(root,'prototype-decision');
 const failed=evidence(root,'prototype-playtest',{buildReceipt:built,result:'failed',patch:{scenarios:[{id:'risk-failure',expected:'SIMULATED working loop',observed:'SIMULATED failure',result:'failed'}]}});
 assert.equal(cli(root,'gate-check','--gate','prototype').ok,false);assert.equal(cli(root,'next').kind,'failed-check');assert.throws(()=>approve(root,'prototype'),/Unresolved failed check/);
 evidence(root,'prototype-playtest',{buildReceipt:built,supersedes:[failed.id],patch:{scenarios:[{id:'risk-failure',expected:'SIMULATED working loop',observed:'SIMULATED repaired',result:'passed'}]}});
 approve(root,'prototype');assert.equal(state(root).stage,'vertical-slice');assert.ok(state(root).evidence.includes(failed.id));
});

test('approved story acceptance changes block shipment while notes and equivalent file moves do not',()=>{
 const storyText='# SIMULATED Retry story\n\n- Acceptance criteria:\n  - Retry restarts this level.\n- Evidence paths:\n\nSIMULATED handoff notes\n';
 const {root,built,journey,tests}=shippedFixture({storyText}),baseline=state(root).requirements_baseline;
 assert.equal(cli(root,'ready-check').ok,true);
 const trace=read(path.join(root,'production/traceability.json'));
 trace.items[0].owner='SIMULATED changed owner';trace.items[0].notes='SIMULATED routine notes';trace.items[0].stories=[put(root,'production/stories/moved.md',storyText+'\nSIMULATED more notes\n')];
 put(root,'production/traceability.json',trace);
 assert.equal(cli(root,'requirements-check').ok,true);assert.equal(cli(root,'ready-check').ok,true);assert.deepEqual(validateReceipt(root,journey,{fresh:true}),[]);
 put(root,'production/stories/moved.md',storyText.replace('Retry restarts this level.','Retry also works after loading the final checkpoint.'));
 assert.deepEqual(validateState(root,state(root)),[]);assert.equal(cli(root,'requirements-check').ok,false);assert.equal(cli(root,'next').kind,'requirements-choice');assert.equal(cli(root,'ready-check').ok,false);
 for(const receipt of [tests,journey])assert.ok(validateReceipt(root,receipt,{fresh:true}).some(error=>error.includes('requirements changed')));
 assert.deepEqual(validateReceipt(root,built,{fresh:true}),[]);assert.deepEqual(state(root).requirements_baseline,baseline);assert.equal(state(root).stage,'shipment-ready');
 assert.throws(()=>cli(root,'approve-requirements','--approver','SIMULATED','--reason','Changed criteria'),/explicit user approval/);
 cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED approved revised retry behavior','--confirm-user-approval');
 assert.equal(state(root).stage,'production');assert.equal(cli(root,'ready-check').ok,false);assert.ok(validateReceipt(root,journey,{fresh:true}).length);
});

test('must-have acceptance is mandatory at slice approval but not during early drafting',()=>{
 const {root}=shippedFixture({stopGate:'prototype'}),trace=read(path.join(root,'production/traceability.json'));delete trace.items[0].player_acceptance;put(root,'production/traceability.json',trace);
 const check=cli(root,'gate-check','--gate','vertical-slice');assert.equal(check.ok,false);assert.ok(check.issues.some(issue=>issue.kind==='acceptance'));assert.equal(cli(root,'next').kind,'acceptance-repair');assert.equal(cli(root,'requirements-check').incomplete,true);
 assert.throws(()=>approve(root,'vertical-slice'),/Acceptance criteria/);assert.throws(()=>cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED incomplete','--confirm-user-approval'),/Acceptance criteria/);
 put(root,trace.items[0].stories[0],'# SIMULATED story\n\n## Acceptance criteria\n\n- SIMULATED the player can finish the objective.\n\n## Evidence\nSIMULATED notes');
 assert.equal(cli(root,'requirements-check').ok,true);assert.ok(!cli(root,'gate-check','--gate','vertical-slice').issues.some(issue=>issue.kind==='acceptance'));
 const early=fixture(),draft=read(path.join(early,'production/traceability.json'));draft.items[0].player_acceptance=[];put(early,'production/traceability.json',draft);assert.deepEqual(validateState(early,state(early)),[]);assert.equal(cli(early,'requirements-check').ok,true);
});

test('acceptance sections support template bullets and headings without binding unrelated story notes',()=>{
 const bullet='- Story: SIMULATED\n- Acceptance criteria: SIMULATED objective is reachable.\n  - SIMULATED retry works.\n- Test cases: SIMULATED test\n';
 assert.deepEqual(storyAcceptance(bullet),['SIMULATED objective is reachable. - SIMULATED retry works.']);
 assert.deepEqual(storyAcceptance(bullet+'\nSIMULATED routine note'),storyAcceptance(bullet));
 assert.deepEqual(storyAcceptance('## Acceptance criteria\r\n\r\n- SIMULATED objective reached.\r\n\r\n## Notes\r\nSIMULATED owner changed'),['- SIMULATED objective reached.']);
 assert.deepEqual(storyAcceptance('- Acceptance criteria:\n- Evidence paths:\n'),[]);
});

test('new failed earlier project reviews block later readiness and publication until explicit rechecks',()=>{
 const {root}=shippedFixture();
 for(const [kind,gate]of [['concept-brief','concept'],['technical-plan','preproduction'],['scope-estimate','preproduction'],['prototype-decision','prototype']]){
  const checks=[{id:'SIMULATED-'+kind,finding:'SIMULATED newly found issue',result:'failed'}],failed=evidence(root,kind,{result:'failed',patch:{checks}});
  assert.deepEqual(validateState(root,state(root)),[]);assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'gate-check','--gate','production').ok,false);assert.equal(cli(root,'next').kind,'failed-check');assert.equal(cli(root,'next').gate,gate);
  assert.throws(()=>cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED publication','--confirm-user-approval'),/Unresolved failed check/);assert.equal(state(root).stage,'shipment-ready');
  evidence(root,kind);assert.equal(cli(root,'ready-check').ok,false);
  assert.throws(()=>evidence(root,kind,{supersedes:[failed.id]}),/failed review check has not been rechecked/);
  evidence(root,kind,{supersedes:[failed.id],patch:{checks:checks.map(check=>({...check,result:'passed',finding:'SIMULATED real repair rechecked'}))}});
  assert.equal(cli(root,'ready-check').ok,true);assert.ok(state(root).evidence.includes(failed.id));
 }
});

test('earlier-stage failures block the immediate next stage without treating stale experiments as current',()=>{
 const {root,built}=shippedFixture({stopGate:'concept'}),failed=evidence(root,'concept-brief',{result:'failed'});
 assert.equal(cli(root,'next').kind,'failed-check');assert.ok(cli(root,'gate-check','--gate','preproduction').errors.some(error=>error.includes(failed.id)));
 evidence(root,'concept-brief',{supersedes:[failed.id]});assert.ok(!unresolvedStageFailures(root,state(root),'preproduction').length);
 const experiment=evidence(root,'prototype-playtest',{buildReceipt:built,result:'failed'});
 assert.ok(unresolvedStageFailures(root,state(root),'production').some(receipt=>receipt.id===experiment.id));
 put(root,'Assets/_Game/Runtime/SIMULATED-new-experiment.cs','// SIMULATED changed experiment source');
 assert.ok(!unresolvedStageFailures(root,state(root),'production').some(receipt=>receipt.id===experiment.id));assert.deepEqual(validateReceipt(root,experiment,{fresh:false}),[]);
});

test('bug verification binds the tested reproduction and expected result but not administrative notes',()=>{
 const root=fixture(),built=build(root);cli(root,'candidate','--target',target,'--id',built.id);
 const bug={id:'retry-bug',severity:'critical',status:'fixed',owner:'SIMULATED',summary:'SIMULATED retry fails',target,found_build_id:built.id,reproduction:['SIMULATED start a level','SIMULATED choose Retry'],expected:'SIMULATED the level restarts'};
 const save=()=>put(root,'production/defects.json',{items:[bug]});save();
 const checked=evidence(root,'regression',{buildReceipt:built,patch:{covered_defect_ids:[bug.id]}});bug.status='verified';bug.verification=checked.id;save();assert.equal(cli(root,'defect-check').ok,true);
 bug.owner='SIMULATED new owner';bug.notes='SIMULATED editorial note';save();assert.deepEqual(validateReceipt(root,checked,{fresh:true}),[]);assert.equal(cli(root,'defect-check').ok,true);
 for(const [key,value]of [['summary','SIMULATED retry fails after loading a save'],['reproduction',['SIMULATED load a checkpoint','SIMULATED choose Retry']],['expected','SIMULATED the checkpoint is restored'],['found_build_id','SIMULATED new occurrence']]){
  const old=bug[key];bug[key]=value;save();assert.ok(validateReceipt(root,checked,{fresh:true}).length);assert.deepEqual(validateReceipt(root,checked,{fresh:false}),[]);assert.equal(cli(root,'defect-check').ok,false);bug[key]=old;save();
 }
 bug.reproduction=['SIMULATED load a checkpoint','SIMULATED choose Retry'];bug.status='fixed';save();const fresh=evidence(root,'regression',{buildReceipt:built,patch:{covered_defect_ids:[bug.id]}});bug.status='verified';bug.verification=fresh.id;save();assert.equal(cli(root,'defect-check').ok,true);
});

test('bug coverage refuses unknown, duplicate, incomplete and wrong-target definitions',()=>{
 const root=fixture(),built=build(root),check=()=>evidence(root,'regression',{buildReceipt:built,patch:{covered_defect_ids:['bug-001']}});
 assert.throws(check,/actual bug record/);
 const bug={id:'bug-001',summary:'SIMULATED retry',target,found_build_id:built.id,reproduction:[],expected:'SIMULATED restart'};
 put(root,'production/defects.json',{items:[bug]});assert.throws(check,/reproduction/);
 bug.reproduction=['SIMULATED retry'];bug.expected='';put(root,'production/defects.json',{items:[bug]});assert.throws(check,/expected result/);
 bug.expected='SIMULATED restart';put(root,'production/defects.json',{items:[bug,bug]});assert.throws(check,/one actual bug record/);
 bug.target='SIMULATED-wrong-target';put(root,'production/defects.json',{items:[bug]});assert.throws(check,/target differs/);
});

test('legacy bug evidence without tested definitions stays historical but cannot verify a current fix',()=>{
 const root=fixture(),built=build(root),bug={id:'legacy-bug',summary:'SIMULATED legacy bug',target,found_build_id:built.id,reproduction:['SIMULATED reproduce'],expected:'SIMULATED expected behavior'};
 put(root,'production/defects.json',{items:[bug]});const checked=evidence(root,'regression',{buildReceipt:built,patch:{covered_defect_ids:[bug.id]}}),report=read(path.join(root,checked.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));
 delete snapshot.definitions.defects;snapshot.requirements_hash=definitionHash(snapshot.definitions);const snapshotPath=put(root,'production/runs/SIMULATED-legacy/requirements.json',snapshot);
 report.requirements_snapshot=snapshotPath;report.requirements_hash=snapshot.requirements_hash;const reportPath=put(root,'production/runs/SIMULATED-legacy/report.json',report),replace=entries=>entries.map(item=>item.path===checked.details.report?{path:reportPath,sha256:hash(path.join(root,reportPath))}:item.path.endsWith('/requirements.json')?{path:snapshotPath,sha256:hash(path.join(root,snapshotPath))}:item);
 const legacy={...checked,details:{report:reportPath},artifacts:replace(checked.artifacts),inputs:replace(checked.inputs)};
 assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('requirements changed')));
});

test('retired failed planning reviews require an actual new check before renewed milestone approval',()=>{
 const {root}=shippedFixture(),failed=evidence(root,'technical-plan',{result:'failed'});fs.unlinkSync(path.join(root,failed.details.report));
 const before=state(root),result=cli(root,'retire-evidence','--ids',failed.id,'--approver','SIMULATED','--reason','SIMULATED recovery, not a game fix','--confirm-user-approval');
 assert.equal(state(root).stage,'preproduction');assert.equal(state(root).requirements_baseline,null);assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'next').kind,'recovery-recheck');assert.equal(cli(root,'next').criterion,'technical-plan');
 assert.throws(()=>approve(root,'preproduction'),/fresh technical-plan recheck/);assert.ok(state(root).gate_history.length>before.gate_history.length);assert.ok(fs.existsSync(path.join(root,'production/evidence/'+failed.id+'.json')));assert.ok(read(path.join(root,result.backup)).state.evidence.includes(failed.id));
 evidence(root,'technical-plan',{patch:{reviewed_at:'2000-01-01T00:00:00.000Z'}});assert.equal(recoveryRechecks(root,state(root)).length,1);assert.throws(()=>approve(root,'preproduction'),/fresh technical-plan recheck/);
 evidence(root,'technical-plan');assert.equal(recoveryRechecks(root,state(root)).length,0);assert.equal(cli(root,'ready-check').ok,false);
 for(const gate of ['preproduction','prototype','vertical-slice','production','alpha','beta','release-candidate','ship-ready'])approve(root,gate);
 assert.equal(cli(root,'ready-check').ok,true);
});

test('combined requirements recovery preserves failed-review recheck duties',()=>{
 const {root}=shippedFixture({stopGate:'vertical-slice'}),original=state(root),failed=evidence(root,'scope-estimate',{result:'failed'});
 put(root,original.requirements_baseline.path,'SIMULATED damaged baseline');fs.unlinkSync(path.join(root,failed.details.report));
 const result=cli(root,'recover-requirements','--retire-ids',failed.id,'--approver','SIMULATED','--reason','SIMULATED approved combined recovery','--confirm-user-approval');
 assert.equal(state(root).stage,'preproduction');assert.equal(state(root).requirements_baseline,null);assert.equal(cli(root,'next').kind,'recovery-recheck');assert.equal(cli(root,'gate-check','--gate','preproduction').ok,false);assert.deepEqual(validateState(root,state(root)),[]);
 const backup=read(path.join(root,result.backup));assert.equal(backup.original_snapshot_text,'SIMULATED damaged baseline');assert.ok(backup.state.evidence.includes(failed.id));
 evidence(root,'scope-estimate');assert.equal(recoveryRechecks(root,state(root)).length,0);assert.equal(cli(root,'gate-check','--gate','preproduction').ok,true);
});

test('unreadable or modified failed-receipt metadata cannot silently certify recovery',()=>{
 for(const corrupt of [()=> 'SIMULATED broken JSON',receipt=>({...receipt,result:'passed',kind:'support-plan'})]){
  const root=fixture();evidence(root,'concept-brief');const failed=evidence(root,'concept-brief',{result:'failed'});put(root,'production/evidence/'+failed.id+'.json',corrupt(failed));
  cli(root,'retire-evidence','--ids',failed.id,'--approver','SIMULATED','--reason','SIMULATED reviewed loss of metadata','--confirm-user-approval');
  assert.deepEqual(validateState(root,state(root)),[]);assert.equal(cli(root,'gate-check','--gate','concept').ok,false);assert.equal(cli(root,'next').kind,'recovery-recheck');
  evidence(root,'concept-brief');assert.equal(cli(root,'gate-check','--gate','concept').ok,true);
 }
});

test('retirement of an obsolete experiment does not reopen unrelated current work',()=>{
 const {root,built}=shippedFixture({stopGate:'prototype'}),failed=evidence(root,'prototype-playtest',{buildReceipt:built,result:'failed'});
 put(root,'Assets/_Game/Runtime/SIMULATED-new-source.cs','// SIMULATED new experiment source');const replacement=build(root);cli(root,'candidate','--target',target,'--id',replacement.id);fs.unlinkSync(path.join(root,failed.details.report));
 cli(root,'retire-evidence','--ids',failed.id,'--approver','SIMULATED','--reason','SIMULATED retire obsolete damaged experiment','--confirm-user-approval');
 assert.equal(state(root).stage,'vertical-slice');assert.equal(recoveryRechecks(root,state(root)).length,0);assert.equal(state(root).gates.prototype.status,'passed');
});

test('retiring an early failure preserves its later recheck without skipping milestones',()=>{
 const root=fixture(),built=build(root);cli(root,'candidate','--target',target,'--id',built.id);evidence(root,'performance',{buildReceipt:built});const failed=evidence(root,'performance',{buildReceipt:built,result:'failed'});fs.unlinkSync(path.join(root,failed.details.report));
 cli(root,'retire-evidence','--ids',failed.id,'--approver','SIMULATED','--reason','SIMULATED recover an early measurement failure','--confirm-user-approval');
 assert.equal(state(root).stage,'concept');assert.deepEqual(validateState(root,state(root)),[]);assert.equal(recoveryRechecks(root,state(root)).length,0);assert.equal(recoveryRechecks(root,state(root),'vertical-slice').length,1);assert.ok(cli(root,'gate-check','--gate','vertical-slice').errors.some(error=>error.includes('fresh performance recheck')));
 evidence(root,'performance',{buildReceipt:built});assert.equal(recoveryRechecks(root,state(root),'vertical-slice').length,0);assert.equal(state(root).stage,'concept');
});

test('save policies and fixture hashes invalidate affected player checks without another scope approval',()=>{
 const file='production/save-fixtures/v1.json',data='SIMULATED version-one save fixture';
 const {root,built,tests}=shippedFixture({profilePatch:{saves:true},setup(root){const contract=read(path.join(root,'production/save-contract.json'));contract.fixtures=[put(root,file,data)];put(root,'production/save-contract.json',contract);}}),baseline=state(root).requirements_baseline;
 const original=read(path.join(root,'production/save-contract.json')),receipts=state(root).evidence.map(id=>read(path.join(root,'production/evidence/'+id+'.json'))).filter(receipt=>['save-compatibility','rollback','player-journey','package-verification'].includes(receipt.kind));
 for(const receipt of receipts){const report=read(path.join(root,receipt.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));assert.equal(snapshot.definitions.saves.fixtures[0].sha256,hash(path.join(root,file)));}
 put(root,'production/save-contract.json',{...original,owner:'SIMULATED new owner',notes:'SIMULATED ordinary note'});assert.equal(cli(root,'ready-check').ok,true);
 for(const patch of [{current_version:2},{backup_policy:'SIMULATED keep two generations'},{migration_policy:'SIMULATED new supported migration'},{corruption_recovery:'SIMULATED new recovery behavior'}]){
  put(root,'production/save-contract.json',{...original,...patch});assert.equal(cli(root,'requirements-check').ok,true);assert.equal(cli(root,'ready-check').ok,false);for(const receipt of receipts){assert.ok(validateReceipt(root,receipt,{fresh:true}).length);assert.deepEqual(validateReceipt(root,receipt,{fresh:false}),[]);}
 }
 put(root,'production/save-contract.json',original);put(root,file,data+' SIMULATED changed fixture');assert.equal(cli(root,'ready-check').ok,false);for(const receipt of receipts)assert.ok(validateReceipt(root,receipt,{fresh:true}).length);
 const journey=evidence(root,'player-journey',{buildReceipt:built});for(const kind of ['save-compatibility','rollback','package-verification'])evidence(root,kind,{buildReceipt:built});links(root,built,tests,journey);
 assert.equal(cli(root,'ready-check').ok,true);assert.deepEqual(state(root).requirements_baseline,baseline);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED private delivery test','--confirm-user-approval');const delivery=evidence(root,'distribution-verification',{buildReceipt:built}),deliveredReport=read(path.join(root,delivery.details.report)),deliveredSnapshot=read(path.join(root,deliveredReport.requirements_snapshot));assert.equal(deliveredSnapshot.definitions.saves.fixtures[0].sha256,hash(path.join(root,file)));
 put(root,file,data+' SIMULATED changed after download test');assert.ok(validateReceipt(root,delivery,{fresh:true}).length);assert.equal(cli(root,'gate-check','--gate','launch').ok,false);assert.deepEqual(validateReceipt(root,delivery,{fresh:false}),[]);
});

test('save setup mismatches invalid versions and missing or unsafe fixtures block release checks',()=>{
 const root=fixture(),configured=state(root);configured.profile.saves=true;put(root,'production/studio-state.json',configured);saveFixture(root);const built=build(root),original=read(path.join(root,'production/save-contract.json'));
 for(const patch of [{enabled:false},{schema_version:99},{current_version:0},{backup_policy:''},{fixtures:['production/missing-save.json']},{fixtures:['../outside.json']},{fixtures:['production/missing-save.json','production/missing-save.json']}]){
  put(root,'production/save-contract.json',{...original,...patch});const check=cli(root,'gate-check','--gate','release-candidate');assert.ok(check.issues.some(issue=>issue.kind==='saves'));assert.throws(()=>evidence(root,'save-compatibility',{buildReceipt:built}));
 }
 const offline=fixture();put(offline,'production/save-contract.json',{...original,enabled:true});assert.ok(cli(offline,'gate-check','--gate','beta').issues.some(issue=>issue.kind==='saves'));
});

test('legacy save verification without the tested contract stays historical but not fresh',()=>{
 const root=fixture(),configured=state(root);configured.profile.saves=true;put(root,'production/studio-state.json',configured);saveFixture(root);const built=build(root),checked=evidence(root,'save-compatibility',{buildReceipt:built}),report=read(path.join(root,checked.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));
 delete snapshot.definitions.saves;snapshot.requirements_hash=definitionHash(snapshot.definitions);const snapshotPath=put(root,'production/runs/SIMULATED-legacy-saves/requirements.json',snapshot);report.requirements_snapshot=snapshotPath;report.requirements_hash=snapshot.requirements_hash;
 const reportPath=put(root,'production/runs/SIMULATED-legacy-saves/report.json',report),replace=entries=>entries.map(item=>item.path===checked.details.report?{path:reportPath,sha256:hash(path.join(root,reportPath))}:item.path.endsWith('/requirements.json')?{path:snapshotPath,sha256:hash(path.join(root,snapshotPath))}:item),legacy={...checked,details:{report:reportPath},artifacts:replace(checked.artifacts),inputs:replace(checked.inputs)};
 assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('requirements changed')));
});

test('bug exceptions preserve the accepted definition and reject meaning changes but not bookkeeping',()=>{
 const root=fixture(),built=build(root),bug={id:'known-retry',severity:'major',status:'open',owner:'SIMULATED',summary:'SIMULATED retry returns to menu',reproduction:['SIMULATED lose','SIMULATED retry'],expected:'SIMULATED restart round',target,found_build_id:built.id};
 const save=()=>put(root,'production/defects.json',{items:[bug]});save();waiveBug(root,bug,'beta');const accepted=structuredClone(state(root).decisions.at(-1).defect_definition);assert.equal(cli(root,'defect-check','--gate','beta').ok,true);
 bug.owner='SIMULATED new owner';bug.notes='SIMULATED administrative note';bug.status='fixed';save();assert.equal(cli(root,'defect-check','--gate','beta').ok,true);
 for(const [key,value]of [['summary','SIMULATED retry traps final round'],['reproduction',['SIMULATED reach final round','SIMULATED retry']],['expected','SIMULATED preserve the final checkpoint'],['found_build_id','SIMULATED new occurrence']]){const old=bug[key];bug[key]=value;save();assert.equal(cli(root,'defect-check','--gate','beta').ok,false);bug[key]=old;save();}
 assert.deepEqual(state(root).decisions.at(-1).defect_definition,accepted);bug.summary='SIMULATED revised known issue';save();assert.equal(cli(root,'defect-check','--gate','beta').ok,false);waiveBug(root,bug,'beta');assert.equal(cli(root,'defect-check','--gate','beta').ok,true);
});

test('legacy unknown incomplete critical and expired bug exceptions cannot grant fresh acceptance',()=>{
 const root=fixture(),built=build(root),bug={id:'known-bug',severity:'major',status:'open',owner:'SIMULATED',summary:'SIMULATED known issue',reproduction:['SIMULATED reproduce'],expected:'SIMULATED expected behavior',target,found_build_id:built.id},save=()=>put(root,'production/defects.json',{items:[bug]});
 assert.throws(()=>waiveBug(root,bug,'beta'),/actual major defect/);save();bug.severity='critical';save();assert.throws(()=>waiveBug(root,bug,'beta'),/cannot be waived/);bug.severity='major';bug.reproduction=[];save();assert.throws(()=>waiveBug(root,bug,'beta'),/reproduction/);
 bug.reproduction=['SIMULATED reproduce'];save();waiveBug(root,bug,'beta');const legacy=state(root);delete legacy.decisions.at(-1).defect_definition;put(root,'production/studio-state.json',legacy);assert.deepEqual(validateState(root,state(root)),[]);assert.equal(cli(root,'defect-check','--gate','beta').ok,false);
 waiveBug(root,bug,'beta');assert.equal(cli(root,'defect-check','--gate','beta').ok,true);const expired=state(root);for(const decision of expired.decisions)if(decision.kind==='waiver')decision.review_at='2000-01-01T00:00:00.000Z';put(root,'production/studio-state.json',expired);assert.equal(cli(root,'defect-check','--gate','beta').ok,false);
});

test('shipment-ready guidance and default defect checks respect the approved shipping exception',()=>{
 const bug={id:'known-shipping-bug',severity:'major',status:'open',owner:'SIMULATED',summary:'SIMULATED known retry issue',reproduction:['SIMULATED retry'],expected:'SIMULATED restart',target};
 const {root}=shippedFixture({setup(root){bug.found_build_id=build(root).id;put(root,'production/defects.json',{items:[bug]});for(const gate of ['beta','release-candidate','ship-ready'])waiveBug(root,bug,gate);}}),before=state(root);
 assert.equal(before.stage,'shipment-ready');assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'defect-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');assert.deepEqual(state(root),before);
});

test('hardware coverage requires every selected PC and matching configurations scenarios and logs',()=>{
 const root=fixture();hardwareFixture(root,{separate:true});const built=build(root),good=evidence(root,'hardware',{buildReceipt:built}),report=read(path.join(root,good.details.report));
 assert.deepEqual(validateReceipt(root,good,{fresh:true}),[]);assert.equal(report.hardware_results.length,2);
 for(const mutate of [
  results=>results.filter(item=>item.profile_id==='recommended-pc'),
  results=>[results[0],results[0]],
  results=>results.map((item,i)=>i?{...item,profile_id:'unknown-pc'}:item),
  results=>results.map((item,i)=>i?item:{...item,configuration:{...item.configuration,memory_gb:64}}),
  results=>results.map((item,i)=>i?item:{...item,scenarios:item.scenarios.filter(s=>s.id!=='hardware-player-loop')}),
  results=>results.map((item,i)=>i?item:{...item,logs:[]}),
  results=>results.map((item,i)=>i?item:{...item,logs:['production/not-collected.log']})
 ])assert.throws(()=>evidence(root,'hardware',{buildReceipt:built,extraArtifacts:report.logs,patch:{hardware_results:mutate(structuredClone(report.hardware_results))}}),/PC configuration|hardware_results|hardware verification|hardware scenario|logs|hashed artifact/);
 assert.throws(()=>evidence(root,'hardware',{buildReceipt:built,patch:{hardware_results:undefined}}),/hardware_results/);
 const failed=evidence(root,'hardware',{buildReceipt:built,result:'failed',patch:{hardware_results:[{...report.hardware_results[0],scenarios:[{id:'minimum-stutter',expected:'SIMULATED responsive play',observed:'SIMULATED stutter',result:'failed'}]}]}});
 assert.equal(failed.result,'failed');assert.throws(()=>evidence(root,'hardware',{buildReceipt:built,supersedes:[failed.id]}),/has not been rechecked/);
 const results=structuredClone(report.hardware_results);results[0].scenarios.push({id:'minimum-stutter',expected:'SIMULATED responsive play',observed:'SIMULATED responsive play',result:'passed'});
 evidence(root,'hardware',{buildReceipt:built,supersedes:[failed.id],extraArtifacts:report.logs,patch:{hardware_results:results}});
});

test('changed PC definitions invalidate hardware proof while notes and order preserve it',()=>{
 const {root,built}=shippedFixture({setup(root){hardwareFixture(root,{separate:true});}}),s=state(root),hardware=s.evidence.map(id=>read(path.join(root,'production/evidence',id+'.json'))).find(item=>item.kind==='hardware'),matrix=read(path.join(root,'production/hardware-matrix.json'));
 assert.equal(cli(root,'ready-check').ok,true);
 matrix.notes='SIMULATED administrative note';matrix.profiles.reverse();matrix.profiles[0].owner='SIMULATED updated owner';put(root,'production/hardware-matrix.json',matrix);assert.deepEqual(validateReceipt(root,hardware,{fresh:true}),[]);assert.equal(cli(root,'ready-check').ok,true);
 for(const [key,value]of [['cpu','SIMULATED different minimum CPU'],['memory_gb',4],['graphics_settings','SIMULATED different settings']]){
  const changed=structuredClone(matrix);changed.profiles.find(item=>item.id==='minimum-pc').configuration[key]=value;put(root,'production/hardware-matrix.json',changed);
  assert.ok(validateReceipt(root,hardware,{fresh:true}).some(error=>error.includes('requirements changed')));assert.equal(cli(root,'ready-check').ok,false);assert.deepEqual(validateReceipt(root,hardware,{fresh:false}),[]);
 }
 assert.equal(cli(root,'requirements-check').ok,true);assert.deepEqual(state(root).requirements_baseline,s.requirements_baseline);assert.equal(cli(root,'next').criterion,'hardware');
 evidence(root,'hardware',{buildReceipt:built});assert.equal(cli(root,'ready-check').ok,true);
});

test('missing or invalid PC plans block beta and guide Codex without changing early setup',()=>{
 const {root}=shippedFixture({stopGate:'alpha'}),original=read(path.join(root,'production/hardware-matrix.json'));
 for(const mutate of [
  matrix=>({...matrix,profiles:[]}),matrix=>({...matrix,schema_version:9}),
  matrix=>({...matrix,profiles:[matrix.profiles[0],matrix.profiles[0]]}),
  matrix=>{matrix.profiles[0].roles=['recommended'];return matrix;},
  matrix=>{matrix.profiles[0].configuration.memory_gb=0;return matrix;},
  matrix=>{matrix.profiles[0].configuration.os='SIMULATED Linux';return matrix;},
  matrix=>{matrix.profiles[0].configuration.input_devices=[];return matrix;},
  matrix=>{matrix.profiles[0].acceptance='TBD';return matrix;}
 ]){
  put(root,'production/hardware-matrix.json',mutate(structuredClone(original)));assert.equal(hardwareCheck(root,state(root)).ok,false);assert.ok(cli(root,'gate-check','--gate','beta').issues.some(issue=>issue.kind==='hardware-plan'));assert.equal(cli(root,'next').kind,'hardware-plan-repair');
 }
 const file=path.join(root,'production/hardware-matrix.json');fs.unlinkSync(file);assert.equal(cli(root,'next').kind,'hardware-plan-repair');
 const early=fixture();put(early,'production/hardware-matrix.json',{schema_version:1,profiles:[]});assert.equal(cli(early,'foundation-check').ok,true);evidence(early,'concept-brief');assert.equal(cli(early,'gate-check','--gate','concept').ok,true);
});

test('localization coverage requires every selected language and its actual flow text and logs',()=>{
 const root=fixture(),s=state(root);s.profile.languages=['en','tr'];put(root,'production/studio-state.json',s);const built=build(root),good=evidence(root,'localization',{buildReceipt:built}),report=read(path.join(root,good.details.report));assert.equal(report.language_results.length,2);
 for(const mutate of [
  results=>results.filter(item=>item.language==='en'),results=>[results[0],results[0]],
  results=>results.map((item,i)=>i?{...item,language:'unselected'}:item),
  results=>results.map((item,i)=>i?{...item,scenarios:item.scenarios.filter(s=>s.id!=='localized-text-layout')}:item),
  results=>results.map((item,i)=>i?{...item,scenarios:item.scenarios.map(s=>({...s,result:'failed'}))}:item),
  results=>results.map((item,i)=>i?{...item,logs:[]}:item)
 ])assert.throws(()=>evidence(root,'localization',{buildReceipt:built,extraArtifacts:report.logs,patch:{language_results:mutate(structuredClone(report.language_results))}}),/language_results|localization verification|localization scenario|passed expected|logs/);
 assert.throws(()=>evidence(root,'localization',{buildReceipt:built,patch:{language_results:undefined}}),/language_results/);
 const failed=evidence(root,'localization',{buildReceipt:built,result:'failed',patch:{language_results:[{...report.language_results[1],scenarios:[{id:'turkish-font',expected:'SIMULATED complete glyphs',observed:'SIMULATED missing glyph',result:'failed'}]}]}});
 assert.throws(()=>evidence(root,'localization',{buildReceipt:built,supersedes:[failed.id]}),/has not been rechecked/);
 const results=structuredClone(report.language_results);results[1].scenarios.push({id:'turkish-font',expected:'SIMULATED complete glyphs',observed:'SIMULATED complete glyphs',result:'passed'});evidence(root,'localization',{buildReceipt:built,supersedes:[failed.id],extraArtifacts:report.logs,patch:{language_results:results}});
});

test('selected languages are captured before verification and changed choices invalidate it',()=>{
 const root=fixture(),s=state(root);s.profile.languages=['en','tr'];put(root,'production/studio-state.json',s);const built=build(root),checked=evidence(root,'localization',{buildReceipt:built}),report=read(path.join(root,checked.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));assert.deepEqual(snapshot.definitions.languages,['en','tr']);
 const choices=state(root);choices.profile.languages=['tr','en'];put(root,'production/studio-state.json',choices);assert.deepEqual(validateReceipt(root,checked,{fresh:true}),[]);
 choices.profile.languages=['en','tr','de'];put(root,'production/studio-state.json',choices);assert.ok(validateReceipt(root,checked,{fresh:true}).some(error=>error.includes('requirements changed')));assert.deepEqual(validateReceipt(root,checked,{fresh:false}),[]);evidence(root,'localization',{buildReceipt:built});
 const duplicate=state(root);duplicate.profile.languages=['en','EN'];put(root,'production/studio-state.json',duplicate);assert.throws(()=>evidence(root,'localization',{buildReceipt:built}),/unique concrete language/);
});

test('complete multi-language PC coverage passes readiness and a single language adds no localization gate',()=>{
 const {root}=shippedFixture({profilePatch:{languages:['en','tr']},setup(root){hardwareFixture(root,{separate:true});}});assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');
 const single=fixture();assert.equal(requirements(state(single),'beta').includes('localization'),false);assert.equal(requirements(state(single),'release-candidate').includes('localization'),false);
 const matrix=hardwareDefinition(single,state(single));assert.equal(matrix.profiles.length,1);assert.deepEqual(matrix.profiles[0].roles,['minimum','recommended']);
});

test('legacy PC and language proofs stay historical but cannot satisfy fresh checks',()=>{
 const root=fixture(),s=state(root);s.profile.languages=['en','tr'];put(root,'production/studio-state.json',s);const built=build(root);
 for(const [kind,key,definition]of [['hardware','hardware_results','hardware'],['localization','language_results','languages']]){
  const checked=evidence(root,kind,{buildReceipt:built}),report=read(path.join(root,checked.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));delete report[key];delete snapshot.definitions[definition];snapshot.requirements_hash=definitionHash(snapshot.definitions);
  const snapshotPath=put(root,'production/runs/SIMULATED-legacy-'+kind+'/requirements.json',snapshot);report.requirements_snapshot=snapshotPath;report.requirements_hash=snapshot.requirements_hash;
  const reportPath=put(root,'production/runs/SIMULATED-legacy-'+kind+'/report.json',report),replace=entries=>entries.map(item=>item.path===checked.details.report?{path:reportPath,sha256:hash(path.join(root,reportPath))}:item.path.endsWith('/requirements.json')?{path:snapshotPath,sha256:hash(path.join(root,snapshotPath))}:item),legacy={...checked,details:{report:reportPath},artifacts:replace(checked.artifacts),inputs:replace(checked.inputs)};
  assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('requirements changed')));
 }
});

test('shipment-ready default and explicit gate checks agree without granting advancement or publication',()=>{
 const {root}=shippedFixture(),before=state(root);assert.equal(before.stage,'shipment-ready');
 assert.deepEqual(cli(root,'gate-check'),cli(root,'gate-check','--gate','ship-ready'));assert.deepEqual(cli(root,'gate-check'),cli(root,'gate-check','--gate','shipment-ready'));assert.equal(cli(root,'gate-check').ok,true);
 assert.throws(()=>approve(root,'shipment-ready'),/actual milestone/);assert.deepEqual(state(root),before);
 const approved=state(root);approved.budgets.frame_time_ms=1;put(root,'production/studio-state.json',approved);assert.equal(cli(root,'gate-check').ok,false);assert.equal(cli(root,'ready-check').ok,false);assert.ok(cli(root,'gate-check').missing.some(item=>item.criterion==='performance'));
});

test('recovered future delivery checks wait for publication choice without losing the duty',()=>{
 const root=fixture(),damaged=evidence(root,'concept-brief');put(root,'production/evidence/'+damaged.id+'.json','{ SIMULATED unreadable receipt metadata');
 cli(root,'retire-evidence','--ids',damaged.id,'--approver','SIMULATED','--reason','SIMULATED approved metadata recovery with required rechecks','--confirm-user-approval');
 assert.equal(state(root).stage,'concept');assert.equal(cli(root,'next').criterion,'concept-brief');assert.ok(state(root).decisions.some(d=>d.criterion==='recheck:distribution-verification'));assert.ok(!recoveryRechecks(root,state(root)).some(d=>d.gate==='launch'));
 const built=build(root);cli(root,'candidate','--target',target,'--id',built.id);const tests=evidence(root,'automated-tests',{buildReceipt:built}),journey=evidence(root,'player-journey',{buildReceipt:built});links(root,built,tests,journey);
 const added=new Set(['build','automated-tests','player-journey']);
 for(const gate of ['concept','preproduction','prototype','vertical-slice','production','alpha','beta','release-candidate','ship-ready']){
  for(const kind of requirements(state(root),gate))if(!added.has(kind)){evidence(root,kind,{buildReceipt:!['concept-brief','technical-plan','scope-estimate','prototype-decision'].includes(kind)?built:null});added.add(kind);}approve(root,gate);
 }
 const ready=state(root);assert.equal(ready.stage,'shipment-ready');assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');assert.deepEqual(recoveryRechecks(root,ready),[]);assert.ok(recoveryRechecks(root,ready,'launch').some(d=>d.criterion==='recheck:distribution-verification'));assert.ok(!ready.decisions.some(d=>d.scope==='publication'));
 assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built}),/publication authorization/);assert.deepEqual(state(root),ready);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED separate publication authorization','--confirm-user-approval');assert.equal(cli(root,'next').kind,'recovery-recheck');assert.equal(cli(root,'next').criterion,'distribution-verification');assert.throws(()=>approve(root,'launch'),/fresh distribution-verification recheck/);
 evidence(root,'distribution-verification',{buildReceipt:built});assert.deepEqual(recoveryRechecks(root,state(root)),[]);approve(root,'launch');assert.equal(state(root).stage,'complete');assert.deepEqual(validateState(root,state(root)),[]);assert.ok(fs.existsSync(path.join(root,'production/evidence/'+damaged.id+'.json')));
});

test('channel round trips cannot revive publication authority or old customer evidence',()=>{
 const {root,built}=shippedFixture();cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED first direct release authorization','--confirm-user-approval');const original=publicationAuthorization(state(root)),old=evidence(root,'distribution-verification',{buildReceipt:built});assert.ok(original);
 for(const channels of ['steam','direct'])cli(root,'select-channels','--channels',channels,'--approver','SIMULATED','--reason','SIMULATED channel choice only, not publication','--confirm-user-approval');
 assert.equal(state(root).stage,'release-candidate');assert.equal(publicationAuthorization(state(root)),null);assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built}),/publication authorization/);assert.ok(validateReceipt(root,old,{fresh:true}).length);assert.deepEqual(validateReceipt(root,old,{fresh:false}),[]);
 approve(root,'release-candidate');approve(root,'ship-ready');assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');assert.equal(publicationAuthorization(state(root)),null);
 const tied=state(root);tied.stage='launch';for(const decision of tied.decisions)decision.recorded_at=original.recorded_at;assert.equal(publicationAuthorization(tied),null);assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built}),/publication authorization/);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED renewed explicit direct release authorization','--confirm-user-approval');const renewed=publicationAuthorization(state(root));assert.ok(renewed);assert.notEqual(renewed.id,original.id);assert.equal(renewed.criterion,original.criterion);assert.ok(validateReceipt(root,old,{fresh:true}).some(error=>error.includes('requirements changed')));
 const equalClocks=state(root);for(const decision of equalClocks.decisions)decision.recorded_at=original.recorded_at;assert.equal(publicationAuthorization(equalClocks).id,renewed.id);
 const current=evidence(root,'distribution-verification',{buildReceipt:built}),report=read(path.join(root,current.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));assert.equal(snapshot.definitions.publication.authorization_id,renewed.id);assert.equal(snapshot.definitions.publication.release_approval,state(root).gates['release-candidate'].approval);assert.deepEqual(validateReceipt(root,current,{fresh:true}),[]);approve(root,'launch');assert.equal(state(root).stage,'complete');
});

test('returning to an older candidate still needs permission after renewed release approvals',()=>{
 const {root,built}=shippedFixture();cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED initial authorization','--confirm-user-approval');const original=publicationAuthorization(state(root)),other=build(root);
 cli(root,'candidate','--target',target,'--id',other.id);cli(root,'candidate','--target',target,'--id',built.id);assert.equal(state(root).stage,'release-candidate');assert.equal(publicationAuthorization(state(root)),null);
 approve(root,'release-candidate');approve(root,'ship-ready');assert.equal(cli(root,'ready-check').ok,true);assert.equal(publicationAuthorization({...state(root),stage:'launch'}),null);assert.throws(()=>evidence(root,'distribution-verification',{buildReceipt:built}),/publication authorization/);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED explicit authorization for renewed approval cycle','--confirm-user-approval');assert.notEqual(publicationAuthorization(state(root)).id,original.id);evidence(root,'distribution-verification',{buildReceipt:built});
});

test('completed offline defect checks use launch exceptions without weakening risk checks',()=>{
 const bug={id:'accepted-final-bug',severity:'major',status:'open',owner:'SIMULATED',summary:'SIMULATED known retry issue',reproduction:['SIMULATED retry the round'],expected:'SIMULATED restart',target};
 const {root,built}=shippedFixture({setup(root){bug.found_build_id=build(root).id;put(root,'production/defects.json',{items:[bug]});for(const gate of ['beta','release-candidate','ship-ready','launch'])waiveBug(root,bug,gate);}});
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED authorized delivery','--confirm-user-approval');evidence(root,'distribution-verification',{buildReceipt:built});approve(root,'launch');const completed=state(root);
 assert.equal(completed.stage,'complete');assert.equal(cli(root,'defect-check').ok,true);assert.deepEqual(cli(root,'defect-check'),cli(root,'defect-check','--gate','launch'));assert.equal(cli(root,'defect-check','--gate','complete').ok,true);assert.equal(cli(root,'next').kind,'complete');assert.deepEqual(state(root),completed);
 put(root,'production/defects.json',{items:[{...bug,owner:'SIMULATED changed owner',notes:'SIMULATED bookkeeping'}]});assert.equal(cli(root,'defect-check').ok,true);
 for(const patch of [{summary:'SIMULATED different problem'},{reproduction:['SIMULATED different reproduction']},{severity:'critical'},{severity:'blocker'}]){put(root,'production/defects.json',{items:[{...bug,...patch}]});assert.equal(cli(root,'defect-check').ok,false);}
 put(root,'production/defects.json',{items:[bug]});const expired=state(root);expired.decisions.find(d=>d.kind==='waiver'&&d.gate==='launch').review_at='2000-01-01T00:00:00.000Z';put(root,'production/studio-state.json',expired);assert.equal(cli(root,'defect-check').ok,false);
});

test('completed selected live workflow uses its live exception rather than an offline launch one',()=>{
 const bug={id:'accepted-live-bug',severity:'major',status:'open',owner:'SIMULATED',summary:'SIMULATED known retry issue',reproduction:['SIMULATED retry'],expected:'SIMULATED restart',target};
 const {root,built}=shippedFixture({profilePatch:{live_service:true},setup(root){bug.found_build_id=build(root).id;put(root,'production/defects.json',{items:[bug]});for(const gate of ['beta','release-candidate','ship-ready','launch'])waiveBug(root,bug,gate);}});
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED authorized selected live workflow delivery','--confirm-user-approval');evidence(root,'distribution-verification',{buildReceipt:built});approve(root,'launch');assert.equal(state(root).stage,'live');assert.equal(cli(root,'defect-check').ok,false);waiveBug(root,bug,'live');evidence(root,'support-review');approve(root,'live');const completed=state(root);assert.equal(completed.stage,'complete');assert.equal(cli(root,'defect-check').ok,true);assert.deepEqual(cli(root,'defect-check'),cli(root,'defect-check','--gate','live'));assert.deepEqual(state(root),completed);
 completed.decisions.find(d=>d.kind==='waiver'&&d.gate==='live').review_at='2000-01-01T00:00:00.000Z';put(root,'production/studio-state.json',completed);assert.equal(cli(root,'defect-check').ok,false);assert.equal(cli(root,'defect-check','--gate','launch').ok,true);
});

test('legacy delivery snapshots remain historical while valid existing publication permission is preserved',()=>{
 const {root,built}=shippedFixture();cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED existing authorization format','--confirm-user-approval');const permission=publicationAuthorization(state(root)),checked=evidence(root,'distribution-verification',{buildReceipt:built}),report=read(path.join(root,checked.details.report)),snapshot=read(path.join(root,report.requirements_snapshot));assert.equal(permission.criterion,publicationIdentity(state(root)));
 delete snapshot.definitions.publication;snapshot.requirements_hash=definitionHash(snapshot.definitions);const snapshotPath=put(root,'production/runs/SIMULATED-legacy-permission/requirements.json',snapshot);report.requirements_snapshot=snapshotPath;report.requirements_hash=snapshot.requirements_hash;
 const reportPath=put(root,'production/runs/SIMULATED-legacy-permission/report.json',report),replace=entries=>entries.map(item=>item.path===checked.details.report?{path:reportPath,sha256:hash(path.join(root,reportPath))}:item.path.endsWith('/requirements.json')?{path:snapshotPath,sha256:hash(path.join(root,snapshotPath))}:item),legacy={...checked,details:{report:reportPath},artifacts:replace(checked.artifacts),inputs:replace(checked.inputs)};
 assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('requirements changed')));assert.equal(publicationAuthorization(state(root)).id,permission.id);evidence(root,'distribution-verification',{buildReceipt:built});assert.equal(publicationAuthorization(state(root)).id,permission.id);
});

test('unchanged channels and real customer rechecks preserve current permission without approval churn',()=>{
 const {root,built}=shippedFixture();cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED authorized release','--confirm-user-approval');const original=state(root),permission=publicationAuthorization(original);
 assert.equal(cli(root,'select-channels','--channels','direct','--approver','SIMULATED','--reason','SIMULATED identical selection','--confirm-user-approval').updated,false);assert.deepEqual(state(root),original);
 const failed=evidence(root,'distribution-verification',{buildReceipt:built,result:'failed',patch:{scenarios:[{id:'fresh-user-smoke',expected:'SIMULATED launch',observed:'SIMULATED customer installation failed',result:'failed'}]}});assert.equal(cli(root,'ready-check').ok,false);assert.equal(publicationAuthorization(state(root)).id,permission.id);
 evidence(root,'distribution-verification',{buildReceipt:built,supersedes:[failed.id]});assert.equal(cli(root,'gate-check','--gate','launch').ok,true);assert.equal(publicationAuthorization(state(root)).id,permission.id);assert.equal(state(root).decisions.filter(d=>d.scope==='publication').length,1);
});
test('honest negative prototype hypotheses can be explicitly pivoted or discarded without a fake pass',()=>{
 for(const outcome of ['pivot','discard']){
  const {root,built}=shippedFixture({stopGate:'preproduction'});
  const failed=evidence(root,'prototype-playtest',{buildReceipt:built,result:'failed',patch:{scenarios:[{id:'negative-hypothesis',expected:'SIMULATED acceptable interaction',observed:'SIMULATED hypothesis disproved',result:'failed'}]}});
  const review=evidence(root,'prototype-decision',{buildReceipt:built,targetOverride:'project',patch:{outcome,failure_ids:[failed.id]}});
  const args=['--ids',failed.id,'--review',review.id,'--outcome',outcome,'--approver','SIMULATED','--reason','SIMULATED informed experiment decision'];
  assert.throws(()=>cli(root,'resolve-prototype',...args),/explicit user approval/);
  cli(root,'resolve-prototype',...args,'--confirm-user-approval');assert.equal(read(path.join(root,'production/evidence/'+failed.id+'.json')).result,'failed');
  assert.equal(cli(root,'gate-check','--gate','prototype').ok,true);approve(root,'prototype');assert.equal(state(root).stage,'vertical-slice');assert.deepEqual(validateState(root,state(root)),[]);
 }
});
test('prototype disposition refuses missing observations, unmatched reviews, continue and stale experiments',()=>{
 const {root,built}=shippedFixture({stopGate:'preproduction'}),failed=evidence(root,'prototype-playtest',{buildReceipt:built,result:'failed',patch:{scenarios:[]}});
 const review=evidence(root,'prototype-decision',{buildReceipt:built,targetOverride:'project',patch:{outcome:'discard',failure_ids:[failed.id]}});
 const args=['--ids',failed.id,'--review',review.id,'--outcome','discard','--approver','SIMULATED','--reason','SIMULATED decision','--confirm-user-approval'];
 assert.throws(()=>cli(root,'resolve-prototype',...args),/complete honest experiment/);
 const honest=evidence(root,'prototype-playtest',{buildReceipt:built,result:'failed',patch:{scenarios:[{id:'negative',expected:'SIMULATED hypothesis',observed:'SIMULATED disproved',result:'failed'}]}});
 assert.throws(()=>cli(root,'resolve-prototype',...args.map(value=>value===failed.id?honest.id:value)),/explicitly identify/);
 const wrong=evidence(root,'prototype-decision',{buildReceipt:built,targetOverride:'project',patch:{outcome:'continue',failure_ids:[honest.id]}});
 assert.throws(()=>cli(root,'resolve-prototype',...args.map(value=>value===failed.id?honest.id:value===review.id?wrong.id:value)),/must match/);
 const proper=evidence(root,'prototype-decision',{buildReceipt:built,targetOverride:'project',patch:{outcome:'discard',failure_ids:[honest.id]}});
 put(root,'Assets/_Game/Runtime/changed.cs','// SIMULATED changed source');
 assert.throws(()=>cli(root,'resolve-prototype',...args.map(value=>value===failed.id?honest.id:value===review.id?proper.id:value)),/source changed|source snapshot is stale/);
});

function externalFixture(){
 const root=fixture(),external=fs.mkdtempSync(path.join(os.tmpdir(),'codex-studio-test-'));roots.push(external);
 const id='com.example.external',reference='file:'+external.replaceAll('\\','/');
 put(external,'package.json',{name:id,version:'1.0.0'});put(external,'Runtime/Rules.cs','// SIMULATED initial rules');
 put(root,'Packages/manifest.json',{dependencies:{[id]:reference}});put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'local'}}});
 const items=[{name:id,version:'1.0.0',source:'local',resolved_path:external}];exportedPackages(root,items);
 const license=put(root,'production/licenses/external.txt','SIMULATED reviewed rights'),identity=cli(root,'package-identity','--id',id,'--license-file',license).package_identity;
 const ledger={entries:[{id,status:'admitted',route:'authored',source:'SIMULATED reviewed package',path:identity.metadata,sha256:identity.metadata_sha256,license:'SIMULATED rights',license_file:license,reviewer:'SIMULATED',import_settings:{},dependencies:[],package_id:id,package_reference:reference,package_identity:identity}],package_exclusions:[]};put(root,'production/asset-ledger.json',ledger);
 return {root,external,id,reference,items,license,ledger};
}
test('external package source snapshots detect changed, added and removed runtime files',()=>{
 const {root,external}=externalFixture(),built=build(root),initial=sourceIdentity(root);
 for(const update of [()=>put(external,'Runtime/Rules.cs','// SIMULATED changed rules'),()=>put(external,'Runtime/Added.cs','// SIMULATED added runtime file'),()=>fs.unlinkSync(path.join(external,'Runtime/Added.cs'))]){
  const previous=sourceIdentity(root);update();assert.notEqual(sourceIdentity(root),previous);assert.ok(validateReceipt(root,built,{fresh:true}).some(error=>error.includes('source snapshot is stale')));
 }
 assert.notEqual(sourceIdentity(root),initial);assert.deepEqual(validateReceipt(root,built,{fresh:false}),[]);
 const collected=cli(root,'snapshot','--out','production/runs/external-source.json');const files=read(path.join(root,collected.path)).files;
 assert.ok(files.some(file=>file.path==='ExternalPackages/com.example.external/Runtime/Rules.cs'));assert.ok(files.every(file=>!file.path.includes(external)));
 const before=sourceIdentity(root);put(external,'.git/config','SIMULATED non-runtime VCS metadata');assert.equal(sourceIdentity(root),before);
});
test('external source collection refuses unexported or linked dependencies and survives equivalent relocation',()=>{
 const {root,external,items}=externalFixture(),initial=sourceIdentity(root);
 const index=read(path.join(root,'production/package-resolutions.json'));fs.unlinkSync(path.join(root,'production/package-resolutions.json'));
 assert.throws(()=>sourceIdentity(root),/export actual external package facts/);put(root,'production/package-resolutions.json',index);
 const moved=fs.mkdtempSync(path.join(os.tmpdir(),'codex-studio-test-'));roots.push(moved);fs.cpSync(external,moved,{recursive:true});
 put(root,'Packages/manifest.json',{dependencies:{'com.example.external':'file:'+moved.replaceAll('\\','/')}});put(root,'Packages/packages-lock.json',{dependencies:{'com.example.external':{version:'file:'+moved.replaceAll('\\','/'),source:'local'}}});
 exportedPackages(root,[{...items[0],resolved_path:moved}]);assert.ok(cli(root,'snapshot','--out','production/runs/relocated.json').ok);assert.notEqual(sourceIdentity(root),initial); // Manifest reference itself changed.
 const link=path.join(moved,'Runtime','linked');fs.symlinkSync(external,link,'junction');assert.throws(()=>sourceIdentity(root),/Linked external package/);
});
test('unchanged package rediscovery preserves ownership, but changed metadata or license does not',()=>{
 const {root,external,items,license}=externalFixture(),initial=sourceIdentity(root);assert.equal(cli(root,'asset-check','--strict').ok,true);
 exportedPackages(root,items);assert.equal(sourceIdentity(root),initial);assert.equal(cli(root,'asset-check','--strict').ok,true);
 put(root,license,'SIMULATED changed rights');assert.equal(cli(root,'asset-check','--strict').ok,false);put(root,license,'SIMULATED reviewed rights');
 put(external,'package.json',{name:'com.example.external',version:'1.0.0',description:'SIMULATED changed metadata'});exportedPackages(root,items);assert.equal(cli(root,'asset-check','--strict').ok,false);
});
test('ownership export proofs remain hash-checked across rediscovery',()=>{
 const {root,items,ledger}=externalFixture();exportedPackages(root,items);assert.equal(cli(root,'asset-check','--strict').ok,true);
 const identity=ledger.entries[0].package_identity;put(root,identity.resolution_report,{SIMULATED:'damaged original export'});assert.equal(cli(root,'asset-check','--strict').ok,false);
});
test('runtime Resources in test/prototype folders and actual build dependencies need ownership coverage',()=>{
 const root=fixture(),files=['Assets/Tests/Resources/data.bin','Assets/_Prototypes/Risk/Resources/data.bin','Assets/Tests/Fixtures/referenced.asset','Assets/Editor/referenced.asset'];
 for(const file of files)put(root,file,'SIMULATED payload');
 put(root,'Assets/Tests/Fixtures/unreferenced.dat','SIMULATED non-runtime test input');
 assert.equal(cli(root,'asset-check','--strict').ok,false);
 const built=build(root,{reportPatch:{asset_dependencies:files.slice(2)}});cli(root,'candidate','--target',target,'--id',built.id);
 const check=cli(root,'asset-check','--strict');for(const file of files)assert.ok(check.errors.some(error=>error.includes(file)));
 const license=put(root,'production/licenses/owned.txt','SIMULATED ownership'),ledger=read(path.join(root,'production/asset-ledger.json'));
 ledger.entries=files.map((file,index)=>({id:'owned-'+index,status:'admitted',route:'authored',source:'SIMULATED',path:file,sha256:hash(path.join(root,file)),license:'SIMULATED owned',license_file:license,license_sha256:hash(path.join(root,license)),reviewer:'SIMULATED',import_settings:{},dependencies:[]}));put(root,'production/asset-ledger.json',ledger);
 assert.equal(cli(root,'asset-check','--strict').ok,true);
});
test('fresh builds require canonical dependency facts and legacy builds remain historical',()=>{
 const root=fixture();for(const asset_dependencies of [null,['../unsafe.asset'],['Assets/test.asset','Assets/test.asset']])assert.throws(()=>build(root,{reportPatch:{asset_dependencies}}),/asset dependency list/);
 const built=build(root),legacyReport=read(path.join(root,built.details.report));delete legacyReport.asset_dependencies;
 const report=put(root,'production/runs/legacy-dependencies.json',legacyReport),legacy={...built,details:{report},artifacts:built.artifacts.map(item=>item.path===built.details.report?{path:report,sha256:hash(path.join(root,report))}:item)};
 assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('dependency list')));
});
test('combined approved recovery repairs baseline plus late receipt damage without deleting originals',()=>{
 const {root}=shippedFixture(),original=state(root),support=original.evidence.map(id=>read(path.join(root,'production/evidence/'+id+'.json'))).find(receipt=>receipt.kind==='support-plan');
 put(root,original.requirements_baseline.path,'SIMULATED broken requirements');fs.unlinkSync(path.join(root,support.details.report));
 const plan=cli(root,'recovery-plan');assert.deepEqual(plan.requirements_recovery.combined_retire_ids,[support.id]);
 const args=['--retire-ids',support.id,'--approver','SIMULATED','--reason','SIMULATED approved complete combined recovery'];
 assert.throws(()=>cli(root,'recover-requirements',...args),/explicit approval/);assert.deepEqual(state(root),original);
 const recovered=cli(root,'recover-requirements',...args,'--confirm-user-approval'),backup=read(path.join(root,recovered.backup));
 assert.deepEqual(backup.state,original);assert.equal(backup.original_snapshot_text,'SIMULATED broken requirements');assert.deepEqual(recovered.retired,[support.id]);
 assert.deepEqual(validateState(root,state(root)),[]);assert.equal(state(root).stage,'production');assert.equal(cli(root,'ready-check').ok,false);
 assert.ok(fs.existsSync(path.join(root,'production/evidence/'+support.id+'.json')));assert.ok(fs.existsSync(path.join(root,original.requirements_baseline.path)));
});
test('combined recovery refuses unnamed damage and cascades dependent build/check records',()=>{
 const {root,built}=shippedFixture({stopGate:'vertical-slice'}),original=state(root);put(root,original.requirements_baseline.path,'SIMULATED broken requirements');put(root,built.details.report,'SIMULATED broken build');
 const args=['--approver','SIMULATED','--reason','SIMULATED explicitly reviewed retirement and finish line','--confirm-user-approval'];
 assert.throws(()=>cli(root,'recover-requirements','--retire-ids','not-registered',...args),/must be registered/);
 const recovered=cli(root,'recover-requirements','--retire-ids',built.id,...args);assert.ok(recovered.retired.length>1);assert.equal(state(root).stage,'prototype');assert.equal(state(root).requirements_baseline,null);assert.deepEqual(validateState(root,state(root)),[]);
});
test('passed reviews reject future dates and pre-build dates while legacy reviews remain readable',()=>{
 const root=fixture(),built=build(root);for(const reviewed_at of ['2099-01-01T00:00:00.000Z','2000-01-01T00:00:00.000Z'])assert.throws(()=>evidence(root,'release-readiness',{buildReceipt:built,patch:{reviewed_at}}),/later than its receipt|predates/);
 assert.throws(()=>evidence(root,'concept-brief',{patch:{reviewed_at:'2099-01-01T00:00:00.000Z'}}),/later than its receipt/);
 const valid=evidence(root,'asset-audit',{buildReceipt:built}),oldReport=read(path.join(root,valid.details.report));oldReport.reviewed_at='2099-01-01T00:00:00.000Z';
 const report=put(root,'production/runs/legacy-review.json',oldReport),legacy={...valid,details:{report},artifacts:valid.artifacts.map(item=>item.path===valid.details.report?{path:report,sha256:hash(path.join(root,report))}:item)};
 assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('later than its receipt')));
});

// Additional SIMULATED layout, ownership and signing failures. None signs or
// verifies a real certificate, starts Unity, or touches an actual game project.
function ownedAsset(root,relative='Assets/_Game/Art/VisibleTexture.png'){
 const asset=put(root,relative,'SIMULATED owned runtime asset'),license=put(root,'production/licenses/asset-proof.txt','SIMULATED original ownership proof'),ledger=read(path.join(root,'production/asset-ledger.json'));
 ledger.entries.push({id:'owned-visible',status:'admitted',route:'authored',source:'SIMULATED original author',path:asset,sha256:hash(path.join(root,asset)),license:'SIMULATED original permission',license_file:license,license_sha256:hash(path.join(root,license)),reviewer:'SIMULATED',import_settings:{},dependencies:[]});put(root,'production/asset-ledger.json',ledger);return {asset,license,ledger};
}
function simulatedPe({pe32=false,tail=0}={}){
 const bytes=Buffer.alloc(1024+tail),pe=128,optional=pe+24,size=pe32?224:240,directories=pe32?96:112;
 bytes.write('MZ');bytes.writeUInt32LE(pe,0x3c);bytes.write('PE\0\0',pe);bytes.writeUInt16LE(pe32?0x14c:0x8664,pe+4);bytes.writeUInt16LE(1,pe+6);bytes.writeUInt16LE(size,pe+20);bytes.writeUInt16LE(pe32?0x10b:0x20b,optional);bytes.writeUInt32LE(16,optional+directories-4);
 const section=optional+size;bytes.write('.text',section);bytes.writeUInt32LE(512,section+16);bytes.writeUInt32LE(512,section+20);bytes.write('SIMULATED PE SHAPE - NOT A RUNNABLE GAME',512);return bytes;
}
function simulatedSign(file){
 let bytes=fs.readFileSync(file);const optional=bytes.readUInt32LE(0x3c)+24,directories=bytes.readUInt16LE(optional)===0x20b?112:96,security=optional+directories+32,old=bytes.readUInt32LE(security);if(old)bytes=Buffer.from(bytes.subarray(0,old));
 const padding=(8-bytes.length%8)%8,certificate=Buffer.alloc(24);certificate.writeUInt32LE(24);certificate.writeUInt16LE(0x200,4);certificate.writeUInt16LE(2,6);certificate.write('SIMULATED',8);
 bytes.writeUInt32LE(bytes.length+padding,security);bytes.writeUInt32LE(certificate.length,security+4);bytes.writeUInt32LE(0x12345678,optional+64);fs.writeFileSync(file,Buffer.concat([bytes,Buffer.alloc(padding),certificate]));
}
const simulatedSignature=file=>({schema_version:1,type:'windows-authenticode',SIMULATED:true,path:file,file_sha256:hash(file),checked_at:now(),tool:'Get-AuthenticodeSignature',status:'Valid',signature_type:'Authenticode',signer_thumbprint:'a'.repeat(40),timestamped:true});
function signingFixture(){const root=fixture(),s=state(root);s.profile.signing=true;put(root,'production/studio-state.json',s);const built=build(root,{bytes:simulatedPe(),extras:{'Library.dll':simulatedPe({pe32:true}),'Game_Data/content.bin':'SIMULATED game content'}});return{root,built};}
function preparedSigning(root,built){return prepareSignedCopy(root,{id:built.id,out:'Builds/signed-'+cryptoId(),approver:'SIMULATED',reason:'SIMULATED explicit authorization of signing the copy only',confirm:true});}

test('project-local packages outside source roots track edits additions and removals with or without an export',()=>{
 for(const useExport of [false,true]){
  const root=fixture(),id='com.example.projectlocal',reference='file:../ThirdParty/projectlocal';put(root,'ThirdParty/projectlocal/package.json',{name:id,version:'1.0.0'});put(root,'ThirdParty/projectlocal/Runtime/Rules.cs','// SIMULATED first rules');
  put(root,'Packages/manifest.json',{dependencies:{[id]:reference}});put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'local'}}});if(useExport)exportedPackages(root,[{name:id,version:'1.0.0',source:'local',resolved_path:path.join(root,'ThirdParty/projectlocal')}]);
  const built=build(root);for(const update of [()=>put(root,'ThirdParty/projectlocal/Runtime/Rules.cs','// SIMULATED changed rules'),()=>put(root,'ThirdParty/projectlocal/Runtime/New.cs','// SIMULATED new rules'),()=>fs.unlinkSync(path.join(root,'ThirdParty/projectlocal/Runtime/New.cs'))]){const previous=sourceIdentity(root);update();assert.notEqual(sourceIdentity(root),previous);assert.ok(validateReceipt(root,built,{fresh:true}).some(error=>error.includes('stale')));}
  const snapshot=cli(root,'snapshot','--out','production/runs/projectlocal.json');assert.ok(read(path.join(root,snapshot.path)).files.some(file=>file.path==='ExternalPackages/'+id+'/Runtime/Rules.cs'));
  const previous=sourceIdentity(root);put(root,'ThirdParty/projectlocal/.git/config','SIMULATED VCS bookkeeping');assert.equal(sourceIdentity(root),previous);
 }
});
test('local tarball contents in a project-local cache need resolved facts and contribute to source freshness',()=>{
 const root=fixture(),id='com.example.tarball',reference='file:../ThirdParty/package.tgz',location=path.join(root,'Library/PackageCache/'+id);put(root,'ThirdParty/package.tgz','SIMULATED archive');put(root,'Packages/manifest.json',{dependencies:{[id]:reference}});put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'localtarball'}}});
 assert.throws(()=>sourceIdentity(root),/resolved local package facts/);put(root,'Library/PackageCache/'+id+'/package.json',{name:id,version:'1.0.0'});put(root,'Library/PackageCache/'+id+'/Runtime/Rules.cs','// SIMULATED initial');exportedPackages(root,[{name:id,version:'1.0.0',source:'localtarball',resolved_path:location}]);
 const built=build(root);put(root,'Library/PackageCache/'+id+'/Runtime/Rules.cs','// SIMULATED changed');assert.ok(validateReceipt(root,built,{fresh:true}).some(error=>error.includes('stale')));
});
test('build and plugin facts reject contradictory nonshipping direct or transitive package exclusions',()=>{
 for(const direct of [true,false]){
  const root=fixture(),id='com.example.runtime',reference='1.0.0',asset='Packages/'+id+'/Runtime/VisibleTexture.png',plugin='Packages/'+id+'/Runtime/RuntimeNative.dll';put(root,'Packages/manifest.json',{dependencies:direct?{[id]:reference}:{}});put(root,'Packages/packages-lock.json',{dependencies:{[id]:{version:reference,source:'registry'}}});put(root,asset,'SIMULATED');put(root,plugin,'SIMULATED');put(root,'Packages/'+id+'/package.json',{name:id,version:reference});
  put(root,'production/asset-ledger.json',{entries:[],package_exclusions:[{package_id:id,package_reference:reference,reason:'SIMULATED mistaken Editor-only assumption',reviewer:'SIMULATED'}]});assert.equal(cli(root,'asset-check','--strict').ok,true);
  const built=build(root,{reportPatch:{asset_dependencies:[asset,plugin],plugin_dependencies:[plugin]}});cli(root,'candidate','--target',target,'--id',built.id);assert.ok(cli(root,'asset-check','--strict').errors.some(error=>error.includes('contradicts actual')));
 }
});
test('Windows-enabled native plugins under test folders need ownership even without a scene reference',()=>{
 const root=fixture(),plugin=put(root,'Assets/Plugins/Tests/RuntimeNative.dll','SIMULATED native library'),excluded=put(root,'Assets/Plugins/Tests/EditorOnly.dll','SIMULATED Editor-only library');
 const built=build(root,{extras:{'RuntimeNative.dll':'SIMULATED copied native library'},reportPatch:{asset_dependencies:[plugin],plugin_dependencies:[plugin]}});cli(root,'candidate','--target',target,'--id',built.id);
 const check=cli(root,'asset-check','--strict');assert.ok(check.errors.some(error=>error.includes(plugin)));assert.ok(!check.errors.some(error=>error.includes(excluded)));
 const license=put(root,'production/licenses/plugin.txt','SIMULATED plugin rights'),ledger=read(path.join(root,'production/asset-ledger.json'));ledger.entries.push({id:'runtime-native',status:'admitted',route:'authored',source:'SIMULATED',path:plugin,sha256:hash(path.join(root,plugin)),license:'SIMULATED',license_file:license,license_sha256:hash(path.join(root,license)),reviewer:'SIMULATED',import_settings:{},dependencies:[]});put(root,'production/asset-ledger.json',ledger);assert.equal(cli(root,'asset-check','--strict').ok,true);
});
test('C# plugin discovery applies target compatibility and include constraints using mock importers',{skip:!shellAvailable},()=>{
 const root=fixture();for(const name of ['RuntimeNative','EditorOnly','ConstraintExcluded'])put(root,'Assets/Plugins/Tests/'+name+'.dll','SIMULATED importer fixture');
 const output=execFileSync(pwsh,['-NoProfile','-File',path.join(packageRoot,'scripts/fixtures/compile-build-helper.ps1'),'-SourcePath',path.join(root,'Assets/Editor/StudioBuild.cs'),'-CheckPluginSelection'],{encoding:'utf8',cwd:root,windowsHide:true});assert.match(output,/Mock Windows plugin selection passed/);
});
test('fresh plugin dependency lists reject missing unsafe duplicate and unbound paths while old history is readable',()=>{
 const root=fixture();for(const plugin_dependencies of [null,['../bad.dll'],['Assets/Plugin.dll','Assets/Plugin.dll'],['Assets/not-in-asset-dependencies.dll']])assert.throws(()=>build(root,{reportPatch:{plugin_dependencies}}),/plugin dependency list/);
 const built=build(root),oldReport=read(path.join(root,built.details.report));delete oldReport.plugin_dependencies;const report=put(root,'production/runs/legacy-plugin-list.json',oldReport),legacy={...built,details:{report},artifacts:built.artifacts.map(item=>item.path===built.details.report?fileForTest(root,report):item)};assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('plugin dependency list')));
});
function fileForTest(root,relative){return {path:relative,sha256:hash(path.join(root,relative))};}
test('ordinary asset proofs require retained hashes and changed rights invalidate final ownership audit',()=>{
 let owned;const {root,built}=shippedFixture({setup:project=>{owned=ownedAsset(project);}});assert.equal(cli(root,'ready-check').ok,true);
 put(root,owned.license,'SIMULATED replaced permission proof');assert.equal(cli(root,'asset-check','--strict').ok,false);assert.equal(cli(root,'ready-check').ok,false);
 const ledger=read(path.join(root,'production/asset-ledger.json'));delete ledger.entries[0].license_sha256;put(root,'production/asset-ledger.json',ledger);assert.ok(cli(root,'asset-check','--strict').errors.some(error=>error.includes('retain the reviewed')));
 ledger.entries[0].license_sha256=hash(path.join(root,owned.license));put(root,'production/asset-ledger.json',ledger);assert.equal(cli(root,'asset-check','--strict').ok,true);assert.equal(cli(root,'ready-check').ok,false);assert.deepEqual(validateState(root,state(root)),[]);
 evidence(root,'asset-audit',{buildReceipt:built});assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'ownership-proof','--file',owned.license).license_sha256,hash(path.join(root,owned.license)));
});
test('ownership audit snapshots bind proofs build hashed input and chronology but not notes or unchanged rediscovery',()=>{
 const {root,items,ledger}=externalFixture(),built=build(root),audit=evidence(root,'asset-audit',{buildReceipt:built}),report=read(path.join(root,audit.details.report));
 exportedPackages(root,items);ledger.entries[0].notes='SIMULATED editorial note only';put(root,'production/asset-ledger.json',ledger);assert.deepEqual(validateReceipt(root,audit,{fresh:true}),[]);
 const captured=cli(root,'ownership-snapshot','--id',built.id,'--out','production/runs/current-ownership.json');assert.equal(captured.ownership_hash,report.ownership_hash);
 assert.throws(()=>evidence(root,'asset-audit',{buildReceipt:built,patch:{ownership_snapshot:null}}),/hashed artifact/);
 const noInput={...audit,inputs:audit.inputs.filter(item=>item.path!==report.ownership_snapshot)};assert.ok(validateReceipt(root,noInput,{fresh:true}).some(error=>error.includes('hashed input')));
 for(const patch of [{build_id:'other'},{recorded_at:'2099-01-01T00:00:00.000Z'}]){const snapshot=put(root,'production/runs/changed-ownership-'+cryptoId()+'.json',{...read(path.join(root,report.ownership_snapshot)),...patch});assert.throws(()=>evidence(root,'asset-audit',{buildReceipt:built,patch:{ownership_snapshot:snapshot},extraArtifacts:[snapshot]}),/changed|before the actual|hashed input/);}
 const old={...report};delete old.ownership_snapshot;delete old.ownership_hash;const oldPath=put(root,'production/runs/legacy-ownership.json',old),legacy={...audit,details:{report:oldPath},artifacts:audit.artifacts.map(item=>item.path===audit.details.report?fileForTest(root,oldPath):item)};assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('hashed artifact')));
});
test('signed-copy preparation is explicitly authorized isolated and refuses damaged or unselected setup',()=>{
 const {root,built}=signingFixture(),originalState=state(root),originalReport=read(path.join(root,built.details.report)),originalHash=hash(path.join(root,originalReport.output));
 assert.throws(()=>prepareSignedCopy(root,{id:built.id}),/explicit user approval/);assert.deepEqual(state(root),originalState);
 assert.throws(()=>prepareSignedCopy(root,{id:built.id,out:path.posix.dirname(originalReport.output),approver:'SIMULATED',reason:'SIMULATED',confirm:true}),/fresh separate/);
 const prepared=preparedSigning(root,built);assert.equal(hash(path.join(root,originalReport.output)),originalHash);assert.equal(hash(path.join(root,prepared.entry_point)),originalHash);assert.deepEqual(validateState(root,state(root)),[]);
 const prep=read(path.join(root,prepared.preparation));put(root,prepared.preparation,{...prep,directory:'Builds/unapproved'});assert.throws(()=>sealSignedCopy(root,{preparation:prepared.preparation},{verifySignature:simulatedSignature}),/damaged|authorization/);
 const unselected=fixture(),other=build(unselected,{bytes:simulatedPe()});assert.throws(()=>preparedSigning(unselected,other),/Select signing/);
});
test('signed copies retain originals and normal PE payloads then record genuine-shaped mock signature checks',()=>{
 for(const pe32 of [false,true]){
  const {root,built}=signingFixture(),originalReport=read(path.join(root,built.details.report)),prepared=preparedSigning(root,built),originalHash=hash(path.join(root,originalReport.output));
  const selected=pe32?['Game.exe','Library.dll']:['Game.exe'];for(const file of selected)simulatedSign(path.join(root,prepared.directory,file));
  const sealed=sealSignedCopy(root,{preparation:prepared.preparation,files:selected},{verifySignature:simulatedSignature}),copy=read(path.join(root,'production/evidence/'+sealed.build_id+'.json'));
  assert.equal(hash(path.join(root,originalReport.output)),originalHash);assert.deepEqual(validateReceipt(root,built,{fresh:true}),[]);assert.deepEqual(validateReceipt(root,copy,{fresh:true}),[]);assert.notEqual(copy.id,built.id);assert.equal(state(root).candidate_builds[target],undefined);
  cli(root,'candidate','--target',target,'--id',copy.id);const verified=verifySignedBuild(root,{id:copy.id},{verifySignature:simulatedSignature});assert.equal(verified.ok,true);const receipt=read(path.join(root,'production/evidence/'+verified.receipt_id+'.json'));assert.deepEqual(validateReceipt(root,receipt,{fresh:true}),[]);assert.equal(read(path.join(root,receipt.details.report)).runtime,'tool');
  if(pe32)assert.throws(()=>verifySignedBuild(root,{id:copy.id,files:'Game.exe'},{verifySignature:simulatedSignature}),/every selected/);
 }
});
test('signing rejects image changes layout changes and valid-looking proofs for wrong or invalid files',()=>{
 for(const change of ['image','content','extra','missing','invalid-status','wrong-path','wrong-hash']){
  const {root,built}=signingFixture(),prepared=preparedSigning(root,built);simulatedSign(path.join(root,prepared.entry_point));
  if(change==='image'){const bytes=fs.readFileSync(path.join(root,prepared.entry_point));bytes[600]^=1;fs.writeFileSync(path.join(root,prepared.entry_point),bytes);}
  if(change==='content')put(root,prepared.directory+'/Game_Data/content.bin','SIMULATED replaced content');if(change==='extra')put(root,prepared.directory+'/unexpected.bin','SIMULATED');if(change==='missing')fs.unlinkSync(path.join(root,prepared.directory,'Library.dll'));
  const verifySignature=file=>({...simulatedSignature(file),...(change==='invalid-status'?{status:'NotTrusted'}:change==='wrong-path'?{path:path.join(root,'different.exe')}:change==='wrong-hash'?{file_sha256:'0'.repeat(64)}:{})});
  assert.throws(()=>sealSignedCopy(root,{preparation:prepared.preparation},{verifySignature}),/image bytes|Non-selected|layout differs|Authenticode|different file/);assert.deepEqual(validateReceipt(root,built,{fresh:true}),[]);assert.ok(build(root,{bytes:simulatedPe()}).id);
 }
});
test('PE comparison supports zero alignment and rejects malformed or overlapping certificate layouts',()=>{
 const root=fixture();for(const tail of [0,1,7]){const original=put(root,'Builds/pe-'+tail+'/original.exe',simulatedPe({tail})),signed=put(root,'Builds/pe-'+tail+'/signed.exe',simulatedPe({tail}));simulatedSign(path.join(root,signed));assert.equal(sameSigningPayload(path.join(root,original),path.join(root,signed)),true);}
 const original=put(root,'Builds/bad-pe/original.exe',simulatedPe()),signed=put(root,'Builds/bad-pe/signed.exe',simulatedPe());simulatedSign(path.join(root,signed));const bytes=fs.readFileSync(path.join(root,signed));bytes.writeUInt32LE(512,128+24+144);put(root,signed,bytes);assert.throws(()=>sameSigningPayload(path.join(root,original),path.join(root,signed)),/certificate layout|overlaps/);
});
test('signature failures stay honest and explicit same-candidate rechecks resolve them without changing bytes',()=>{
 const {root,built}=signingFixture(),prepared=preparedSigning(root,built);simulatedSign(path.join(root,prepared.entry_point));const sealed=sealSignedCopy(root,{preparation:prepared.preparation},{verifySignature:simulatedSignature});cli(root,'candidate','--target',target,'--id',sealed.build_id);
 const failed=verifySignedBuild(root,{id:sealed.build_id},{verifySignature:file=>({...simulatedSignature(file),status:'NotTrusted'})});assert.equal(failed.ok,false);assert.ok(unresolvedFailures(root,state(root),target,sealed.build_id).some(receipt=>receipt.id===failed.receipt_id));const failedReport=read(path.join(root,read(path.join(root,'production/evidence/'+failed.receipt_id+'.json')).details.report));assert.equal(read(path.join(root,failedReport.signature_reports[0])).status,'NotTrusted');
 const passed=verifySignedBuild(root,{id:sealed.build_id,supersedes:[failed.receipt_id]},{verifySignature:simulatedSignature});assert.equal(passed.ok,true);assert.deepEqual(unresolvedFailures(root,state(root),target,sealed.build_id),[]);
 const retired=cli(root,'retire-evidence','--ids',built.id,'--approver','SIMULATED','--reason','SIMULATED explicit derivative recovery','--confirm-user-approval');assert.ok(retired.retired.includes(sealed.build_id)&&retired.retired.includes(failed.receipt_id)&&retired.retired.includes(passed.receipt_id));assert.deepEqual(validateState(root,state(root)),[]);
});
test('selecting a signed final candidate renews approvals and cannot inherit old player observations',()=>{
 const {root,built}=shippedFixture({profilePatch:{signing:true},buildOptions:{bytes:simulatedPe()}}),original=state(root),prepared=preparedSigning(root,built);simulatedSign(path.join(root,prepared.entry_point));const sealed=sealSignedCopy(root,{preparation:prepared.preparation},{verifySignature:simulatedSignature});
 cli(root,'candidate','--target',target,'--id',sealed.build_id);assert.equal(state(root).stage,'release-candidate');assert.equal(state(root).gates['ship-ready'].status,'pending');assert.deepEqual(state(root).gates.production,original.gates.production);assert.equal(cli(root,'ready-check').ok,false);assert.deepEqual(validateState(root,state(root)),[]);
});
test('runtime-sensitive release evidence refuses Editor-only runs while preserving legacy history and tool checks',()=>{
 const root=fixture(),s=state(root);Object.assign(s.profile,{saves:true,online:true,languages:['en','fr'],commercial_model:'iap'});put(root,'production/studio-state.json',s);saveFixture(root);const built=build(root);
 for(const kind of ['save-compatibility','network-security','localization','monetization','rollback']){
  assert.throws(()=>evidence(root,kind,{buildReceipt:built,patch:{runtime:'editor'}}),/built player/);const valid=evidence(root,kind,{buildReceipt:built}),old={...read(path.join(root,valid.details.report)),runtime:'editor'},report=put(root,'production/runs/legacy-editor-'+cryptoId()+'.json',old),legacy={...valid,details:{report},artifacts:valid.artifacts.map(item=>item.path===valid.details.report?fileForTest(root,report):item)};assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('built player')));
 }
 assert.ok(evidence(root,'signing',{buildReceipt:built}).id);assert.throws(()=>evidence(root,'signing',{buildReceipt:built,patch:{signature_reports:[]}}),/hashed Windows signature reports/);
});

test('installer rejects linked supporting destinations before any project write',{skip:!shellAvailable},()=>{
 for(const relative of ['production/install-conflicts','production/install-backups','tools/studio/install-manifest.json']){
  const root=fixture(),outside=fixture(),link=path.join(root,relative),destination=path.join(outside,'redirect');fs.mkdirSync(destination);fs.symlinkSync(destination,link,'junction');
  put(root,'tools/studio/guide.mjs','// SIMULATED preserve this modification');const before=fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8');
  try{const result=spawnSync(pwsh,['-NoProfile','-File',path.join(packageRoot,'scripts/install-unity-project.ps1'),'-ProjectPath',root,'-NodePath',process.execPath],{encoding:'utf8'});assert.notEqual(result.status,0);assert.match(result.stderr,/linked destination/);assert.deepEqual(fs.readdirSync(destination),[]);assert.equal(fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8'),before);if(!relative.endsWith('.json'))assert.equal(fs.existsSync(path.join(root,'tools/studio/install-manifest.json')),false);}
  finally{fs.unlinkSync(link);}
 }
});

test('hooks reject linked output folders and final destinations without changing their targets',()=>{
 for(const [folder,script,event,file]of [['audit','lifecycle-audit.mjs','SessionEnd','session-events.jsonl'],['session-notes','session-notes.mjs','PreCompact','SIMULATED.md']]){
  const root=fixture(),outside=fixture(),destination=path.join(outside,'redirect');fs.mkdirSync(destination);const link=path.join(root,'production',folder);
  const invoke=()=>spawnSync(process.execPath,[path.join(root,'.codex/hooks',script)],{cwd:root,input:JSON.stringify({cwd:root,turn_id:'SIMULATED',hook_event_name:event}),encoding:'utf8'});
  fs.symlinkSync(destination,link,'junction');try{const result=invoke();assert.notEqual(result.status,0);assert.match(result.stderr,/Linked path forbidden/);assert.deepEqual(fs.readdirSync(destination),[]);}finally{fs.unlinkSync(link);}
  const dangling=path.join(outside,'empty-target');fs.mkdirSync(dangling);fs.symlinkSync(dangling,link,'junction');fs.rmdirSync(dangling);
  try{assert.match(invoke().stderr,/Linked path forbidden/);}finally{fs.unlinkSync(link);}
  // A junction at the final destination exercises the same leaf guard without
  // requiring Windows file-symlink privileges on the machine running the suite.
  fs.mkdirSync(link);const external=put(outside,'redirect/keep.txt','SIMULATED ORIGINAL');fs.symlinkSync(destination,path.join(link,file),'junction');
  try{const result=invoke();assert.notEqual(result.status,0);assert.match(result.stderr,/Linked path forbidden/);assert.equal(fs.readFileSync(path.join(outside,external),'utf8'),'SIMULATED ORIGINAL');}finally{fs.unlinkSync(path.join(link,file));}
  assert.equal(invoke().status,0);assert.ok(fs.existsSync(path.join(link,file)));
 }
});

test('legacy updates without usable hash dictionaries preserve conflicts and dry runs',{skip:!shellAvailable},()=>{
 for(const files of [undefined,null,[], 'invalid']){
  const root=fixture(),original='// SIMULATED legacy user file';put(root,'tools/studio/guide.mjs',original);
  if(files!==undefined)put(root,'tools/studio/install-manifest.json',{version:'legacy',files});
  const invoke=extra=>spawnSync(pwsh,['-NoProfile','-File',path.join(packageRoot,'scripts/install-unity-project.ps1'),'-ProjectPath',root+path.sep,'-Mode','Update','-NodePath',process.execPath,...extra],{encoding:'utf8'});
  const dry=invoke(['-DryRun']);assert.equal(dry.status,0,dry.stderr);assert.equal(fs.existsSync(path.join(root,'production/install-conflicts')),false);
  const installed=invoke([]);assert.equal(installed.status,0,installed.stderr);assert.equal(fs.readFileSync(path.join(root,'tools/studio/guide.mjs'),'utf8'),original);
  const runs=fs.readdirSync(path.join(root,'production/install-conflicts'));assert.equal(runs.length,1);assert.equal(fs.readFileSync(path.join(root,'production/install-conflicts',runs[0],'tools/studio/guide.mjs'),'utf8'),fs.readFileSync(path.join(template,'tools/studio/guide.mjs'),'utf8'));
  assert.equal(read(path.join(root,'tools/studio/install-manifest.json')).version,read(path.join(packageRoot,'.codex-plugin/plugin.json')).version);
 }
});

test('specialty checks reject launch-only reports and missing plans but accept applicable coverage',()=>{
 const root=fixture(),s=state(root);s.profile.online=true;s.profile.commercial_model='iap';put(root,'production/studio-state.json',s);const built=build(root),catalog=read(path.join(root,'production/quality-scenarios.json'));
 for(const kind of ['rollback','network-security','monetization','accessibility','regression']){
  assert.throws(()=>evidence(root,kind,{buildReceipt:built,patch:{scenarios:[{id:'launch-only',expected:'SIMULATED launch',observed:'SIMULATED launched',result:'passed'}]}}),/missing required player scenario/);
  assert.ok(evidence(root,kind,{buildReceipt:built}).id);
  const missing=structuredClone(catalog);missing.scenarios=missing.scenarios.filter(item=>!item.applies_to?.includes(kind));put(root,'production/quality-scenarios.json',missing);assert.throws(()=>evidence(root,kind,{buildReceipt:built}),/Define required game-appropriate/);
  missing.scenarios.push({id:'custom-'+kind,required:true,applies_to:[kind],purpose:'SIMULATED actual game-specific '+kind+' acceptance'});put(root,'production/quality-scenarios.json',missing);assert.ok(evidence(root,kind,{buildReceipt:built}).id);
  missing.scenarios.at(-1).purpose='';put(root,'production/quality-scenarios.json',missing);assert.throws(()=>evidence(root,kind,{buildReceipt:built}),/concrete purpose/);put(root,'production/quality-scenarios.json',catalog);
 }
 const offline=fixture();assert.ok(!requirements(state(offline),'release-candidate').includes('network-security'));assert.ok(!requirements(state(offline),'release-candidate').includes('monetization'));
});

test('failed retries retain every attempt and only explicit passed rechecks clear each failure',()=>{
 const root=fixture(),built=build(root);cli(root,'candidate','--target',target,'--id',built.id);
 const scenario=(id,result)=>({id,expected:'SIMULATED expectation',observed:'SIMULATED observation',result});
 const first=evidence(root,'regression',{buildReceipt:built,result:'failed',patch:{scenarios:[scenario('failure-A','failed')]}}),second=evidence(root,'regression',{buildReceipt:built,result:'failed',supersedes:[first.id],patch:{scenarios:[scenario('failure-B','failed')]}});
 assert.deepEqual(second.supersedes,[]);assert.deepEqual(second.recheck_of,[first.id]);assert.deepEqual(unresolvedFailures(root,state(root),target,built.id).map(r=>r.id),[first.id,second.id]);
 assert.ok(validateReceipt(root,{...second,supersedes:[first.id]}).some(error=>error.includes('not a passed recheck')));
 const required=read(path.join(root,'production/quality-scenarios.json')).scenarios.filter(item=>item.applies_to?.includes('regression')).map(item=>scenario(item.id,'passed'));
 evidence(root,'regression',{buildReceipt:built,supersedes:[first.id],patch:{scenarios:[...required,scenario('failure-A','passed')]}});assert.deepEqual(unresolvedFailures(root,state(root),target,built.id).map(r=>r.id),[second.id]);
 assert.throws(()=>evidence(root,'regression',{buildReceipt:built,supersedes:[second.id],patch:{scenarios:required}}),/failure-B/);
 evidence(root,'regression',{buildReceipt:built,supersedes:[second.id],patch:{scenarios:[...required,scenario('failure-B','passed')]}});assert.deepEqual(unresolvedFailures(root,state(root),target,built.id),[]);assert.deepEqual(validateState(root,state(root)),[]);
});

test('failed retry links reject unrelated missing passed or wrong-candidate references',()=>{
 const root=fixture(),built=build(root),failed=evidence(root,'automated-tests',{buildReceipt:built,result:'failed'}),passed=evidence(root,'automated-tests',{buildReceipt:built}),replacement=build(root);
 for(const id of ['missing',passed.id])assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:built,result:'failed',supersedes:[id]}),/invalid recheck_of/);
 assert.throws(()=>evidence(root,'automated-tests',{buildReceipt:replacement,result:'failed',supersedes:[failed.id]}),/same build/);
 const retry=evidence(root,'automated-tests',{buildReceipt:built,result:'blocked',supersedes:[failed.id]});assert.deepEqual(retry.recheck_of,[failed.id]);
 const retired=cli(root,'retire-evidence','--ids',failed.id,'--approver','SIMULATED','--reason','SIMULATED approved damage recovery','--confirm-user-approval');assert.ok(retired.retired.includes(retry.id));
});

test('test wrapper preserves a second failed retry instead of losing its receipt',{skip:!shellAvailable},()=>{
 const root=fixture(),script=path.join(root,'tools/unity/run-unity-tests.ps1'),args=['-NoProfile','-File',script,'-ProjectPath',root+path.sep,'-UnityPath',path.join(packageRoot,'scripts/fixtures/mock-editor.ps1'),'-NodePath',process.execPath,'-Mode','editmode','-MinimumTests','2'];
 assert.notEqual(spawnSync(pwsh,args,{encoding:'utf8'}).status,0);const first=state(root).evidence[0];assert.ok(first);
 const retried=spawnSync(pwsh,[...args,'-Supersedes',first],{encoding:'utf8'});assert.notEqual(retried.status,0);const ids=state(root).evidence;assert.equal(ids.length,2,retried.stderr);const second=read(path.join(root,'production/evidence/'+ids[1]+'.json'));assert.equal(second.result,'failed');assert.deepEqual(second.recheck_of,[first]);assert.deepEqual(second.supersedes,[]);assert.deepEqual(validateState(root,state(root)),[]);
});

test('signature verifier preserves repeated failures then resolves both with an explicit real-shaped mock recheck',()=>{
 const {root,built}=signingFixture(),prepared=preparedSigning(root,built);simulatedSign(path.join(root,prepared.entry_point));const sealed=sealSignedCopy(root,{preparation:prepared.preparation},{verifySignature:simulatedSignature});cli(root,'candidate','--target',target,'--id',sealed.build_id);
 const invalid=file=>({...simulatedSignature(file),status:'NotTrusted'}),first=verifySignedBuild(root,{id:sealed.build_id},{verifySignature:invalid}),second=verifySignedBuild(root,{id:sealed.build_id,supersedes:[first.receipt_id]},{verifySignature:invalid});assert.equal(second.ok,false);
 assert.deepEqual(read(path.join(root,'production/evidence/'+second.receipt_id+'.json')).recheck_of,[first.receipt_id]);assert.equal(unresolvedFailures(root,state(root),target,sealed.build_id).length,2);
 const verified=verifySignedBuild(root,{id:sealed.build_id,supersedes:[first.receipt_id,second.receipt_id]},{verifySignature:simulatedSignature});assert.equal(verified.ok,true);assert.deepEqual(unresolvedFailures(root,state(root),target,sealed.build_id),[]);
});

test('test-time and build-time source drift retain failed receipts snapshots and logs',{skip:!shellAvailable},()=>{
 for(const operation of ['tests','build']){
  const root=fixture(),mock=fs.readFileSync(path.join(packageRoot,'scripts/fixtures/mock-editor.ps1'),'utf8'),marker=operation==='tests'?"if ($argsFromCaller -contains '-runTests') {":"[IO.File]::WriteAllBytes($output,[Text.Encoding]::UTF8.GetBytes('MZ SIMULATED NOT A REAL PLAYER'))";
  const changed=mock.replace(marker,marker+"\nSet-Content -LiteralPath (Join-Path $root 'Assets/SIMULATED-run-time-import.meta') -Value ('SIMULATED '+[Guid]::NewGuid().ToString('N'))");assert.notEqual(changed,mock);put(root,'tools/unity/SIMULATED-mutating-editor.ps1',changed);
  const args=['-NoProfile','-File',path.join(root,operation==='tests'?'tools/unity/run-unity-tests.ps1':'tools/unity/build-unity.ps1'),'-ProjectPath',root,'-UnityPath',path.join(root,'tools/unity/SIMULATED-mutating-editor.ps1'),'-NodePath',process.execPath,...(operation==='tests'?['-Mode','editmode']:['-BuildTarget',target,'-OutputPath','Builds/SIMULATED-drift/Game.exe'])];
  const result=spawnSync(pwsh,args,{encoding:'utf8'});assert.notEqual(result.status,0);assert.match(result.stderr,/source changed during execution/);const ids=state(root).evidence;assert.equal(ids.length,1,result.stderr);const receipt=read(path.join(root,'production/evidence/'+ids[0]+'.json'));assert.equal(receipt.result,'failed');
  const before=receipt.artifacts.find(item=>item.path.endsWith('/source.json')),after=receipt.artifacts.find(item=>item.path.endsWith('/post-source.json'));assert.ok(before&&after);assert.notEqual(read(path.join(root,before.path)).source_hash,read(path.join(root,after.path)).source_hash);assert.ok(receipt.artifacts.some(item=>item.path.endsWith('/unity.log')));assert.deepEqual(validateState(root,state(root)),[]);
 }
});

test('foundation reconciles actual Unity version and selected live-path readiness while batch stays optional',()=>{
 const root=fixture(),setup=read(path.join(root,'production/engine-setup.json'));assert.equal(cli(root,'foundation-check').ok,true);
 for(const selected of ['cli','mcp']){put(root,'production/engine-setup.json',{...setup,selected_path:selected});assert.equal(cli(root,'foundation-check').ok,false);}
 const connected=structuredClone(setup);connected.selected_path='cli';connected.cli={status:'connected',latest_status:'unknown',editor_connected:true,project_path:root};connected.pipeline={status:'installed',latest_status:'unknown'};put(root,'production/engine-setup.json',connected);assert.equal(cli(root,'foundation-check').ok,true);
 connected.pipeline.status='installed-not-connection-proof';put(root,'production/engine-setup.json',connected);assert.equal(cli(root,'foundation-check').ok,true);
 connected.cli.editor_connected=false;put(root,'production/engine-setup.json',connected);assert.equal(cli(root,'foundation-check').ok,false);connected.cli.editor_connected=true;connected.pipeline.status='missing';put(root,'production/engine-setup.json',connected);assert.equal(cli(root,'foundation-check').ok,false);
 connected.selected_path='mcp';connected.mcp={status:'connected',latest_status:'unknown',project_path:root};put(root,'production/engine-setup.json',connected);assert.equal(cli(root,'foundation-check').ok,true);connected.mcp.connected=false;put(root,'production/engine-setup.json',connected);assert.equal(cli(root,'foundation-check').ok,false);
 put(root,'production/engine-setup.json',setup);put(root,'ProjectSettings/ProjectVersion.txt','m_EditorVersion: 6000.SIMULATED-CHANGED\n');assert.equal(cli(root,'foundation-check').ok,false);put(root,'ProjectSettings/ProjectVersion.txt','m_EditorVersion: 6000.fixture\n');assert.equal(cli(root,'foundation-check').ok,true);
});

test('support review requires the launched release and an actual completed post-launch period',()=>{
 const early=fixture();assert.throws(()=>evidence(early,'support-review'),/current completed launch/);
 const {root,built}=shippedFixture({profilePatch:{live_service:true}});assert.throws(()=>evidence(root,'support-review'),/current completed launch/);
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED private test delivery','--confirm-user-approval');evidence(root,'distribution-verification',{buildReceipt:built});approve(root,'launch');
 const release=supportRelease(state(root));assert.ok(release);assert.throws(()=>evidence(root,'support-review',{patch:{release:{...release,launch_approval:'another-cycle'}}}),/current completed launch/);
 const before=new Date(Date.now()-60000).toISOString(),future=new Date(Date.now()+60000).toISOString();for(const patch of [{period_started_at:before},{period_ended_at:before},{period_ended_at:future}])assert.throws(()=>evidence(root,'support-review',{patch}),/post-launch review period/);
 const valid=evidence(root,'support-review');assert.deepEqual(validateReceipt(root,valid,{fresh:true}),[]);
 const oldReport={...read(path.join(root,valid.details.report))};delete oldReport.release;delete oldReport.period_started_at;delete oldReport.period_ended_at;const report=put(root,'production/runs/SIMULATED-legacy-support.json',oldReport),legacy={...valid,details:{report},artifacts:valid.artifacts.map(item=>item.path===valid.details.report?fileForTest(root,report):item)};assert.deepEqual(validateReceipt(root,legacy,{fresh:false}),[]);assert.ok(validateReceipt(root,legacy,{fresh:true}).some(error=>error.includes('current completed launch')));
 approve(root,'live');assert.equal(state(root).stage,'complete');
});

test('lost-metadata live recovery clears through the same normal project-scoped support review',()=>{
 const {root,built}=shippedFixture({profilePatch:{live_service:true},setup(root){const damaged=evidence(root,'concept-brief');put(root,'production/evidence/'+damaged.id+'.json','{ SIMULATED unreadable record');cli(root,'retire-evidence','--ids',damaged.id,'--approver','SIMULATED','--reason','SIMULATED approved lost-metadata recovery','--confirm-user-approval');}});
 const duty=state(root).decisions.find(item=>item.criterion==='recheck:support-review');assert.ok(duty);assert.equal(duty.scope,'project');assert.equal(cli(root,'next').kind,'publication-choice');
 cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED authorized private delivery','--confirm-user-approval');evidence(root,'distribution-verification',{buildReceipt:built});approve(root,'launch');assert.equal(cli(root,'next').kind,'recovery-recheck');evidence(root,'support-review');assert.equal(recoveryRechecks(root,state(root)).length,0);approve(root,'live');assert.equal(state(root).stage,'complete');
});

test('completion checks share one source scan per operation and detect later mutations',()=>{
 const root=fixture(),features=Array.from({length:12},(_,i)=>'feature-'+i),contents=features.map((_,i)=>'content-'+i),s=state(root);s.scope.must_have=features;put(root,'production/studio-state.json',s);const story=put(root,'production/stories/all.md','# SIMULATED story\n');
 const items=features.map(feature_id=>({feature_id,player_acceptance:['SIMULATED complete '+feature_id],stories:[story],acceptance:[],playtests:[],builds:[],gates:['production']}));put(root,'production/traceability.json',{items});const content=contents.map(id=>({id,required:true,status:'complete',paths:['Assets/_Game/Runtime/CodexGameStudio.Runtime.asmdef'],acceptance:[]}));put(root,'production/content-inventory.json',{entries:content});
 const sentinel=put(root,'Assets/SIMULATED-source.bin',Buffer.alloc(1024*1024,42)),built=build(root);cli(root,'candidate','--target',target,'--id',built.id);const bugs=features.map((_,i)=>({id:'bug-'+i,severity:'minor',status:'verified',owner:'SIMULATED',summary:'SIMULATED fixed bug '+i,target,found_build_id:built.id,reproduction:['SIMULATED step '+i],expected:'SIMULATED expected result',verification:null}));put(root,'production/defects.json',{items:bugs});const bugIds=bugs.map(item=>item.id),coverage=['editmode','playmode'].map(mode=>({mode,test_case:'SIMULATED',feature_ids:features,content_ids:contents,defect_ids:bugIds}));
 const tests=evidence(root,'automated-tests',{buildReceipt:built,patch:{covered_feature_ids:features,covered_content_ids:contents,covered_defect_ids:bugIds,coverage}}),journey=evidence(root,'player-journey',{buildReceipt:built,patch:{covered_feature_ids:features,covered_content_ids:contents,covered_defect_ids:bugIds}});for(const item of items)Object.assign(item,{acceptance:[tests.id],playtests:[journey.id],builds:[built.id]});put(root,'production/traceability.json',{items});for(const item of content)item.acceptance=[journey.id];put(root,'production/content-inventory.json',{entries:content});for(const bug of bugs)bug.verification=journey.id;put(root,'production/defects.json',{items:bugs});
 const originalOpen=fs.openSync;let reads=0;fs.openSync=function(file,...args){if(path.resolve(String(file))===path.resolve(root,sentinel))reads++;return originalOpen.call(this,file,...args);};
 try{for(const command of ['trace-check','content-check','defect-check']){reads=0;const result=cli(root,command,'--strict');assert.equal(result.ok,true,JSON.stringify(result));assert.equal(reads,1,command+' should read source once');}put(root,sentinel,Buffer.alloc(1024*1024,43));for(const command of ['trace-check','content-check','defect-check']){reads=0;assert.equal(cli(root,command,'--strict').ok,false);assert.equal(reads,1);}}finally{fs.openSync=originalOpen;}
});

test('an unreadable post-run source still retains a failed run without inventing a snapshot',{skip:!shellAvailable},()=>{
 const root=fixture(),mock=fs.readFileSync(path.join(packageRoot,'scripts/fixtures/mock-editor.ps1'),'utf8'),marker="if ($argsFromCaller -contains '-runTests') {",changed=mock.replace(marker,marker+"\nSet-Content -LiteralPath (Join-Path $root 'Packages/manifest.json') -Value '{ SIMULATED unreadable package input'");assert.notEqual(changed,mock);put(root,'tools/unity/SIMULATED-unreadable-source.ps1',changed);
 const result=spawnSync(pwsh,['-NoProfile','-File',path.join(root,'tools/unity/run-unity-tests.ps1'),'-ProjectPath',root,'-UnityPath',path.join(root,'tools/unity/SIMULATED-unreadable-source.ps1'),'-NodePath',process.execPath,'-Mode','editmode'],{encoding:'utf8'});assert.notEqual(result.status,0);assert.match(result.stderr,/Could not verify source after execution/);assert.equal(state(root).evidence.length,1,result.stderr);const receipt=read(path.join(root,'production/evidence/'+state(root).evidence[0]+'.json'));assert.equal(receipt.result,'failed');assert.ok(receipt.artifacts.some(item=>item.path.endsWith('/source.json')));assert.equal(receipt.artifacts.some(item=>item.path.endsWith('/post-source.json')),false);assert.deepEqual(validateState(root,state(root)),[]);
});

test('project single-mode failures stop readiness guidance and publication until the matching recheck',()=>{
 for(const kind of ['tests-editmode','tests-playmode','automated-tests']){
  const {root}=shippedFixture();assert.equal(cli(root,'ready-check').ok,true);
  const failed=evidence(root,kind,{result:'failed',patch:{failures:['SIMULATED failed assertion']}});
  assert.equal(failed.target,'project');assert.equal(failed.build_id,null);assert.equal(failed.source_hash,sourceIdentity(root));
  assert.equal(cli(root,'ready-check').ok,false);const next=cli(root,'next');assert.equal(next.kind,'failed-check');assert.equal(next.gate,'vertical-slice');assert.ok(next.failure_ids.includes(failed.id));
  assert.throws(()=>cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED must refuse failed tests','--confirm-user-approval'),/failed check/);
  const wrong=kind==='tests-editmode'?'tests-playmode':'tests-editmode';assert.throws(()=>evidence(root,wrong,{supersedes:[failed.id]}),/invalid supersedes/);
  assert.equal(cli(root,'ready-check').ok,false);evidence(root,kind,{supersedes:[failed.id]});assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');
  if(kind!=='automated-tests'){const again=evidence(root,kind,{result:'failed'});evidence(root,'automated-tests',{supersedes:[again.id]});assert.equal(cli(root,'ready-check').ok,true);}
 }
});

test('deferred feature records stay out of release completion and verification definitions',()=>{
 const {root,built}=shippedFixture(),trace=read(path.join(root,'production/traceability.json'));
 const deferred={feature_id:'future-photo-mode',release_scope:'deferred',player_acceptance:['SIMULATED future photo behavior'],stories:[],acceptance:[],playtests:[],builds:[],gates:[]};
 trace.items.push(deferred);put(root,'production/traceability.json',trace);
 assert.equal(cli(root,'requirements-check').ok,true);assert.equal(cli(root,'trace-check','--strict').ok,true);assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');
 deferred.player_acceptance=['SIMULATED revised future idea'];deferred.stories=['production/stories/not-written-yet.md'];put(root,'production/traceability.json',trace);
 assert.equal(cli(root,'requirements-check').ok,true);assert.equal(cli(root,'ready-check').ok,true);
 deferred.release_scope='current';put(root,'production/traceability.json',trace);assert.equal(cli(root,'requirements-check').ok,false);assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'trace-check','--strict').ok,false);
 cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED explicitly select photo feature for this release','--confirm-user-approval');assert.equal(cli(root,'ready-check').ok,false);assert.equal(cli(root,'next').kind,'trace-repair');
 deferred.release_scope='deferred';trace.items[0].release_scope='deferred';put(root,'production/traceability.json',trace);
 assert.match(cli(root,'requirements-check').errors.join(' '),/must-have cannot be deferred/);assert.equal(cli(root,'trace-check','--strict').ok,false);assert.equal(cli(root,'next').kind,'requirements-repair');assert.deepEqual(validateState(root,state(root)),[]);
 trace.items[0].release_scope='current';deferred.release_scope='mistyped';put(root,'production/traceability.json',trace);assert.equal(cli(root,'trace-check','--strict').ok,false);assert.equal(cli(root,'requirements-check').ok,false);
 deferred.release_scope='deferred';trace.items[0].release_scope='current';put(root,'production/traceability.json',trace);assert.ok(built.id);assert.equal(cli(root,'requirements-check').ok,false,'removing a selected feature still needs approval');
});

test('selected optional features require acceptance and current candidate completion',()=>{
 const root=fixture(),trace=read(path.join(root,'production/traceability.json'));trace.items.push({feature_id:'optional-selected',release_scope:'current',stories:[],acceptance:[],playtests:[],builds:[],gates:['production']});put(root,'production/traceability.json',trace);
 assert.throws(()=>cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED missing optional acceptance','--confirm-user-approval'),/player acceptance/);
 trace.items[1].player_acceptance=['SIMULATED selected optional behavior'];put(root,'production/traceability.json',trace);assert.equal(cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED choose optional behavior','--confirm-user-approval').ok,true);assert.equal(cli(root,'trace-check','--strict').ok,false);
});

test('selected live integration requires its own exact project handshake while batch stays optional',()=>{
 const root=fixture(),other=fixture(),base=read(path.join(root,'production/engine-setup.json'));
 for(const selected_path of ['cli','mcp']){
  const setup=structuredClone(base);setup.selected_path=selected_path;setup.pipeline.status='installed';setup[selected_path]={status:'connected',latest_status:'unknown',connected:true,editor_connected:true};
  for(const project_path of [undefined,'relative/project',other,path.join(root,'missing')]){setup[selected_path].project_path=project_path;put(root,'production/engine-setup.json',setup);assert.equal(cli(root,'foundation-check').ok,false,String(project_path));}
  for(const project_path of [root,root+path.sep]){setup[selected_path].project_path=project_path;put(root,'production/engine-setup.json',setup);assert.equal(cli(root,'foundation-check').ok,true);}
  setup[selected_path].project_path=other;setup.selected_path='batch';put(root,'production/engine-setup.json',setup);assert.equal(cli(root,'foundation-check').ok,true);
 }
});

test('direct C# exports and output guards reject linked destinations and preserve existing files',{skip:!shellAvailable},()=>{
 const compiler=path.join(packageRoot,'scripts/fixtures/compile-build-helper.ps1');
 const invoke=(root,destination,area='')=>{
  const script=put(root,'tools/SIMULATED-csharp-export.ps1',`#requires -Version 7.2\nparam([string]$Compiler,[string]$Source,[string]$Root,[string]$Destination,[string]$Area)\n$ErrorActionPreference='Stop'\n. $Compiler -SourcePath $Source\n[UnityEngine.Application]::dataPath=Join-Path $Root 'Assets'\n$package=[UnityEditor.PackageManager.PackageInfo]::new();$package.name='com.example.output';$package.version='SIMULATED';$package.resolvedPath=Join-Path $Root 'Packages/com.example.output';$package.source=[UnityEditor.PackageManager.PackageSource]::Embedded\n[UnityEditor.PackageManager.PackageInfo]::packages=@($package)\nif ($Area) { $method=[CodexGameStudio.Editor.StudioBuild].GetMethod('CheckedOutput',[Reflection.BindingFlags]'NonPublic,Static');$null=$method.Invoke($null,@($Destination,$Area)) } else { [CodexGameStudio.Editor.StudioBuild]::ExportPackagesToReport($Destination) }\n`);
  return spawnSync(pwsh,['-NoProfile','-File',path.join(root,script),'-Compiler',compiler,'-Source',path.join(root,'Assets/Editor/StudioBuild.cs'),'-Root',root,'-Destination',destination,...(area?['-Area',area]:[])],{encoding:'utf8',windowsHide:true});
 };
 for(const relative of ['production/runs','production/runs/SIMULATED-export/package-metadata','production/runs/SIMULATED-export/package-metadata/com.example.output','production/runs/SIMULATED-export/packages.json','Builds']){
  const root=fixture(),outside=fixture(),redirect=path.join(outside,'redirect'),link=path.join(root,relative);fs.mkdirSync(redirect);fs.mkdirSync(path.dirname(link),{recursive:true});fs.symlinkSync(redirect,link,'junction');put(root,'Packages/com.example.output/package.json',{name:'com.example.output',version:'SIMULATED'});
  try{const result=invoke(root,path.join(root,relative==='Builds'?'Builds/SIMULATED/Game.exe':'production/runs/SIMULATED-export/packages.json'),relative==='Builds'?'Builds':'');assert.notEqual(result.status,0);assert.match(result.stderr,/Linked output paths/);assert.deepEqual(fs.readdirSync(redirect),[]);}finally{fs.unlinkSync(link);}
 }
 const root=fixture(),outside=fixture();put(root,'Packages/com.example.output/package.json',{name:'com.example.output',version:'SIMULATED'});
 const report=path.join(root,'production/runs/SIMULATED-normal/nested/packages.json');const normal=invoke(root,report);assert.equal(normal.status,0,normal.stderr);assert.ok(fs.existsSync(report));assert.ok(fs.existsSync(path.join(path.dirname(report),'package-metadata/com.example.output/package.json')));
 const original=fs.readFileSync(report,'utf8'),again=invoke(root,report);assert.notEqual(again.status,0);assert.equal(fs.readFileSync(report,'utf8'),original);
 const escaped=path.join(outside,'production/runs/SIMULATED/packages.json');assert.notEqual(invoke(root,escaped).status,0);assert.equal(fs.existsSync(escaped),false);
});

test('managed tests preserve attempts when acceptance scenarios defects or coverage change mid-run',{skip:!shellAvailable},()=>{
 const mock=path.join(packageRoot,'scripts/fixtures/mock-editor.ps1'),original=fs.readFileSync(mock,'utf8');
 const mutations={
  acceptance:"$file=Join-Path $root 'production/traceability.json';$doc=Get-Content -Raw -LiteralPath $file | ConvertFrom-Json;$doc.items[0].player_acceptance=@('SIMULATED changed acceptance during run');$doc | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $file",
  scenarios:"$file=Join-Path $root 'production/quality-scenarios.json';$doc=Get-Content -Raw -LiteralPath $file | ConvertFrom-Json;$doc.scenarios+=@{id='SIMULATED-added';required=$true;applies_to=@('tests-editmode');purpose='SIMULATED added mid-run'};$doc | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $file",
  defects:"$file=Join-Path $root 'production/defects.json';$doc=Get-Content -Raw -LiteralPath $file | ConvertFrom-Json;$doc.items[0].expected='SIMULATED changed bug expectation';$doc | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $file",
  coverage:"Remove-Item -LiteralPath (Join-Path $root 'production/test-coverage.json')",
  malformed:"Set-Content -LiteralPath (Join-Path $root 'production/traceability.json') -Value '{ SIMULATED unreadable current definitions'",
  missing:"Remove-Item -LiteralPath (Join-Path $root 'production/quality-scenarios.json')",
  notes:"$file=Join-Path $root 'production/traceability.json';$doc=Get-Content -Raw -LiteralPath $file | ConvertFrom-Json;$doc.items[0] | Add-Member -NotePropertyName notes -NotePropertyValue 'SIMULATED administrative note';$doc | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $file"
 };
 for(const [kind,mutation]of Object.entries(mutations)){
  const root=fixture(),coverage={schema_version:1,entries:[{mode:'editmode',test_case:'SIMULATED',feature_ids:['core-loop'],content_ids:[],defect_ids:['SIMULATED-bug']}]};put(root,'production/test-coverage.json',coverage);put(root,'production/defects.json',{items:[{id:'SIMULATED-bug',target,found_build_id:'SIMULATED-old',summary:'SIMULATED bug',reproduction:['SIMULATED step'],expected:'SIMULATED original result',severity:'minor',status:'open',owner:'SIMULATED'}]});
  cli(root,'approve-requirements','--approver','SIMULATED','--reason','SIMULATED approved pre-run definitions','--confirm-user-approval');
  const modified=original.replace("if ($argsFromCaller -contains '-runTests') {","if ($argsFromCaller -contains '-runTests') {\n"+mutation);assert.notEqual(modified,original);put(root,'tools/unity/SIMULATED-input-drift.ps1',modified);
  const args=['-NoProfile','-File',path.join(root,'tools/unity/run-unity-tests.ps1'),'-ProjectPath',root,'-UnityPath',path.join(root,'tools/unity/SIMULATED-input-drift.ps1'),'-NodePath',process.execPath,'-Mode','editmode'],result=spawnSync(pwsh,args,{encoding:'utf8',windowsHide:true});
  assert.equal(result.status===0,kind==='notes',result.stderr);assert.equal(state(root).evidence.length,1,result.stderr);const receipt=read(path.join(root,'production/evidence/'+state(root).evidence[0]+'.json')),report=read(path.join(root,receipt.details.report));assert.equal(receipt.result,kind==='notes'?'passed':'failed');
  const post=read(path.join(root,path.posix.dirname(receipt.details.report)+'/post-source.json'));assert.equal(post.source_hash,receipt.source_hash);assert.ok(receipt.artifacts.some(item=>item.path.endsWith('/editmode/results.xml')));assert.ok(receipt.inputs.some(item=>item.path.endsWith('/coverage.json')));assert.deepEqual(validateState(root,state(root)),[]);
  if(kind!=='notes')assert.match(report.failures.join(' '),/verification inputs|Verification requirements changed|ENOENT/);
  if(kind==='acceptance'){const retry=spawnSync(pwsh,['-NoProfile','-File',path.join(root,'tools/unity/run-unity-tests.ps1'),'-ProjectPath',root,'-UnityPath',mock,'-NodePath',process.execPath,'-Mode','editmode','-Prepared','-Supersedes',receipt.id],{encoding:'utf8',windowsHide:true});assert.equal(retry.status,0,retry.stderr);const passed=read(path.join(root,'production/evidence/'+state(root).evidence.at(-1)+'.json'));assert.equal(passed.result,'passed');assert.deepEqual(passed.supersedes,[receipt.id]);}
 }
});

test('signature verification preserves a failed attempt when its planned scenarios change',()=>{
 const {root,built}=signingFixture(),prepared=preparedSigning(root,built);simulatedSign(path.join(root,prepared.entry_point));const sealed=sealSignedCopy(root,{preparation:prepared.preparation},{verifySignature:simulatedSignature});
 const result=verifySignedBuild(root,{id:sealed.build_id},{verifySignature:file=>{const quality=read(path.join(root,'production/quality-scenarios.json'));quality.scenarios.push({id:'SIMULATED-signing-added',required:true,applies_to:['signing'],purpose:'SIMULATED changed planned verification'});put(root,'production/quality-scenarios.json',quality);return simulatedSignature(file);}});
 assert.equal(result.ok,false);assert.match(result.errors.join(' '),/Verification requirements changed/);const receipt=read(path.join(root,'production/evidence/'+result.receipt_id+'.json'));assert.equal(receipt.result,'failed');assert.ok(receipt.artifacts.some(item=>item.path.endsWith('/requirements.json')));assert.deepEqual(validateState(root,state(root)),[]);
});

test('stale or moved package facts produce a refresh action and preserve release progress',()=>{
 const {root}=shippedFixture({setup(root){const id='com.unity.test-framework',location=path.join(root,'Library/PackageCache/'+id);put(root,'Library/PackageCache/'+id+'/package.json',{name:id,version:'fixture-only'});exportedPackages(root,[{name:id,version:'fixture-only',source:'registry',resolved_path:location}]);}});
 const id='com.unity.test-framework',location=path.join(root,'Library/PackageCache/'+id),before=fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8');assert.equal(cli(root,'next').kind,'publication-choice');
 put(root,'Library/PackageCache/'+id+'/package.json',{name:id,version:'fixture-only',description:'SIMULATED refreshed cache metadata'});
 assert.deepEqual(validateState(root,state(root)),[]);const refresh=cli(root,'next');assert.equal(refresh.kind,'package-refresh');assert.equal(refresh.owner,'Codex');assert.equal(fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8'),before);assert.notEqual(refresh.kind,'recovery');
 exportedPackages(root,[{name:id,version:'fixture-only',source:'registry',resolved_path:location}]);assert.equal(cli(root,'next').kind,'publication-choice');assert.equal(cli(root,'ready-check').ok,true);
 const moved=location+'-moved';fs.renameSync(location,moved);assert.equal(cli(root,'next').kind,'package-refresh');exportedPackages(root,[{name:id,version:'fixture-only',source:'registry',resolved_path:moved}]);assert.equal(cli(root,'ready-check').ok,true);assert.equal(cli(root,'next').kind,'publication-choice');assert.equal(fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8'),before);
 const built=read(path.join(root,'production/evidence/'+state(root).candidate_builds[target]+'.json'));cli(root,'begin-launch','--approver','SIMULATED','--reason','SIMULATED authorized delivery','--confirm-user-approval');evidence(root,'distribution-verification',{buildReceipt:built});approve(root,'launch');assert.equal(state(root).stage,'complete');
 const completed=fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8');fs.renameSync(moved,moved+'-archived');assert.equal(cli(root,'next').kind,'complete');assert.equal(fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8'),completed,'completed workflow must not restart package work automatically');
});

test('studio tools stop at nested engine boundaries without modifying the parent',()=>{
 const root=fixture(),original=fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8');
 for(const engine of ['Unreal','Unity','ambiguous']){
  const child=path.join(root,'nested-'+engine);fs.mkdirSync(child);
  if(engine!=='Unity'){put(child,'Nested.uproject','{}');put(child,'production/studio-state.md','- Current stage: SIMULATED Unreal');}
  if(engine!=='Unreal'){fs.mkdirSync(path.join(child,'Assets'));put(child,'Packages/manifest.json',{dependencies:{}});put(child,'ProjectSettings/ProjectVersion.txt','m_EditorVersion: fixture');}
  if(engine==='Unreal')put(child,'production/studio-state.json',state(root)); // Wrong-engine state must not override the descriptor.
  for(const command of [['record-decision','--kind','scope','--gate','concept','--approver','SIMULATED','--reason','SIMULATED boundary'],['snapshot','--out','production/should-not-exist.json']]){
   assert.throws(()=>cli(child,...command),/Unity tools require|Unity project has no studio state/);
   assert.equal(fs.readFileSync(path.join(root,'production/studio-state.json'),'utf8'),original);
   assert.ok(!fs.existsSync(path.join(root,'production/should-not-exist.json')));
  }
 }
 const nested=path.join(root,'Assets','ordinary folder');fs.mkdirSync(nested);
 assert.equal(cli(nested,'record-decision','--kind','scope','--gate','concept','--approver','SIMULATED','--reason','SIMULATED ordinary folder').ok,true);
 assert.equal(state(root).revision,JSON.parse(original).revision+1);
});

test('installed hook commands and direct handlers stop at engine boundaries',{skip:!shellAvailable},()=>{
 const root=fixture(),doc=read(path.join(root,'.codex/hooks.json')),before=hash(path.join(root,'production/studio-state.json'));
 for(const engine of ['Unreal','Unity']){
  const child=path.join(root,'nested '+engine);fs.mkdirSync(child);
  if(engine==='Unreal'){put(child,'Game.uproject','{}');put(child,'production/studio-state.md','- Current stage: SIMULATED');}
  else{fs.mkdirSync(path.join(child,'Assets'));put(child,'Packages/manifest.json',{dependencies:{}});put(child,'ProjectSettings/ProjectVersion.txt','m_EditorVersion: fixture');}
  for(const [event,groups]of Object.entries(doc.hooks))for(const group of groups)for(const hook of group.hooks){
   const result=spawnSync(pwsh,['-NoProfile','-Command',hook.commandWindows],{cwd:child,input:JSON.stringify({cwd:child,hook_event_name:event}),encoding:'utf8'});
   assert.equal(result.status,0,result.stderr);assert.equal(result.stdout,'');
  }
  for(const [handler,event]of [['session-notes','PreCompact'],['lifecycle-audit','SessionEnd'],['post-change-check','PostToolUse']]){
   const result=spawnSync(process.execPath,[path.join(root,'.codex/hooks/'+handler+'.mjs')],{cwd:child,input:JSON.stringify({cwd:child,hook_event_name:event}),encoding:'utf8'});
   assert.equal(result.status,0,result.stderr);assert.equal(result.stdout,'');
  }
 }
 assert.equal(hash(path.join(root,'production/studio-state.json')),before);
 assert.ok(!fs.existsSync(path.join(root,'production/session-notes')));
 assert.ok(!fs.existsSync(path.join(root,'production/audit')));
});

test('installation inspection rejects candidate aliases and retains physical identities',()=>{
 const root=fixture(),outside=fixture(),built=build(root,{extras:{'Game_Data/data.bin':'SIMULATED data'}}),report=read(path.join(root,built.details.report)),source=path.join(root,path.posix.dirname(report.output));
 const alias=path.join(outside,'project-alias');fs.symlinkSync(root,alias,'junction');
 try{
  for(const install of [path.join(alias,path.posix.dirname(report.output)),path.join(alias,'Builds'),path.join(alias,path.posix.dirname(report.output),'Game_Data')]){
   assert.throws(()=>inspectInstallation(root,{id:built.id,install,userData:'SIMULATED',out:'production/runs/rejected-alias'}),/physical directories overlap/);
   assert.ok(!fs.existsSync(path.join(root,'production/runs/rejected-alias')));
  }
  const separate=path.join(outside,'independent-install');fs.cpSync(source,separate,{recursive:true});
  const installed=inspectInstallation(root,{id:built.id,install:separate,userData:'SIMULATED isolated profile'}),inventory=read(path.join(root,installed.installation.inventory));
  assert.equal(inventory.physical_root,fs.realpathSync.native(separate));
  assert.equal(inventory.candidate_physical_root,fs.realpathSync.native(source));
  assert.equal(installed.installation.root,inventory.physical_root);
  const proof=evidence(root,'package-verification',{buildReceipt:built,patch:{installation:installed.installation},extraArtifacts:installed.artifacts});
  assert.deepEqual(validateReceipt(root,proof,{fresh:true}),[]);
  fs.renameSync(separate,path.join(outside,'moved-install'));
  assert.deepEqual(validateReceipt(root,proof,{fresh:true}),[]); // Retained proof does not require keeping the external installation.
 }finally{fs.unlinkSync(alias);}
});

test('fresh delivery rejects aliased or missing physical identities while legacy history stays readable',()=>{
 const root=fixture(),built=build(root),report=read(path.join(root,built.details.report)),outside=fixture(),alias=path.join(outside,'project-alias');fs.symlinkSync(root,alias,'junction');
 try{
  assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,mutatePackage:(r,proof)=>{
   const install=path.join(alias,path.posix.dirname(report.output)),inventory=read(path.join(r,proof.installation.inventory));
   proof.installation.root=install;proof.installation.launched_executable=path.join(install,'Game.exe');
   Object.assign(inventory,{root:install,physical_root:install});put(r,proof.installation.inventory,inventory);
  }}),/physical directories overlap/);
  assert.throws(()=>evidence(root,'package-verification',{buildReceipt:built,mutatePackage:(r,proof)=>{
   const inventory=read(path.join(r,proof.installation.inventory));inventory.physical_root=inventory.candidate_physical_root;put(r,proof.installation.inventory,inventory);
  }}),/physical directory overlaps candidate|inspected physical directory/);
  const proof=evidence(root,'package-verification',{buildReceipt:built}),data=read(path.join(root,proof.details.report)),inventoryFile=path.join(root,data.installation.inventory),inventory=read(inventoryFile);
  delete inventory.physical_root;delete inventory.candidate_physical_root;put(root,data.installation.inventory,inventory);
  const historical=structuredClone(proof);historical.artifacts.find(item=>item.path===data.installation.inventory).sha256=hash(inventoryFile);
  assert.deepEqual(validateReceipt(root,historical,{fresh:false}),[]);
  assert.ok(validateReceipt(root,historical,{fresh:true}).some(error=>error.includes('Repeat installation inspection')));
 }finally{fs.unlinkSync(alias);}
});
