import crypto from 'node:crypto';
import fs from 'node:fs';
import {read,inside,hash,fileEntry,sourceIdentity,stageIndex,schemaErrors,stateSchema} from './lib.mjs';
import {executionKinds} from './evidence.mjs';
import {publicationAuthorization} from './delivery.mjs';

// Completion links change during work; player-facing definitions do not.
const ordered=value=>Array.isArray(value)?value.map(ordered):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])])):value;
export const definitionHash=value=>crypto.createHash('sha256').update(JSON.stringify(ordered(value))).digest('hex');
const order=(a,b)=>a<b?-1:a>b?1:0;
const byKey=(items,key)=>[...items].sort((a,b)=>order(String(a[key]),String(b[key])));
const definitions=(items,id,omit)=>byKey(items.map(item=>Object.fromEntries(Object.entries(item).filter(([key])=>!omit.includes(key)))),id);
const scenarioDefinition=item=>{
 // Earlier filters also understood one exact kind string. Keep that intact
 // historical meaning when the current catalog is repaired to a typed list.
 const targets=typeof item.applies_to==='string'&&executionKinds.includes(item.applies_to)&&item.applies_to!=='build'?[item.applies_to]:item.applies_to;
 return Array.isArray(targets)?{...item,applies_to:[...targets].sort()}:item;
};
// These tables were already sorted collections, never ordered player steps.
// Normalize intact retained tables in memory so a locale/order-only change
// does not request new scope approval or rewrite earlier snapshots.
function comparableDefinitions(value){
 const result={...value};
 for(const [key,id]of [['scenarios','id'],['features','feature_id'],['content','id'],['defects','id']])if(Array.isArray(value[key]))result[key]=byKey(value[key],id);
 if(Array.isArray(result.scenarios))result.scenarios=result.scenarios.map(scenarioDefinition);
 if(Array.isArray(result.content))result.content=result.content.map(item=>Array.isArray(item.files)?{...item,files:byKey(item.files,'path')}:item);
 if(Array.isArray(value.saves?.fixtures))result.saves={...value.saves,fixtures:byKey(value.saves.fixtures,'path')};
 if(Array.isArray(value.hardware?.profiles))result.hardware={...value.hardware,profiles:byKey(value.hardware.profiles,'id')};
 return result;
}
export const sameVerificationDefinitions=(left,right)=>definitionHash(comparableDefinitions(left))===definitionHash(comparableDefinitions(right));
export function verificationRequirementsMatch(root,state,kind,report){
 const current=observationRequirements(root,state,kind,report);
 if(definitionHash(current)===report.requirements_hash)return true;
 if(!report.requirements_snapshot)return false;
 const saved=read(inside(root,report.requirements_snapshot));
 return saved.schema_version===2&&saved.type==='verification-requirements'&&saved.kind===kind&&saved.target===report.target&&saved.build_id===(report.build_id||null)&&saved.source_hash===report.source_hash&&saved.requirements_hash===report.requirements_hash&&definitionHash(saved.definitions)===saved.requirements_hash&&sameVerificationDefinitions(current,saved.definitions);
}
const text=value=>typeof value==='string'&&!!value.trim()&&!['todo','tbd','unknown','undecided'].includes(value.trim().toLowerCase());
const normalize=value=>value.trim().replace(/\s+/g,' ');
// Bind only the acceptance section, not task notes, evidence links or file locations.
export function storyAcceptance(markdown){
 const lines=markdown.replace(/\r\n/g,'\n').split('\n'),criteria=[];
 for(let i=0;i<lines.length;i++){
  const bullet=lines[i].match(/^(\s*)[-*+]\s+(?:\*\*)?Acceptance criteria(?:\*\*)?\s*:\s*(.*)$/i);
  const heading=lines[i].match(/^(#{1,6})\s+Acceptance criteria\s*:?\s*#*\s*$/i);
  if(!bullet&&!heading)continue;
  const section=bullet?[bullet[2]]:[];
  while(i+1<lines.length){
   const next=lines[i+1];
   if(bullet&&(/^(#{1,6})\s/.test(next)||new RegExp('^\\s{0,'+bullet[1].length+'}[-*+]\\s+').test(next)))break;
   if(heading&&new RegExp('^#{1,'+heading[1].length+'}\\s').test(next))break;
   section.push(next);i++;
  }
  const sectionText=section.join('\n').replace(/<!--[^]*?-->/g,'');
  // List/check-box markers are structure, not player behavior. Keep the saved
  // representation of real criteria unchanged so intact approvals stay valid.
  const concrete=sectionText.split('\n').some(line=>text(normalize(line.replace(/^\s*(?:(?:[-*+]|\d+[.)])(?:\s+|$))+/,'').replace(/^\s*\[[ xX]\](?:\s+|$)/,''))));
  const value=normalize(sectionText);if(value&&concrete)criteria.push(value);
 }
 return criteria;
}
export function featureAcceptance(root,item){
 if(item.player_acceptance!==undefined&&(!Array.isArray(item.player_acceptance)||item.player_acceptance.some(value=>!text(value))))throw Error(item.feature_id+': player_acceptance needs a list of real player-facing criteria');
 const criteria=(item.player_acceptance||[]).map(normalize);
 for(const relative of item.stories||[]){const file=inside(root,relative);if(fs.existsSync(file))criteria.push(...storyAcceptance(fs.readFileSync(file,'utf8')));}
 return [...new Set(criteria)].sort();
}
// Missing selection preserves existing projects: their tracked features ship.
// Deferral is explicit; a must-have cannot disappear through a tracking flag.
export function featureInRelease(state,item){
 if(item.release_scope!==undefined&&!['current','deferred'].includes(item.release_scope))throw Error(item.feature_id+': release_scope must be current or deferred');
 if(item.release_scope!=='deferred')return true;
 if(state.scope.must_have.some(id=>item.feature_id===id||item.scope_item===id))throw Error(item.feature_id+': an approved must-have cannot be deferred; approve the scope change first');
 return false;
}
export function requiredAcceptanceErrors(state,current){
 const errors=[];
 for(const id of state.scope.must_have){
  const features=current.features.filter(item=>item.feature_id===id||item.scope_item===id);
  if(!features.length)errors.push('Must-have feature has no acceptance definition: '+id);
  for(const feature of features)if(!feature.player_acceptance?.length)errors.push(feature.feature_id+': define player_acceptance or the linked story Acceptance criteria before slice approval');
 }
 for(const feature of current.features)if(!feature.player_acceptance?.length&&!errors.some(error=>error.startsWith(feature.feature_id+':')))errors.push(feature.feature_id+': define player acceptance for this current-release feature before slice approval');
 return errors;
}
export function defectDefinition(item){
 if(!item||!['id','summary','target','found_build_id','expected'].every(key=>text(item[key]))||!Array.isArray(item.reproduction)||!item.reproduction.length||item.reproduction.some(step=>!text(step)))throw Error((item?.id||'Defect')+': bug verification needs summary, ordered reproduction steps, expected result, target and found_build_id');
 return {id:item.id,summary:normalize(item.summary),reproduction:item.reproduction.map(normalize),expected:normalize(item.expected),target:item.target,found_build_id:item.found_build_id};
}
export function saveDefinition(root,state,{fixtures=true}={}){
 const contract=read(inside(root,'production/save-contract.json'));
 if(contract.schema_version!==1||typeof contract.enabled!=='boolean'||contract.enabled!==state.profile.saves)throw Error('Save contract disagrees with profile or has an unsupported schema');
 if(!contract.enabled)return {enabled:false};
 if(!Number.isInteger(contract.current_version)||contract.current_version<1)throw Error('Save contract needs a positive current_version');
 if(['backup_policy','migration_policy','corruption_recovery'].some(key=>!text(contract[key])))throw Error('Define save backup, migration, and recovery policies');
 if(!Array.isArray(contract.fixtures)||contract.fixtures.some(file=>!text(file))||new Set(contract.fixtures).size!==contract.fixtures.length)throw Error('Save fixtures must be a unique list of project-relative test files');
 return {enabled:true,current_version:contract.current_version,backup_policy:normalize(contract.backup_policy),migration_policy:normalize(contract.migration_policy),corruption_recovery:normalize(contract.corruption_recovery),...(fixtures?{fixtures:byKey(contract.fixtures.map(file=>fileEntry(root,file)),'path')}:{})};
}
export function saveCheck(root,state,options={}){try{return {ok:true,errors:[],definition:saveDefinition(root,state,options)};}catch(error){return {ok:false,errors:['Save verification setup: '+error.message]};}}
export function languageDefinition(state){
 const languages=state.profile.languages;
 if(!Array.isArray(languages)||!languages.length||languages.some(value=>!text(value)||value!==value.trim())||new Set(languages.map(value=>value.toLowerCase())).size!==languages.length)throw Error('Select unique concrete language IDs before localization verification');
 return [...languages].sort();
}
export function hardwareConfiguration(value){
 const fields=['os','cpu','gpu','graphics_api','resolution','graphics_settings','storage'];
 if(!value||fields.some(key=>!text(value[key]))||!Number.isFinite(value.memory_gb)||value.memory_gb<=0||!Array.isArray(value.input_devices)||!value.input_devices.length||value.input_devices.some(item=>!text(item))||new Set(value.input_devices).size!==value.input_devices.length)throw Error('PC configuration needs concrete Windows OS, CPU, GPU, positive memory_gb, graphics API/settings, resolution, storage and input devices');
 if(!/\bWindows\b/i.test(value.os)||/\b(?:Linux|Ubuntu|Debian|macOS|Darwin|Android|iOS)\b/i.test(value.os)||/\b(?:not|non|no)[\s-]+(?:a\s+)?Windows\b/i.test(value.os))throw Error('PC configuration must describe native Windows, without another or negated platform');
 return {...Object.fromEntries(fields.map(key=>[key,normalize(value[key])])),memory_gb:value.memory_gb,input_devices:value.input_devices.map(normalize).sort()};
}
export function hardwareDefinition(root,state){
 const matrix=read(inside(root,'production/hardware-matrix.json'));
 if(matrix.schema_version!==1||!Array.isArray(matrix.profiles)||!matrix.profiles.length)throw Error('Define the selected minimum and recommended Windows PC configurations in production/hardware-matrix.json');
 const seen=new Set(),roles=new Set();
 const profiles=matrix.profiles.map(profile=>{
  if(!profile||!text(profile.id)||seen.has(profile.id)||profile.target!=='StandaloneWindows64'||!state.profile.platforms.includes(profile.target)||!Array.isArray(profile.roles)||!profile.roles.length||profile.roles.some(role=>!['minimum','recommended'].includes(role))||new Set(profile.roles).size!==profile.roles.length||!text(profile.acceptance))throw Error('Hardware profiles need unique IDs, a selected Windows target, minimum/recommended roles and concrete acceptance');
  seen.add(profile.id);profile.roles.forEach(role=>roles.add(role));
  const configuration=hardwareConfiguration(profile.configuration);
  if(state.profile.input_devices.some(input=>!configuration.input_devices.includes(input)))throw Error(profile.id+': PC configuration must cover the selected input devices');
  return {id:profile.id,target:profile.target,roles:[...profile.roles].sort(),configuration,acceptance:normalize(profile.acceptance)};
 }).sort((a,b)=>order(a.id,b.id));
 if(!roles.has('minimum')||!roles.has('recommended'))throw Error('Hardware matrix must cover both minimum and recommended roles; one configuration may cover both when that is the actual supported plan');
 return {profiles};
}
export function hardwareCheck(root,state){try{return {ok:true,errors:[],definition:hardwareDefinition(root,state)};}catch(error){return {ok:false,errors:['Hardware verification setup: '+error.message]};}}
function coveredDefects(root,report){
 const ids=report.covered_defect_ids||[];if(!ids.length)return [];
 const items=read(inside(root,'production/defects.json')).items;
 if(!Array.isArray(items))throw Error('Defect items must be an array');
 return ids.map(id=>{const matches=items.filter(item=>item.id===id);if(matches.length!==1)throw Error('Covered defect needs one actual bug record: '+id);const definition=defectDefinition(matches[0]);if(report.target!=='project'&&definition.target!==report.target)throw Error('Covered defect target differs from verification: '+id);return definition;}).sort((a,b)=>order(a.id,b.id));
}
export function requirementDefinitions(root,state){
 const scenarios=read(inside(root,'production/quality-scenarios.json')).scenarios;
 const content=read(inside(root,'production/content-inventory.json')).entries;
 const features=read(inside(root,'production/traceability.json')).items;
 if(!Array.isArray(scenarios)||!Array.isArray(content)||!Array.isArray(features))throw Error('Requirements need scenario, content and feature arrays');
 for(const [items,key]of [[scenarios,'id'],[content,'id'],[features,'feature_id']])if(items.some(item=>!item||typeof item[key]!=='string'||!item[key].trim())||new Set(items.map(item=>item[key])).size!==items.length)throw Error('Requirements contain missing or duplicate IDs');
 for(const scenario of scenarios){
  const invalid=detail=>{throw Error('Scenario '+scenario.id+': '+detail);};
  if(scenario.required!==undefined&&typeof scenario.required!=='boolean')invalid('invalid required flag: use a boolean');
  if(scenario.required===false)continue;
  if(!Array.isArray(scenario.applies_to)||!scenario.applies_to.length||new Set(scenario.applies_to).size!==scenario.applies_to.length||scenario.applies_to.some(kind=>typeof kind!=='string'||!executionKinds.includes(kind)||kind==='build'))invalid('invalid applies_to: use a nonempty unique list of supported verification kinds');
  if(scenario.when===undefined)continue;
  if(!scenario.when||typeof scenario.when!=='object'||Array.isArray(scenario.when))invalid('invalid when condition: use an object of known scalar profile fields');
  for(const [key,value]of Object.entries(scenario.when)){
   const fields=stateSchema.properties.profile.properties;
   if(!Object.hasOwn(fields,key)||!Object.hasOwn(state.profile,key))invalid('invalid when condition: unknown or missing profile field '+key);
   if(!['string','boolean','number'].includes(typeof value)||Array.isArray(state.profile[key]))invalid('invalid when condition: only scalar profile values are supported for '+key);
   const errors=schemaErrors(value,fields[key]);if(errors.length)invalid('invalid when condition: '+key+' does not match its profile type/allowed value');
  }
 }
 return {scope:state.scope,scenarios:definitions(scenarios.filter(item=>item.required!==false),'id',[]).map(scenarioDefinition),content:definitions(content.filter(item=>item.required!==false),'id',['status','acceptance','owner','notes','paths']),features:definitions(features.filter(item=>featureInRelease(state,item)),'feature_id',['stories','acceptance','playtests','builds','gates','status','owner','notes','release_scope']).map(item=>({...item,player_acceptance:featureAcceptance(root,features.find(feature=>feature.feature_id===item.feature_id))}))};
}
export function observationRequirements(root,state,kind,report){
 const definitions=requirementDefinitions(root,state);
 const scenarios=definitions.scenarios.filter(item=>item.applies_to?.includes(kind)&&(!item.when||Object.entries(item.when).every(([key,value])=>state.profile[key]===value)));
 if(['rollback','network-security','monetization','accessibility','regression'].includes(kind)&&(!scenarios.length||scenarios.some(item=>!text(item.purpose))))throw Error('Define required game-appropriate '+kind+' scenarios with a concrete purpose in production/quality-scenarios.json before verification');
 const content=read(inside(root,'production/content-inventory.json')).entries;
 const authorization=kind==='distribution-verification'?publicationAuthorization(state):null;
 return {scenarios,features:definitions.features.filter(item=>report.covered_feature_ids?.includes(item.feature_id)),content:definitions.content.filter(item=>report.covered_content_ids?.includes(item.id)).map(item=>({...item,files:byKey((content.find(entry=>entry.id===item.id).paths||[]).map(relative=>fileEntry(root,relative)),'path')})),...(report.covered_defect_ids?.length?{defects:coveredDefects(root,report)}:{}),...(state.profile.saves&&['save-compatibility','rollback','player-journey','package-verification','distribution-verification'].includes(kind)?{saves:saveDefinition(root,state)}:{}),...(kind==='hardware'?{hardware:hardwareDefinition(root,state)}:{}),...(kind==='localization'?{languages:languageDefinition(state)}:{}),...(kind==='distribution-verification'?{publication:authorization?{authorization_id:authorization.id,identity:authorization.criterion,release_approval:state.gates['release-candidate'].approval,shipping_approval:state.gates['ship-ready'].approval}:null}:{})};
}
export function captureRequirements(root,state,kind,report){
 if(!executionKinds.includes(kind)||kind==='build')throw Error('Choose a supported test, observation or performance kind');
 if(typeof report.target!=='string'||!report.target.trim())throw Error('Planned verification needs its target');
 const source_hash=sourceIdentity(root);
 if(report.source_hash&&report.source_hash!==source_hash)throw Error('Planned verification source changed');
 if(report.build_id){const build=read(inside(root,'production/evidence/'+report.build_id+'.json'));if(!state.evidence.includes(build.id)||build.kind!=='build'||build.result!=='passed'||build.source_hash!==source_hash||(report.target!=='project'&&report.target!==build.target))throw Error('Planned verification needs a registered matching build/source/target');}
 else if(report.target!=='project'||!['automated-tests','tests-editmode','tests-playmode'].includes(kind))throw Error('Player verification needs the actual registered build ID');
 const definitions=observationRequirements(root,state,kind,report);
 return {schema_version:2,type:'verification-requirements',kind,target:report.target,build_id:report.build_id||null,source_hash,recorded_at:new Date().toISOString(),definitions,requirements_hash:definitionHash(definitions)};
}
export function verificationInputsCheck(root,state,snapshot,report){
 try{
  if(snapshot.schema_version!==2||snapshot.type!=='verification-requirements'||!executionKinds.includes(snapshot.kind)||snapshot.kind==='build'||snapshot.target!==report.target||snapshot.build_id!==(report.build_id||null)||snapshot.source_hash!==report.source_hash||definitionHash(snapshot.definitions)!==snapshot.requirements_hash)throw Error('The retained pre-run verification plan is invalid; do not relabel this attempt');
  const current=observationRequirements(root,state,snapshot.kind,report);
  if(!sameVerificationDefinitions(current,snapshot.definitions))throw Error('Verification requirements changed during execution; preserve this attempt and repeat the affected checks');
  if(report.coverage_file&&hash(inside(root,report.coverage_file.path))!==report.coverage_file.sha256)throw Error('Named-test coverage changed during execution; repeat the affected checks');
  return {ok:true,errors:[],requirements_hash:snapshot.requirements_hash};
 }catch(error){return {ok:false,errors:[error.message]};}
}
export function baselineErrors(root,state){
 const baseline=state.requirements_baseline;if(!baseline)return [];
 try{const saved=read(inside(root,baseline.path));if(hash(inside(root,baseline.path))!==baseline.sha256||saved.schema_version!==1||saved.type!=='approved-requirements'||saved.approval!==baseline.approval||!saved.definitions||!state.decisions.some(d=>d.id===baseline.approval&&['approval','scope'].includes(d.kind)))throw Error('Approved requirements record is damaged or lacks user approval');return [];}catch(error){return [error.message];}
}
export function requirementsCheck(root,state,{required=false}={}){
 try{
  const current=requirementDefinitions(root,state),baseline=state.requirements_baseline;
  if(required||baseline||stageIndex(state.stage)>=stageIndex('vertical-slice')){const errors=requiredAcceptanceErrors(state,current);if(errors.length)return {ok:false,errors,incomplete:true,current};}
  if(!baseline)return {ok:!required,errors:required?['Approve the required game content and checks with approve-requirements before production']:[],current};
  const saved=read(inside(root,baseline.path));
  const damaged=baselineErrors(root,state);if(damaged.length)throw Error(damaged.join('; '));
  const changed=Object.keys(current).filter(key=>!sameVerificationDefinitions({[key]:current[key]},{[key]:saved.definitions[key]}));
  return {ok:!changed.length,errors:changed.length?['Approved requirements changed ('+changed.join(', ')+'); explain the change and use approve-requirements with explicit user approval, then repeat affected checks']:[],changed,current};
 }catch(error){return {ok:false,invalid:true,errors:[error.message]};}
}
export function buildPlan(root,target){
 const plan=read(inside(root,'production/build-targets.json')).targets?.find(item=>item.target===target);
 if(!plan||!['release','development'].includes(plan.configuration)||!['Mono','IL2CPP'].includes(plan.scripting_backend)||plan.architecture!=='x64'||typeof plan.output!=='string'||!/^Builds\/.+\.exe$/i.test(plan.output)||!Array.isArray(plan.scenes)||!plan.scenes.length||plan.scenes.some(scene=>typeof scene!=='string'||!/^Assets\/.+\.unity$/i.test(scene)||scene.includes('Assets/_Prototypes/'))||new Set(plan.scenes).size!==plan.scenes.length)throw Error('Complete the Windows build plan: configuration, Mono/IL2CPP, x64, Builds/...exe and ordered production scenes');
 return {plan,build_plan_hash:definitionHash(plan)};
}
