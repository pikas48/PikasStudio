import {definitionHash} from './requirements.mjs';
import {supportRelease} from './delivery.mjs';

export const utc=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT.*Z$/.test(value)&&Number.isFinite(Date.parse(value));
// Two seconds allow rounded clocks, not old observations or post-run relabeling.
const slack=2000;
export function validateRun(root,receipt,report,ctx,requireArtifact,fail){
 const after=(later,earlier,message)=>{if(!utc(later)||!utc(earlier)||Date.parse(later)+slack<Date.parse(earlier))fail(message);};
 if(receipt.kind==='build'){
  if(ctx.fresh||report.built_at){after(report.built_at,report.build_started_at,'build needs sensible start/completion timestamps');after(receipt.recorded_at,report.built_at,'build completion is later than its receipt');}
  return;
 }
 if(!ctx.fresh&&!report.requirements_snapshot)return; // Preserve legacy history.
 if(!requireArtifact(report.requirements_snapshot))return;
 const snapshot=ctx.read(ctx.inside(root,report.requirements_snapshot));
 if(!ctx.fresh&&snapshot.schema_version===1)return;
 if(snapshot.schema_version!==2||snapshot.type!=='verification-requirements'||snapshot.kind!==receipt.kind||snapshot.target!==receipt.target||snapshot.build_id!==receipt.build_id||snapshot.source_hash!==receipt.source_hash||snapshot.requirements_hash!==report.requirements_hash||definitionHash(snapshot.definitions)!==report.requirements_hash)fail('pre-run requirements snapshot does not match this kind/build/source/target/definition stamp');
 const input=receipt.inputs.find(entry=>entry.path===report.requirements_snapshot),artifact=receipt.artifacts.find(entry=>entry.path===report.requirements_snapshot);
 if(!input||input.sha256!==artifact?.sha256)fail('pre-run requirements snapshot must be a hashed input as well as an artifact');
 after(report.started_at,snapshot.recorded_at,'verification started before its requirements snapshot; do not relabel an old run');
 after(report.finished_at,report.started_at,'verification needs sensible start/finish timestamps');
 after(receipt.recorded_at,report.finished_at,'verification finishes after its receipt');
 if(report.observed_at){after(report.observed_at,report.finished_at,'observation predates the actual verification');after(receipt.recorded_at,report.observed_at,'observation is later than its receipt');}
 if(receipt.build_id){
  const build=ctx.read(ctx.inside(root,'production/evidence/'+receipt.build_id+'.json')),built=ctx.read(ctx.inside(root,build.details.report));
  after(snapshot.recorded_at,built.built_at||build.recorded_at,'verification snapshot predates the tested build');
  after(report.started_at,built.built_at||build.recorded_at,'verification predates the tested build');
 }
}

export function validateReviewTime(root,receipt,report,ctx,fail){
 if(!ctx.fresh)return; // Legacy reviews remain historical, never newly certified.
 if(!utc(report.reviewed_at)||Date.parse(report.reviewed_at)>Date.parse(receipt.recorded_at)+slack)fail('review is later than its receipt or lacks a valid timestamp');
 if(receipt.build_id){
  const state=ctx.read(ctx.inside(root,'production/studio-state.json'));
  const build=ctx.read(ctx.inside(root,'production/evidence/'+receipt.build_id+'.json'));
  if(!state.evidence.includes(build.id)||build.kind!=='build'||build.result!=='passed'||report.build_id!==receipt.build_id){fail('review needs its actual registered passed build');return;}
  const built=ctx.read(ctx.inside(root,build.details.report));
  if(Date.parse(report.reviewed_at)+slack<Date.parse(built.built_at||build.recorded_at))fail('review predates its referenced build');
 }
}

export function validateSupportReview(root,receipt,report,ctx,fail){
 if(!ctx.fresh)return; // Old reviews remain readable, not new post-launch proof.
 const state=ctx.read(ctx.inside(root,'production/studio-state.json')),release=supportRelease(state);
 if(!release||receipt.target!=='project'||definitionHash(report.release||null)!==definitionHash(release)){fail('support review needs the current completed launch identity, authorization and launch approval');return;}
 const launched=state.decisions.find(decision=>decision.id===release.launch_approval).recorded_at;
 if(!utc(report.period_started_at)||!utc(report.period_ended_at)||Date.parse(report.period_started_at)+slack<Date.parse(launched)||Date.parse(report.period_ended_at)<Date.parse(report.period_started_at)||Date.parse(report.reviewed_at)+slack<Date.parse(report.period_ended_at))fail('support review needs an actual post-launch review period completed before the review');
}
