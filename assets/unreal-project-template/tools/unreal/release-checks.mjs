import crypto from 'node:crypto';
import {readJson,digest} from './records.mjs';
import {need,text,list,unique,timestamp,windowsOS} from './contract.mjs';
import {deliveryFacts,validateInstallation} from './delivery.mjs';

const under=(file,prefix)=>file===prefix||file.startsWith(prefix.endsWith('/')?prefix:prefix+'/');
export function ownershipRequirements(snapshot){
  const groups=[{id:'project-source',kind:'project',paths:[snapshot.descriptor,'Source/','Config/','Shaders/','Build/','Platforms/','Restricted/']},{id:'project-content',kind:'content',paths:['Content/']},...(snapshot.resolved_inputs?.rights||[])];
  const pluginPrefixes=new Set();
  for(const file of snapshot.files)if(!file.path.startsWith('@')&&file.path.toLowerCase().endsWith('.uplugin'))pluginPrefixes.add(file.path.slice(0,file.path.lastIndexOf('/')+1));
  for(const prefix of pluginPrefixes)groups.push({id:'project-plugin-'+prefix.replace(/[^a-zA-Z0-9]/g,'-').toLowerCase(),kind:'project-plugin',paths:[prefix]});
  const uncovered=snapshot.files.filter(file=>!groups.some(group=>group.paths.some(prefix=>under(file.path,prefix))));
  if(uncovered.length)groups.push({id:'project-additional',kind:'additional-project-input',paths:uncovered.map(file=>file.path)});
  return groups.map(group=>{
    const files=snapshot.files.filter(file=>group.paths.some(prefix=>under(file.path,prefix))),hash=crypto.createHash('sha256');
    for(const file of files)hash.update(file.path+'\0'+file.sha256+'\n');
    return {...group,input_hash:hash.digest('hex'),file_count:files.length};
  }).filter(group=>group.file_count);
}
export function coverageInputs(plan,snapshot,kind){
  const section=kind==='content'?'content':'features';
  return plan[section].filter(item=>item.required).flatMap(item=>item.acceptance.map(acceptance=>({id:acceptance.id,description:acceptance.description,files:snapshot.files.filter(file=>item.paths.some(prefix=>under(file.path,prefix))).map(({path,sha256})=>({path,sha256}))})));
}
function retainedJson(root,value,original){
  const retained=value.retained_artifacts.find(entry=>entry.original_path===original);need(retained,'Referenced proof was not retained as an artifact: '+original);return readJson(root,retained.path);
}
function includesProof(report,paths){list(paths,'Actual proof artifacts');for(const file of paths)need(report.artifacts.includes(file),'The actual proof must be included in retained artifacts');}
export function domainErrors(root,state,value,{source,candidate,manifest}={}){
  const report=value.report,details=report.details||{},errors=[];
  const check=operation=>{try{operation();}catch(error){errors.push(error.message);}};
  if(report.kind==='prototype')check(()=>{for(const key of ['hypothesis','timebox','observed_result','decision'])text(details[key],'Prototype '+key);});
  if(['slice','journey'].includes(report.kind))check(()=>{
    need(report.method==='human'&&details.human_attestation===true,'Actual human play/attestation is missing');
    for(const key of ['clarity','enjoyment','completeness','blockers','follow_up'])text(details.feedback?.[key],'Human feedback '+key);
  });
  if(['feature','content'].includes(report.kind))check(()=>{
    list(details.coverage,'Actual feature/content coverage');
    const wanted=coverageInputs(state.plan,source,report.kind),provided=new Map(details.coverage.map(entry=>[entry.id,entry]));
    need(provided.size===details.coverage.length,'Duplicate acceptance coverage');
    for(const actual of report.checks.filter(item=>wanted.some(entry=>entry.id===item.id))){
      const expected=wanted.find(entry=>entry.id===actual.id),entry=provided.get(actual.id);list(entry?.files,'Covered actual source files for '+actual.id);
      need(entry.files.length===expected.files.length&&new Set(entry.files.map(file=>file.path)).size===entry.files.length&&entry.files.every(file=>expected.files.some(input=>input.path===file.path&&input.sha256===file.sha256)),'Acceptance proof is not bound to its declared actual source paths');
    }
  });
  if(report.kind==='rights')check(()=>{
    list(details.entries,'Actual reviewed asset/plugin rights');const groups=ownershipRequirements(source);
    for(const group of groups){
      const entry=details.entries.find(entry=>entry.id===group.id);need(entry&&entry.input_hash===group.input_hash,'Ownership review is missing/stale for '+group.id);
      need(['owned','licensed'].includes(entry.status),'Unknown or unreviewed rights cannot pass');for(const field of ['provider','rights','reviewer'])text(entry[field],'Reviewed '+field);timestamp(entry.reviewed_at,'Rights review time');includesProof(report,entry.proofs);
    }
  });
  if(report.kind==='input-resolution')check(()=>{
    need(source.inputs_complete===true,'Actual selected engine/external/plugin/toolchain inputs are incomplete');
    need(details.source_hash===source.source_hash,'Input review belongs to another source identity');
    text(details.toolchain_selection,'Actual compiler/SDK selection verification');includesProof(report,details.proofs);
    need(source.resolved_inputs.target.name===state.plan.target.name,'Resolved plugin graph belongs to a different actual Game target');
    if(source.resolved_inputs.toolchain_mode==='prebuilt')need(state.plan.profile.project_type==='blueprint','Native/hybrid projects cannot claim the prebuilt Blueprint path');
  });
  if(['prerequisites','install','distribution'].includes(report.kind))check(()=>{
    need(manifest&&report.context.delivery_id===manifest.id,'Actual selected delivery identity is required');
    need(report.method!=='review','Actual installation/player observations are required');
    const installation=retainedJson(root,value,details.installation_inventory);validateInstallation(root,state,installation,manifest);
    need(installation.build_id===candidate.id,'Installation proof belongs to another candidate');
    need(installation.environment_id===details.environment_id&&installation.user_data_identity===details.user_data_identity,'Observed environment/user data differs from inspected installation');
    const playerStart=details.player_started_at||report.started_at;timestamp(playerStart,'Actual player start');
    timestamp(installation.recorded_at,'Installation inspection time');need(Date.parse(installation.recorded_at)<=Date.parse(playerStart)+2000&&Date.parse(playerStart)>=Date.parse(report.started_at)-2000&&Date.parse(playerStart)<=Date.parse(report.finished_at)+2000,'Installation identity/player timing does not cover the actual player observation');
  });
  if(report.kind==='prerequisites')check(()=>{
    const baseline=details.baseline;need(report.environment==='CleanWindows'&&baseline?.architecture==='x64'&&baseline.engine_installed===false&&baseline.development_tools_installed===false&&Array.isArray(baseline.preexisting_non_os_prerequisites)&&baseline.preexisting_non_os_prerequisites.length===0,'Approved clean Windows baseline is not established');
    text(baseline.id,'Clean Windows baseline ID');text(baseline.os,'Observed Windows version');need(windowsOS(baseline.os),'Clean baseline must identify Windows');need(baseline.id===details.environment_id,'Clean baseline and actual tested environment differ');
    list(details.runtime_components,'Actual runtime requirements',{empty:true});list(details.before,'Observed runtime versions before',{empty:true});list(details.after,'Observed runtime versions after',{empty:true});
    list(details.delivery_steps,'Actual prerequisite delivery actions');includesProof(report,details.logs);
    for(const [label,entries] of [['Runtime requirements',details.runtime_components],['Before inventory',details.before],['After inventory',details.after]]){
      for(const entry of entries)text(entry?.id,label+' component ID');
      unique(entries.map(entry=>entry.id),label+' component IDs');
    }
    for(const actual of [...details.before,...details.after]){
      need(typeof actual.available==='boolean','Record observed runtime availability for '+actual.id);
      if(actual.available)text(actual.version,'Observed runtime version for '+actual.id);
    }
    const before=new Map(details.before.map(actual=>[actual.id,actual])),after=new Map(details.after.map(actual=>[actual.id,actual]));
    for(const component of details.runtime_components){
      text(component.source,'Actual runtime source');text(component.version,'Required runtime version');
      need(component.provided_by_os===undefined||typeof component.provided_by_os==='boolean','OS-provided runtime marker must be a boolean');
      need(component.provided_by_os===true||before.get(component.id)?.available!==true,'Required non-OS runtime was already available on the clean baseline: '+component.id);
      const installed=after.get(component.id);
      need(installed?.available===true&&installed.version.trim()===component.version.trim(),'Required runtime version is not observed after delivery: '+component.id+' ('+component.version+')');
    }
    for(const action of details.delivery_steps){text(action.action,'Actual delivery action');need(action.result==='passed','Prerequisite delivery failed');}
    need(state.plan.profile.channels.every(channel=>details.channels?.includes(channel)),'Prerequisite delivery plan/check does not cover every selected channel');
  });
  if(report.kind==='distribution')check(()=>{
    need(state.publication&&report.context.authorization_id===state.publication.id&&report.context.group&&state.plan.profile.channels.includes(report.context.group),'Customer path needs the current exact publication grant/channel');
    need(Date.parse(report.started_at)>=Date.parse(state.publication.recorded_at)-2000,'Customer path predates actual publication authorization');
    text(details.download_source,'Actual customer download/store source');text(details.channel_build_id,'Actual released channel build identity');includesProof(report,details.download_logs);
  });
  if(report.kind==='package')check(()=>{
    need(manifest&&report.context.delivery_id===manifest.id&&details.product_name===state.plan.project_name,'Package review must identify the actual selected product/delivery');
    need(details.runtime_audit?.unapproved_services_absent===true&&details.runtime_audit?.credentials_absent===true&&details.runtime_audit?.private_debug_data_absent===true,'Actual runtime/development-tool exposure audit is incomplete');
    need(!manifest.files.some(file=>{const parts=file.path.toLowerCase().split('/');return parts.some(part=>['.codex','.agents'].includes(part))||parts.at(-1)==='unreal-studio-state.json';}),'Private studio configuration/state was included in the player');
    need(digest(details.maps)===digest(state.plan.target.maps)&&digest(details.cultures)===digest(state.plan.target.cultures),'Actual cooked map/culture review does not match the recipe');
    list(details.credits_locations,'Actual delivered credits/notices');list(details.known_issues,'Known issues',{empty:true});text(details.support,'Actual support/handover');text(details.rollback,'Known-good update/rollback plan');includesProof(report,details.proofs);
    for(const defect of state.defects||[])if(defect.status!=='resolved')need(details.known_issues.some(entry=>entry.id===defect.id&&typeof entry.workaround==='string'&&entry.workaround.trim()),'Known issue/workaround is missing from release review: '+defect.id);
  });
  if(report.kind==='save')check(()=>{
    const contract=state.plan.save_contract;need(contract&&Number.isInteger(contract.version)&&contract.version>0,'Approved save compatibility contract is missing');
    need(details.contract_hash===digest(contract),'Save verification uses a different version/policy/fixture contract');
    need(details.synthetic_or_copied_data===true&&Array.isArray(details.fixtures)&&details.fixtures.length,'Use actual copied/synthetic save fixtures, never player originals');
    need(new Set(details.fixtures.map(fixture=>fixture.id)).size===details.fixtures.length,'Duplicate save fixture results');
    for(const expected of contract.fixtures){const fixture=details.fixtures.find(value=>value.id===expected.id);need(fixture&&fixture.proofs?.includes(expected.path),'Actual declared save fixture proof is missing: '+expected.id);includesProof(report,fixture.proofs);}
  });
  if(['online','purchases','privacy'].includes(report.kind))check(()=>{
    text(details.system,'Actual selected service/data system');text(details.test_environment,'Actual approved test environment');need(details.production_accounts_untouched===true,'Use approved test accounts/services; do not alter live customer data');includesProof(report,details.proofs);
  });
  if(report.kind==='support')check(()=>{
    need(state.plan.profile.live_service&&state.publication,'Actual authorized live release is required');
    const verified=state.plan.profile.channels.map(channel=>state.publication.customer_verifications?.[channel]?.verified_at);need(verified.every(value=>Number.isFinite(Date.parse(value))),'Actual customer-path launch verification is missing');
    timestamp(details.period_start,'Support period start');timestamp(details.period_end,'Support period end');need(Date.parse(details.period_start)>=Math.max(...verified.map(Date.parse))-2000&&Date.parse(details.period_end)>Date.parse(details.period_start)&&Date.parse(report.finished_at)>=Date.parse(details.period_end),'Actual completed post-launch observation period is missing');
    text(details.incidents,'Actual incident/support findings');text(details.handover,'Actual support handover');includesProof(report,details.proofs);
  });
  return errors;
}
