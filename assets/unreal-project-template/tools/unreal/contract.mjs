import {digest,unsafeRecordKey} from './records.mjs';
import {validUtc} from './utc.mjs';

export const stages = ['concept','preproduction','prototype','vertical-slice','production','alpha','beta','release-candidate','ship-ready','shipment-ready','launch','live','complete'];
export const kinds = ['vision','design','foundation','prototype','slice','feature','content','compile','build','automation','performance','hardware','localization','accessibility','rights','input-resolution','save','online','purchases','privacy','signing','prerequisites','install','journey','package','distribution','support'];
export const runtimeKinds = new Set(['slice','feature','content','performance','hardware','localization','accessibility','save','online','purchases','privacy','prerequisites','install','journey','package','distribution','support']);
export const methods = ['review','human','automated'];
export function need(condition, message) { if (!condition) throw Error(message); }
export const windowsOS=value=>typeof value==='string'&&/\bWindows\b/i.test(value)&&!(/\b(?:Linux|Ubuntu|Debian|macOS|Darwin|Android|iOS)\b/i.test(value))&&!(/\b(?:not|non|no)[\s-]+(?:a\s+)?Windows\b/i.test(value));
export function text(value, label) { need(typeof value === 'string' && value.trim().length > 0, label + ' needs concrete text'); }
export function list(value, label, {empty = false} = {}) { need(Array.isArray(value) && (empty || value.length), label + ' needs a list'); }
export function unique(values, label) { need(new Set(values).size === values.length, label + ' contains duplicates'); }
export function timestamp(value, label) { need(validUtc(value) && Date.parse(value) <= Date.now() + 2000, label + ' needs an observed UTC time, not a future date'); }
export function identifier(value) { need(typeof value === 'string' && /^[a-z][a-z0-9-]{0,95}$/.test(value), 'Use a stable lower-case identifier'); }
export const planHash = plan => digest(plan);
export function scopeHash(plan){
  const {project_type,...profile}=plan.profile;
  return digest({project_name:plan.project_name,profile,budgets:plan.budgets,hardware:plan.hardware,features:plan.features.map(({paths,...item})=>item),content:plan.content.map(({paths,...item})=>item)});
}
export function definitionHash(plan,kind){
  const {channels,commercial_model,project_type,...gameProfile}=plan.profile;
  const gameplay={profile:gameProfile,budgets:plan.budgets,hardware:plan.hardware,features:plan.features.map(({paths,...item})=>item),content:plan.content.map(({paths,...item})=>item)};
  const definition={kind};
  if(!['build','compile','signing'].includes(kind))definition.scope=['rights','package','prerequisites','install','distribution','support','vision'].includes(kind)?scopeHash(plan):digest(gameplay);
  if(!['vision','design'].includes(kind)){definition.engine_version=plan.engine_version;definition.project_type=project_type;definition.target=plan.target;}
  if(['feature','content','rights'].includes(kind))definition.paths={features:plan.features.map(item=>({id:item.id,paths:item.paths})),content:plan.content.map(item=>({id:item.id,paths:item.paths}))};
  if(kind==='automation')definition.tests=plan.tests;
  if(['save','automation'].includes(kind))definition.save_contract=plan.save_contract??null;
  return digest(definition);
}
export function minimumAffected(before,after){
  let first=stages.indexOf('release-candidate');
  const change=(a,b,stage)=>{if(digest(a)!==digest(b))first=Math.min(first,stages.indexOf(stage));};
  change(before.features.map(({paths,...item})=>item),after.features.map(({paths,...item})=>item),'production');
  change(before.content.map(({paths,...item})=>item),after.content.map(({paths,...item})=>item),'alpha');
  change(before.budgets,after.budgets,'preproduction');change(before.hardware,after.hardware,'preproduction');
  for(const key of ['saves','online','purchases','telemetry','live_service'])change(before.profile[key],after.profile[key],'preproduction');
  change(before.profile.languages,after.profile.languages,'alpha');
  change(before.profile.commercial_model??null,after.profile.commercial_model??null,'concept');
  return stages.slice(first).filter(stage=>!['shipment-ready','complete'].includes(stage));
}
export function validatePlan(plan) {
  need(plan && plan.schema_version === 1 && plan.engine === 'Unreal' && !plan.example_only, 'An actual Unreal plan is required; do not initialize from the unchanged example');
  function checkKeys(value){
    if(!value||typeof value!=='object')return;
    for(const key of Object.keys(value)){
      need(!unsafeRecordKey(key),'Unsupported protected plan key: '+key);
      checkKeys(value[key]);
    }
  }
  checkKeys(plan);
  for (const key of ['project_name','engine_version']) text(plan[key], key);
  const p = plan.profile;
  need(p && p.platform === 'Win64' && ['blueprint','cpp','hybrid'].includes(p.project_type), 'Select an actual Win64 Blueprint/C++/hybrid project');
  for (const key of ['saves','online','purchases','telemetry','signing','live_service']) need(typeof p[key] === 'boolean', key + ' must be selected explicitly');
  need(!p.live_service || p.online, 'Live services require an approved online scope');
  if(p.saves){
    const contract=plan.save_contract;
    need(contract&&Number.isInteger(contract.version)&&contract.version>0,'Selected saving needs an actual positive save-contract version');
    list(contract.supported_versions,'Supported save versions');unique(contract.supported_versions,'Supported save versions');
    need(contract.supported_versions.every(version=>Number.isInteger(version)&&version>0)&&contract.supported_versions.includes(contract.version),'Supported save versions must include the current version');
    for(const field of ['backup_policy','migration_policy','recovery_policy','rollback_policy'])text(contract[field],'Save '+field);
    list(contract.fixtures,'Copied/synthetic save fixtures');unique(contract.fixtures.map(fixture=>fixture.id),'Save fixture IDs');
    for(const fixture of contract.fixtures){identifier(fixture.id);need(typeof fixture.path==='string'&&fixture.path&&!fixture.path.includes('\\')&&!fixture.path.includes(':')&&!fixture.path.startsWith('/')&&!fixture.path.split('/').some(part=>!part||part==='.'||part==='..'),'Use bounded project-relative copied/synthetic save fixtures');}
  }
  for (const key of ['languages','channels']) { list(p[key], key); p[key].forEach(value => text(value,key)); unique(p[key],key); }
  need(p.channels.every(channel => ['direct','steam','epic','microsoft-store'].includes(channel)), 'Select supported Windows channels');
  const target = plan.target;
  need(target && target.platform === 'Win64' && target.type === 'Game' && target.configuration === 'Shipping', 'Final target must be Win64 Game Shipping');
  for (const name of ['name','editor_target']) need(typeof target[name] === 'string' && /^[A-Za-z][A-Za-z0-9_]*$/.test(target[name]), 'Record actual target names');
  list(target.maps,'Cooked maps'); target.maps.forEach(value => need(/^\/Game\/[A-Za-z0-9_/]+$/.test(value),'Use actual /Game/ map paths')); unique(target.maps,'maps');
  list(target.cultures,'Cooked cultures'); unique(target.cultures,'cultures');
  need(p.languages.every(language => target.cultures.includes(language)), 'All selected languages need an explicit cook culture');
  need(plan.budgets && ['frame_time_ms','memory_mb','loading_seconds','build_size_mb'].every(key => Number.isFinite(plan.budgets[key]) && plan.budgets[key] > 0), 'Actual performance and package budgets are required');
  const acceptance = [];
  for (const section of ['features','content']) {
    list(plan[section],section);
    unique(plan[section].map(item=>item.id),section);
    for (const item of plan[section]) {
      identifier(item.id); need(typeof item.required === 'boolean','Selected/deferred status must be explicit');
      list(item.paths,section + ' paths'); item.paths.forEach(value=>need(typeof value==='string' && /^(?:Source|Content|Config|Plugins|Shaders|Build|Platforms|Restricted)\//.test(value) && !value.includes('..') && !value.includes('\\'), 'Use bounded game input paths'));
      list(item.acceptance,section + ' player acceptance');
      for (const criterion of item.acceptance) { identifier(criterion.id); text(criterion.description,'Player acceptance'); if(item.required)acceptance.push(criterion.id); }
    }
    need(plan[section].some(item=>item.required),'At least one selected '+section+' item is required');
  }
  unique(acceptance,'Required acceptance IDs');
  list(plan.tests,'Named Automation coverage'); unique(plan.tests.map(item=>item.name),'Automation test names');
  for(const entry of plan.tests){text(entry.name,'Full Automation test name');need(!/[+,;"\r\n]/.test(entry.name),'Automation names must not contain console commands');list(entry.covers,'Test acceptance coverage');need(entry.covers.every(value=>acceptance.includes(value)),'Tests must cover selected acceptance IDs');}
  list(plan.hardware,'Windows hardware profiles'); unique(plan.hardware.map(item=>item.id),'Hardware profiles');
  for(const item of plan.hardware){identifier(item.id);list(item.roles,'Hardware role');need(item.roles.every(role=>['minimum','recommended'].includes(role)),'Unknown hardware role');for(const field of ['os','cpu','gpu','memory','resolution','settings','input'])text(item[field],field);need(windowsOS(item.os),'Hardware profiles must identify Windows');}
  need(['minimum','recommended'].every(role=>plan.hardware.some(item=>item.roles.includes(role))),'Minimum and recommended Windows profiles are required');
  return plan;
}
export function validateTasks(tasks) {
  list(tasks,'Work queue',{empty:true}); unique(tasks.map(task=>task.id),'Task IDs');
  const byId = new Map(tasks.map(task=>[task.id,task]));
  for(const task of tasks){
    identifier(task.id);need(stages.includes(task.stage)&&!['shipment-ready','complete'].includes(task.stage),'Task needs an actionable stage');
    need(['ready','working','blocked','done','deferred'].includes(task.status),'Unknown task status');
    for(const field of ['owner','outcome','stop_condition'])text(task[field],field);
    need(Number.isInteger(task.priority)&&task.priority>=0,'Task priority must be a nonnegative integer');
    list(task.dependencies,'Dependencies',{empty:true});unique(task.dependencies,'Dependencies');
    for(const dep of task.dependencies){need(byId.has(dep),'Missing task dependency: '+dep);need(stages.indexOf(byId.get(dep).stage)<=stages.indexOf(task.stage),'Task depends on a later stage');}
    list(task.inputs,'Task inputs',{empty:true});list(task.allowed_paths,'Allowed paths',{empty:true});
    need(task.verification&&kinds.includes(task.verification.kind),'Task needs an evidence kind');list(task.verification.checks,'Task completion checks');unique(task.verification.checks,'Task checks');task.verification.checks.forEach(value=>text(value,'Task check'));
  }
  const visiting=new Set(),done=new Set();function visit(task){if(done.has(task.id))return;need(!visiting.has(task.id),'Cyclic task dependencies');visiting.add(task.id);task.dependencies.forEach(dep=>visit(byId.get(dep)));visiting.delete(task.id);done.add(task.id);}tasks.forEach(visit);
  need(tasks.filter(task=>task.status==='working').length<=1,'Keep one integrated current task');
  return tasks;
}
export function selectedAcceptance(plan, section) { return plan[section].filter(item=>item.required).flatMap(item=>item.acceptance.map(criterion=>criterion.id)); }
export function rules(stage, plan) {
  const rule=(kind,checks=[],extra={})=>({kind,checks,...extra});
  const automatic=()=>rule('automation',plan.tests.map(test=>test.name));
  const features=()=>rule('feature',selectedAcceptance(plan,'features'));
  const content=()=>rule('content',selectedAcceptance(plan,'content'));
  const performance=()=>rule('performance',['frame-time','memory','loading']);
  const hardware=()=>plan.hardware.map(item=>rule('hardware',['startup','core-loop','performance'],{group:item.id}));
  const languages=()=>plan.profile.languages.map(language=>rule('localization',['glyphs','layout','switch-persist'],{group:language}));
  const conditional=[];
  if(plan.profile.saves)conditional.push(rule('save',['new-save','reload','upgrade','corruption-recovery','rollback']));
  if(plan.profile.online)conditional.push(rule('online',['connect','disconnect','reconnect','untrusted-input']));
  if(plan.profile.purchases)conditional.push(rule('purchases',['purchase','cancel','restore','entitlement-failure']));
  if(plan.profile.telemetry||plan.profile.online||plan.profile.purchases)conditional.push(rule('privacy',['data-inventory','consent','credentials','deletion']));
  if(plan.profile.signing)conditional.push(rule('signing',['payload','trust','signer']));
  const final=[automatic(),features(),content(),performance(),...hardware(),...languages(),rule('foundation',['engine','toolchain','plugins','targets','architecture','budgets']),rule('accessibility',['controls','readability','alternatives']),rule('rights',['engine-terms','assets-plugins','credits-notices']),rule('input-resolution',['project','engine','plugins','toolchain','runtime-dependencies']),rule('prerequisites',['clean-baseline','delivery','first-launch']),rule('journey',['launch','core-loop','ending','exit']),...conditional];
  const matrix={
    concept:[rule('vision',['player','core-loop','scope','risks'])],
    preproduction:[rule('design',['systems','production-plan']),rule('foundation',['engine','toolchain','plugins','targets','architecture','budgets'])],
    prototype:[rule('prototype',['hypothesis','experiment','result','decision'])],
    'vertical-slice':[automatic(),rule('slice',['core-loop','quality','production-path']),performance()],
    production:[features()],alpha:[content(),automatic()],
    beta:[...hardware(),...languages(),rule('accessibility',['controls','readability','alternatives']),rule('rights',['engine-terms','assets-plugins','credits-notices'])],
    'release-candidate':final,
    'ship-ready':[...final,rule('install',['independent-payload','normal-user','startup','core-loop','exit']),rule('package',['payload','prerequisites','credits','known-issues','support-rollback'])],
    launch:plan.profile.channels.map(channel=>rule('distribution',['customer-download','install','first-launch','core-loop','exit'],{group:channel})),
    live:[rule('support',['observed-period','incidents','saves-updates','handover'])]
  };
  return matrix[stage==='shipment-ready'?'ship-ready':stage]||[];
}
export function validateReport(report) {
  need(report&&report.schema_version===1&&kinds.includes(report.kind),'Unknown Unreal evidence kind');
  need(methods.includes(report.method),'Unknown observation method');
  need(['passed','failed','blocked'].includes(report.result),'Actual report result is required');
  for(const key of ['actor','environment','observation_plan'])text(report[key],key);
  timestamp(report.started_at,'started_at');timestamp(report.finished_at,'finished_at');need(Date.parse(report.finished_at)>=Date.parse(report.started_at),'Observation finished before it started');
  list(report.checks,'Observed checks');unique(report.checks.map(item=>item.id),'Check IDs');
  for(const check of report.checks){text(check.id,'Check ID');text(check.observation,'Actual observation');need(['passed','failed','blocked'].includes(check.result),'Unknown check result');}
  if(report.result==='passed')need(report.checks.every(check=>check.result==='passed'),'A failed or unavailable check cannot pass');
  else need(report.checks.some(check=>check.result!=='passed'),'Failed/blocked reports must retain a failed/blocked check');
  list(report.artifacts,'Raw artifacts');unique(report.artifacts,'Raw artifact paths');
  need(report.context&&typeof report.context==='object'&&!Array.isArray(report.context),'Observed context is required');
  if(['slice','journey'].includes(report.kind))need(report.method==='human','Actual human play is required');
  if(['compile','build','automation','signing'].includes(report.kind))need(report.method==='automated','Managed execution is required for this evidence kind');
  if(report.kind==='prototype')need(['human','automated'].includes(report.method)&&['Editor','DevelopmentGame','ShippingGame'].includes(report.environment),'Prototype needs an observed game experiment');
  if(runtimeKinds.has(report.kind))need(!['planning','Editor'].includes(report.environment),'This check needs the actual packaged player/environment');
  if(runtimeKinds.has(report.kind)&&report.kind!=='package')need(report.method!=='review','Actual observed player/runtime checks are required');
  return report;
}
