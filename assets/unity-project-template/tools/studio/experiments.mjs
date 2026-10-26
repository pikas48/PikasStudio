import {read,inside,hash,validateReceipt,sourceIdentity} from './lib.mjs';
import {validateRun,utc} from './verification.mjs';

const text=value=>typeof value==='string'&&!!value.trim();
export function prototypeDispositionErrors(root,state,failure,review,{fresh=true}={}){
 const errors=[];
 if(!state.evidence.includes(failure.id)||failure.kind!=='prototype-playtest'||failure.target!=='project'||failure.method!=='observed'||failure.status!=='completed'||!['failed','blocked'].includes(failure.result)||!failure.build_id)errors.push('Choose an actual failed observed prototype experiment');
 errors.push(...validateReceipt(root,failure,{fresh}),...validateReceipt(root,review,{fresh}));
 if(fresh&&failure.source_hash!==sourceIdentity(root))errors.push('Prototype source changed; verify a new experiment rather than disposing stale evidence');
 if(!state.evidence.includes(review.id)||review.kind!=='prototype-decision'||review.target!=='project'||review.status!=='completed'||review.result!=='passed'||review.build_id!==failure.build_id)errors.push('Disposition needs its registered passed decision review on the same experiment build');
 try{
  const failed=read(inside(root,failure.details.report)),decision=read(inside(root,review.details.report));
  if(failed.schema_version!==1||failed.type!==failure.kind||failed.target!==failure.target||failed.source_hash!==failure.source_hash||failed.build_id!==failure.build_id||!text(failed.observer)||!text(failed.environment)||!utc(failed.observed_at)||!Array.isArray(failed.logs)||!failed.logs.length||!Array.isArray(failed.scenarios)||!failed.scenarios.length||failed.scenarios.some(s=>!text(s.id)||!text(s.expected)||!text(s.observed)||!['passed','failed','blocked'].includes(s.result))||!failed.scenarios.some(s=>s.result!=='passed'))errors.push('Negative hypothesis needs complete honest experiment observations, not a missing run or compilation error');
  const requireArtifact=relative=>{const okay=failure.artifacts.some(entry=>entry.path===relative);if(!okay)errors.push('Experiment proof needs a hashed artifact: '+relative);return okay;};
  for(const file of failed.logs||[])requireArtifact(file);
  validateRun(root,failure,failed,{read,inside,hash,fresh:true},requireArtifact,message=>errors.push(message));
  const build=read(inside(root,'production/evidence/'+failure.build_id+'.json'));
  if(!state.evidence.includes(build.id)||build.kind!=='build'||build.result!=='passed'||build.source_hash!==failure.source_hash)errors.push('Experiment needs its actual registered passed matching-source build');
  if(fresh)errors.push(...validateReceipt(root,build,{fresh:true}));
  if(!['pivot','discard'].includes(decision.outcome)||!Array.isArray(decision.failure_ids)||!decision.failure_ids.includes(failure.id)||Date.parse(decision.reviewed_at)+2000<Date.parse(failure.recorded_at))errors.push('Decision must follow and explicitly identify this failed experiment with pivot/discard, not continue');
 }catch(error){errors.push('Cannot inspect experiment disposition: '+error.message);}
 return errors;
}

export function prototypeResolved(root,state,failure,{fresh=true}={}){
 return state.decisions.some(decision=>{
  if(decision.kind!=='pivot'||decision.gate!=='prototype'||decision.criterion!=='prototype-failure:'+failure.id)return false;
  try{
   const review=read(inside(root,'production/evidence/'+decision.scope+'.json')),report=read(inside(root,review.details.report));
   return ['pivot','discard'].includes(report.outcome)&&Date.parse(decision.recorded_at)+2000>=Date.parse(review.recorded_at)&&prototypeDispositionErrors(root,state,failure,review,{fresh}).length===0;
  }catch{return false;}
 });
}
