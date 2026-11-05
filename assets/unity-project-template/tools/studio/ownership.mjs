import {read,inside,hash,sourceIdentity,validateReceipt,validateState} from './lib.mjs';
import {definitionHash} from './requirements.mjs';
import {assetCheck} from './project-checks.mjs';
import {utc} from './verification.mjs';

const order=(a,b)=>a<b?-1:a>b?1:0;
const byKey=(items,key)=>[...items].sort((a,b)=>order(a[key],b[key]));
function comparableOwnership(value){
 return {...value,entries:byKey(value.entries,'id').map(item=>({...item,files:byKey(item.files,'path')})),package_exclusions:byKey(value.package_exclusions,'package_id')};
}

// Relevant ownership facts only: notes, timestamps and a new discovery run do
// not change rights. Proof bytes, coverage, source and restrictions do.
export function ownershipDefinitions(root){
 const ledger=read(inside(root,'production/asset-ledger.json'));
 if(!Array.isArray(ledger.entries)||!Array.isArray(ledger.package_exclusions||[]))throw Error('Ownership needs entries and package_exclusions arrays');
 const entries=ledger.entries.filter(item=>item.status==='admitted').map(item=>{
  const proof=hash(inside(root,item.license_file)),expected=item.license_sha256||item.package_identity?.license_sha256;
  if(expected!==proof)throw Error(item.id+': retain the reviewed license/ownership file hash; changed proof needs review');
  const identity=item.package_identity;
  return {id:item.id,route:item.route,source:item.source,license:item.license,reviewer:item.reviewer,import_settings:item.import_settings,dependencies:[...(item.dependencies||[])].sort(),ownership:{path:item.license_file,sha256:proof},files:byKey((item.files||[{path:item.path,sha256:item.sha256}]).map(file=>({path:file.path,sha256:hash(inside(root,file.path))})),'path'),...(item.package_id?{package_id:item.package_id,package_reference:item.package_reference,package_identity:identity?{name:identity.name,version:identity.version,reference:identity.reference,lock_hash:identity.lock_hash,metadata_sha256:identity.metadata_sha256,license_sha256:identity.license_sha256}:null}:{})};
 }).sort((a,b)=>order(a.id,b.id));
 const exclusions=(ledger.package_exclusions||[]).map(item=>({package_id:item.package_id,package_reference:item.package_reference,locked_hash:item.locked_hash||null,reason:item.reason,reviewer:item.reviewer})).sort((a,b)=>order(a.package_id,b.package_id));
 return {entries,package_exclusions:exclusions};
}
export function captureOwnership(root,state,buildId){
 const invalid=validateState(root,state);if(invalid.length)throw Error(invalid.join('\n'));
 const build=read(inside(root,'production/evidence/'+buildId+'.json'));
 if(!state.evidence.includes(buildId)||build.kind!=='build'||build.result!=='passed'||build.target!=='StandaloneWindows64'||validateReceipt(root,build,{fresh:true}).length)throw Error('Ownership review needs a fresh registered passed Windows build');
 const check=assetCheck(root,{...state,candidate_builds:{[build.target]:buildId}},{strict:true});if(!check.ok)throw Error(check.errors.join('\n'));
 const definitions=ownershipDefinitions(root);
 return {schema_version:1,type:'asset-ownership',build_id:buildId,target:build.target,source_hash:sourceIdentity(root),recorded_at:new Date().toISOString(),definitions,ownership_hash:definitionHash(definitions)};
}
export function validateOwnershipReview(root,receipt,report,ctx,requireArtifact,fail){
 if(!ctx.fresh)return; // Old reports remain immutable history, not new approval.
 if(!requireArtifact(report.ownership_snapshot))return;
 const snapshot=ctx.read(ctx.inside(root,report.ownership_snapshot));
 const build=ctx.read(ctx.inside(root,'production/evidence/'+receipt.build_id+'.json')),built=ctx.read(ctx.inside(root,build.details.report));
 if(snapshot.schema_version!==1||snapshot.type!=='asset-ownership'||snapshot.build_id!==receipt.build_id||snapshot.target!==receipt.target||snapshot.source_hash!==build.source_hash||snapshot.source_hash!==sourceIdentity(root)||snapshot.ownership_hash!==report.ownership_hash||definitionHash(snapshot.definitions)!==report.ownership_hash||definitionHash(comparableOwnership(ownershipDefinitions(root)))!==definitionHash(comparableOwnership(snapshot.definitions)))fail('asset audit ownership facts changed or were not captured for this build; review the current proofs');
 const artifact=receipt.artifacts.find(item=>item.path===report.ownership_snapshot),input=receipt.inputs.find(item=>item.path===report.ownership_snapshot);
 if(!input||input.sha256!==artifact?.sha256)fail('ownership snapshot must be a hashed input and artifact');
 if(!utc(snapshot.recorded_at)||Date.parse(snapshot.recorded_at)+2000<Date.parse(built.built_at||build.recorded_at)||Date.parse(report.reviewed_at)+2000<Date.parse(snapshot.recorded_at))fail('capture ownership after the reviewed build and before the actual asset audit');
}
