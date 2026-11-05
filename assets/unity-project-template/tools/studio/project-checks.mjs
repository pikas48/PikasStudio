import fs from 'node:fs';
import {validUtc} from './utc.mjs';
import path from 'node:path';
import {read,inside,hash,validateReceipt,currentGate,validationPass} from './lib.mjs';
import {resolvePackage,validatePackageExport} from './package-identity.mjs';
import {buildPlan,featureAcceptance,featureInRelease,defectDefinition,definitionHash,saveCheck} from './requirements.mjs';

const populated=value=>typeof value==='string'&&!!value.trim()&&!['unknown','undecided','todo','tbd'].includes(value.toLowerCase());
const document=(root,relative,errors)=>{try{return read(inside(root,relative));}catch(error){errors.push(relative+': '+error.message);return{};}};
const exists=(root,relative)=>{try{return fs.statSync(inside(root,relative)).isFile();}catch{return false;}};
const doneStages=['production','alpha','beta','release-candidate','ship-ready','shipment-ready','launch','live','complete'];

export function traceCheck(root,state,options={}){return validationPass(()=>traceCheckInner(root,state,options));}
function traceCheckInner(root,state,{strict=doneStages.includes(state.stage),target=null}={}) {
  const errors=[],doc=document(root,'production/traceability.json',errors),seen=new Set();
  if(!Array.isArray(doc.items)){errors.push('Traceability items must be an array');return{ok:false,errors};}
  for(const item of doc.items){
    if(!populated(item.feature_id)||seen.has(item.feature_id))errors.push('Missing or duplicate feature_id');seen.add(item.feature_id);
    for(const key of ['stories','acceptance','playtests','builds','gates'])if(!Array.isArray(item[key]))errors.push(item.feature_id+': '+key+' must be an array');
    let selected;try{selected=featureInRelease(state,item);}catch(error){errors.push(error.message);continue;}
    if(!selected)continue;
    if(!strict)continue;
    if(state.scope.must_have.some(id=>item.feature_id===id||item.scope_item===id))try{if(!featureAcceptance(root,item).length)errors.push(item.feature_id+': missing player-facing acceptance criteria');}catch(error){errors.push(error.message);}
    for(const key of ['stories','acceptance','playtests','builds'])if(!item[key]?.length)errors.push(item.feature_id+': '+key+' has no completion evidence');
    for(const file of item.stories||[])if(!exists(root,file))errors.push(item.feature_id+': missing story '+file);
    for(const id of [...(item.acceptance||[]),...(item.playtests||[]),...(item.builds||[])]){
      try{
        const receipt=read(inside(root,'production/evidence/'+id+'.json'));
        if(!state.evidence.includes(id)||receipt.result!=='passed'||validateReceipt(root,receipt,{fresh:true}).length)errors.push(item.feature_id+': invalid or stale evidence '+id);
        if(item.builds.includes(id)&&receipt.kind!=='build')errors.push(item.feature_id+': build link is not a build '+id);
        if(item.playtests.includes(id)&&!['slice-playtest','player-journey','regression'].includes(receipt.kind))errors.push(item.feature_id+': playtest link is not a player observation '+id);
        if(item.acceptance.includes(id)&&!['automated-tests','tests-editmode','tests-playmode','regression','player-journey'].includes(receipt.kind))errors.push(item.feature_id+': acceptance link is not a behavioral test '+id);
        if(!item.builds.includes(id)&&!item.builds.includes(receipt.build_id))errors.push(item.feature_id+': test/playtest is not linked to a listed build '+id);
      }catch{errors.push(item.feature_id+': unknown evidence '+id);}
    }
    const candidates=target?[state.candidate_builds[target]]:Object.values(state.candidate_builds);
    for(const candidate of candidates){
      if(!candidate||!item.builds?.includes(candidate))errors.push(item.feature_id+': not verified against candidate '+candidate);
      for(const key of ['acceptance','playtests'])if(!(item[key]||[]).some(id=>{try{const r=read(inside(root,'production/evidence/'+id+'.json'));const report=read(inside(root,r.details.report));return r.build_id===candidate&&report.covered_feature_ids?.includes(item.feature_id);}catch{return false;}}))errors.push(item.feature_id+': '+key+' needs explicit feature coverage on candidate '+candidate);
    }
    if(!item.gates?.length||item.gates.some(gate=>!(gate in state.gates)))errors.push(item.feature_id+': missing/unknown gate links');
  }
  if(strict){
    if(!state.scope.must_have.length)errors.push('No approved must-have features');
    for(const feature of state.scope.must_have)if(!doc.items.some(item=>item.feature_id===feature||item.scope_item===feature))errors.push('Must-have feature has no traceability: '+feature);
  }
  return{ok:!errors.length,errors,features:doc.items.length,strict};
}

export function assetCheck(root,state,options={}){return validationPass(()=>assetCheckInner(root,state,options));}
function assetCheckInner(root,state,{strict=['alpha','beta','release-candidate','ship-ready','shipment-ready','launch','live','complete'].includes(state.stage)}={}) {
  const errors=[],doc=document(root,'production/asset-ledger.json',errors),seen=new Set();
  if(!Array.isArray(doc.entries)){errors.push('Asset entries must be an array');return{ok:false,errors};}
  for(const item of doc.entries){
    if(!populated(item.id)||seen.has(item.id))errors.push('Missing or duplicate asset ID');seen.add(item.id);
    if(!['placeholder','admitted','rejected'].includes(item.status))errors.push(item.id+': invalid status');
    if(item.status==='rejected')continue;
    if(item.status==='placeholder'){if(strict)errors.push(item.id+': unresolved placeholder');continue;}
    for(const key of ['route','source','path','license','license_file','reviewer'])if(!populated(item[key]))errors.push(item.id+': missing '+key);
    const files=item.files||[{path:item.path,sha256:item.sha256}];
    if(!files.length)errors.push(item.id+': empty asset coverage');
    for(const file of files)try{if(item.files&&!file.path.startsWith(item.path.replace(/\/$/,'')+'/'))throw Error('file outside declared folder');if(hash(inside(root,file.path))!==file.sha256)errors.push(item.id+': asset hash differs');}catch{errors.push(item.id+': admitted asset file is missing or outside its folder');}
    if(!exists(root,item.license_file))errors.push(item.id+': license/ownership record is missing');
    else {const expected=item.license_sha256||item.package_identity?.license_sha256;if(strict&&!expected)errors.push(item.id+': retain the reviewed license/ownership file hash');else if(expected&&hash(inside(root,item.license_file))!==expected)errors.push(item.id+': license/ownership proof changed; review and retain its new hash');}
    if(!item.import_settings||typeof item.import_settings!=='object'||Array.isArray(item.import_settings))errors.push(item.id+': importer settings must be recorded');
    if(!Array.isArray(item.dependencies))errors.push(item.id+': dependencies must be an array');
  }
  if(strict){
    const covered=new Set(doc.entries.filter(item=>item.status==='admitted').flatMap(item=>(item.files||[{path:item.path}]).map(file=>file.path)));
    const shipping=new Set(),shippingPackages=new Set();
    for(const id of Object.values(state.candidate_builds))try{
      const build=read(inside(root,'production/evidence/'+id+'.json')),report=read(inside(root,build.details.report));
      if(!Array.isArray(report.asset_dependencies))errors.push('Refresh the candidate build with actual asset dependency facts');
      else for(const relative of report.asset_dependencies){if(relative.startsWith('Assets/'))shipping.add(relative);else if(relative.startsWith('Packages/'))shippingPackages.add(relative.split('/')[1]);}
      if(!Array.isArray(report.plugin_dependencies))errors.push('Refresh the candidate build with actual Windows plugin inclusion facts');
      else for(const relative of report.plugin_dependencies){if(relative.startsWith('Assets/'))shipping.add(relative);else if(relative.startsWith('Packages/'))shippingPackages.add(relative.split('/')[1]);}
    }catch(error){errors.push('Cannot inspect candidate asset dependencies: '+error.message);}
    const runtimeFile=relative=>! /\.(meta|cs|asmdef|asmref|rsp)$/i.test(relative)&&!relative.endsWith('/AGENTS.md');
    const visit=(relative,excluded=false)=>{
      const file=inside(root,relative);if(!fs.existsSync(file))return;
      const streaming=relative==='Assets/StreamingAssets'||relative.startsWith('Assets/StreamingAssets/');
      if(fs.statSync(file).isDirectory()){
        if(!streaming&&/(^|\/)Editor$/.test(relative))return;
        const nextExcluded=excluded||!streaming&&/(^|\/)(Tests|_Prototypes)$/.test(relative);
        for(const name of fs.readdirSync(file))visit(relative+'/'+name,nextExcluded);
      }else if(!/\.meta$/i.test(relative)&&(streaming||runtimeFile(relative)&&(!excluded||/(^|\/)Resources\//.test(relative)||shipping.has(relative)))&&!covered.has(relative))errors.push('Asset has no license/ownership coverage: '+relative);
    };
    visit('Assets');
    for(const relative of shipping)if(runtimeFile(relative)){
      if(!exists(root,relative))errors.push('Actual build dependency is missing: '+relative);
      else if(!covered.has(relative)&&!errors.includes('Asset has no license/ownership coverage: '+relative))errors.push('Asset has no license/ownership coverage: '+relative);
    }
    const manifest=document(root,'Packages/manifest.json',errors);
    const lockFile=inside(root,'Packages/packages-lock.json');
    const locked=fs.existsSync(lockFile)?document(root,'Packages/packages-lock.json',errors).dependencies||{}:{};
    const packages={...Object.fromEntries(Object.entries(locked).map(([id,item])=>[id,item.version])),...manifest.dependencies};
    for(const id of shippingPackages)if(!(id in packages))errors.push('Actual shipped package is absent from the manifest/lock inventory: '+id+'; refresh resolved package facts');
    const exclusions=doc.package_exclusions||[];
    if(!Array.isArray(exclusions))errors.push('Package exclusions must be an array');
    for(const [id,reference]of Object.entries(packages)){
      const admitted=doc.entries.find(item=>item.status==='admitted'&&item.package_id===id&&item.package_reference===reference);
      const excluded=Array.isArray(exclusions)&&exclusions.find(item=>item.package_id===id&&item.package_reference===reference&&populated(item.reason)&&populated(item.reviewer));
      if(excluded&&shippingPackages.has(id))errors.push(id+': non-shipping exclusion contradicts actual build/plugin dependencies; retain reviewed ownership instead');
      if(!admitted&&!excluded)errors.push('Package has no license/ownership or reviewed non-shipping coverage: '+id+' @ '+reference);
      if(excluded&&locked[id]?.hash&&excluded.locked_hash!==locked[id].hash)errors.push(id+': non-shipping exclusion does not cover the current locked commit');
      if(admitted)try{
        const active=resolvePackage(root,id,reference,locked[id]),identity=admitted.package_identity;
        if(!identity||identity.name!==id||identity.version!==active.version||identity.reference!==reference||identity.lock_hash!==active.lock_hash||identity.metadata_sha256!==hash(inside(root,active.path))||identity.metadata_sha256!==hash(inside(root,identity.metadata))||identity.license_sha256!==hash(inside(root,admitted.license_file)))throw Error('ownership identity does not match active package metadata, locked source and license receipt');
        const saved=read(inside(root,identity.metadata));if(saved.name!==id||saved.version!==active.version)throw Error('ownership metadata name/version differs');
        if(!(admitted.files||[{path:admitted.path}]).some(file=>file.path===identity.metadata))throw Error('admitted files do not include the verified package metadata');
        if(identity.resolution_report){
          if(hash(inside(root,identity.resolution_report))!==identity.resolution_sha256)throw Error('ownership package export was damaged');
          const previous=validatePackageExport(root,identity.resolution_report,{fresh:false}).packages.find(item=>item.name===id);
          if(!previous||previous.metadata!==identity.metadata||previous.metadata_sha256!==identity.metadata_sha256||active.source&&previous.source!==active.source)throw Error('ownership export does not cover the current package identity');
        }
      }catch(error){errors.push(id+': '+error.message);}
    }
  }
  return{ok:!errors.length,errors,assets:doc.entries.length,strict};
}

export function contentCheck(root,state,options={}){return validationPass(()=>contentCheckInner(root,state,options));}
function contentCheckInner(root,state,{strict=['alpha','beta','release-candidate','ship-ready','shipment-ready','launch','live','complete'].includes(state.stage)}={}) {
  const errors=[],doc=document(root,'production/content-inventory.json',errors);
  if(!Array.isArray(doc.entries)){errors.push('Content entries must be an array');return{ok:false,errors};}
  if(strict&&!doc.entries.length)errors.push('Content inventory is empty; record the required levels, encounters, or equivalent playable content');
  const seen=new Set();
  for(const item of doc.entries){
    if(!populated(item.id)||seen.has(item.id))errors.push('Missing or duplicate content ID');seen.add(item.id);
    if(strict&&item.required!==false){
      if(item.status!=='complete')errors.push(item.id+': required content is incomplete');
      if(!item.paths?.length||item.paths.some(file=>!exists(root,file)))errors.push(item.id+': content file is missing');
      if(!item.acceptance?.length||item.acceptance.some(id=>!state.evidence.includes(id)))errors.push(item.id+': missing acceptance evidence');
      for(const id of item.acceptance||[])try{const r=read(inside(root,'production/evidence/'+id+'.json'));const report=read(inside(root,r.details.report));if(r.result!=='passed'||!report.covered_content_ids?.includes(item.id)||!['player-journey','regression','automated-tests'].includes(r.kind)||!Object.values(state.candidate_builds).includes(r.build_id)||validateReceipt(root,r,{fresh:true}).length)errors.push(item.id+': invalid/stale or uncovered content acceptance '+id);}catch{errors.push(item.id+': unreadable acceptance '+id);}
    }
  }
  return{ok:!errors.length,errors,content:doc.entries.length,strict};
}

export function foundationCheck(root,state) {
  const errors=[];
  if(!state.profile.configured)errors.push('Configure and approve the profile');
  const setup=document(root,'production/engine-setup.json',errors);
  if(!validUtc(setup.checked_at)||setup.editor_version!==state.project.engine_version)errors.push('Run setup-engine for this Unity version before bootstrap');
  try{const actual=fs.readFileSync(inside(root,'ProjectSettings/ProjectVersion.txt'),'utf8').match(/m_EditorVersion:\s*([^\r\n]+)/)?.[1]?.trim();if(!actual||actual!==setup.editor_version||actual!==state.project.engine_version)errors.push('Actual Unity project version changed; rerun setup-engine and reconcile the approved version');}catch(error){errors.push('Cannot inspect actual Unity project version: '+error.message);}
  for(const key of ['cli','pipeline','mcp'])if(!setup[key]?.status||setup[key].status==='unverified'||!setup[key]?.latest_status)errors.push('Missing '+key+' preflight result');
  if(!['cli','mcp','batch'].includes(setup.selected_path)||!populated(setup.user_choice))errors.push('Record the selected safe engine path and user integration choice');
  if(setup.selected_path==='cli'&&(setup.cli?.status!=='connected'||setup.cli?.editor_connected===false||!['installed','installed-not-connection-proof'].includes(setup.pipeline?.status)))errors.push('Selected CLI path needs a confirmed ready Editor connection and installed Pipeline; choose an available path or batch instead');
  if(setup.selected_path==='mcp'&&(setup.mcp?.status!=='connected'||setup.mcp?.connected===false))errors.push('Selected MCP path needs its confirmed project connection, not only an installed package; choose an available path or batch instead');
  if(['cli','mcp'].includes(setup.selected_path))try{
    const connected=setup[setup.selected_path]?.project_path;
    if(!populated(connected)||!path.isAbsolute(connected)||!fs.statSync(connected).isDirectory())throw Error('retain the absolute project_path returned by the selected live connection');
    const canonical=value=>{const resolved=fs.realpathSync.native(value);return process.platform==='win32'?resolved.toLowerCase():resolved;};
    if(canonical(connected)!==canonical(root))throw Error('the selected connection names a different project');
  }catch(error){errors.push('Refresh selected '+setup.selected_path+' project handshake: '+error.message+'; reconnect to this project or choose batch');}
  errors.push(...saveCheck(root,state,{fixtures:false}).errors);
  for(const [name,value]of Object.entries(state.budgets))if(!Number.isFinite(value)||value<=0)errors.push('Set a positive performance budget: '+name);
  const matrix=document(root,'production/build-targets.json',errors);
  for(const target of state.profile.platforms){
    const entry=matrix.targets?.find(item=>item.target===target);
    if(!entry||['configuration','scripting_backend','architecture','output','verification'].some(key=>!populated(entry[key])))errors.push('Incomplete build plan for '+target);
    try{buildPlan(root,target);}catch(error){errors.push(error.message);}
  }
  return{ok:!errors.length,errors};
}

export function defectCheck(root,state,options={}){return validationPass(()=>defectCheckInner(root,state,options));}
function defectCheckInner(root,state,{gate=state.stage}={}){
 gate=currentGate(state,gate);
 const errors=[],doc=document(root,'production/defects.json',errors),seen=new Set();
 if(!Array.isArray(doc.items))return{ok:false,errors:[...errors,'Defect items must be an array']};
 for(const item of doc.items){
  if(!populated(item.id)||seen.has(item.id))errors.push('Missing or duplicate defect ID');seen.add(item.id);
  if(!['blocker','critical','major','minor'].includes(item.severity)||!['open','fixed','verified'].includes(item.status)||!populated(item.owner)||!populated(item.summary)||!state.profile.platforms.includes(item.target)||!populated(item.found_build_id))errors.push(item.id+': incomplete defect record');
  try{defectDefinition(item);}catch(error){errors.push(error.message);}
  if(item.status==='verified'){
   try{const r=read(inside(root,'production/evidence/'+item.verification+'.json')),report=read(inside(root,r.details.report));if(!state.evidence.includes(r.id)||r.result!=='passed'||!['regression','player-journey','automated-tests','tests-playmode','tests-editmode'].includes(r.kind)||r.target!==item.target||r.build_id!==state.candidate_builds[item.target]||!report.covered_defect_ids?.includes(item.id)||validateReceipt(root,r,{fresh:true}).length)throw Error('invalid verification');}catch{errors.push(item.id+': fix must be rechecked on current candidate with explicit defect coverage');}
  }else if(['blocker','critical'].includes(item.severity))errors.push(item.id+': unresolved '+item.severity+' defect');
  else if(item.severity==='major'&&!state.decisions.some(d=>{try{return d.kind==='waiver'&&d.gate===gate&&d.criterion==='defect:'+item.id&&d.scope===item.target&&Date.parse(d.review_at)>Date.now()&&d.defect_definition&&definitionHash(d.defect_definition)===definitionHash(defectDefinition(item));}catch{return false;}}))errors.push(item.id+': major defect needs repair or an approved unexpired gate waiver matching its current description, reproduction and expected result');
 }
 return{ok:!errors.length,errors,defects:doc.items.length};
}
