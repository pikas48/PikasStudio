import fs from 'node:fs';
import {assertWin64} from './pe-payload.mjs';
import {payloadFiles} from './payload-files.mjs';
import {inspectFile} from './inspect.mjs';
import {validateDelivery} from './delivery.mjs';
import path from 'node:path';
import {buildPlan,verificationRequirementsMatch,definitionHash,hardwareDefinition,hardwareConfiguration,languageDefinition} from './requirements.mjs';
import {validateRun,validateReviewTime,validateSupportReview,utc} from './verification.mjs';
import {validateOwnershipReview} from './ownership.mjs';
import {validateSignedCopy,validateSignatureObservation} from './signing.mjs';

export const evidenceKinds = ['preparation','concept-brief','technical-plan','scope-estimate','prototype-decision','build','automated-tests','tests-editmode','tests-playmode','prototype-playtest','slice-playtest','performance','feature-complete','player-journey','content-complete','regression','accessibility','asset-audit','hardware','release-readiness','rollback','package-verification','distribution-verification','support-plan','support-review','save-compatibility','network-security','localization','privacy','monetization','signing'];
export const observationKinds = ['prototype-playtest','slice-playtest','player-journey','regression','accessibility','hardware','package-verification','distribution-verification','save-compatibility','network-security','localization','monetization','signing','rollback'];
export const executionKinds = ['build','automated-tests','tests-editmode','tests-playmode','performance',...observationKinds];
export const nonWaivable = ['preparation','build','automated-tests','prototype-playtest','slice-playtest','player-journey','final-human-playtest','package-verification','distribution-verification'];
const nonempty = value => typeof value === 'string' && !!value.trim();

// These checks establish evidence structure and artifact identity. A person or tool
// must still perform the observation; the schema cannot establish human truth.
export function validateEvidence(root, receipt, ctx) {
  const errors = [], fail = message => errors.push(receipt.id + ': ' + message);
  if (!evidenceKinds.includes(receipt.kind)) fail('unsupported evidence kind');
  if (receipt.status !== 'completed' || receipt.result !== 'passed') return errors;
  const execution = executionKinds.includes(receipt.kind);
  if (execution && !receipt.source_hash) fail('execution evidence needs a source fingerprint');
  const refs = new Set(receipt.artifacts.map(entry => entry.path));
  const requireArtifact = relative => {
    if (!nonempty(relative) || !refs.has(relative)) { fail('referenced report/output must be a hashed artifact: ' + relative); return false; }
    return true;
  };
  if (!requireArtifact(receipt.details?.report)) return errors;
  let report;
  try { report = ctx.read(ctx.inside(root, receipt.details.report)); }
  catch (error) { fail('structured JSON report is unreadable: ' + error.message); return errors; }
  if (report.schema_version !== 1 || report.type !== receipt.kind || report.target !== receipt.target) fail('report schema, type, or target differs from receipt');
  if(receipt.kind==='preparation'){
    if(receipt.method!=='automated'||receipt.target!=='project'||report.result!=='Succeeded'||!nonempty(report.editor_version)||!utc(report.started_at)||!utc(report.finished_at)||Date.parse(report.finished_at)<Date.parse(report.started_at)||Date.parse(report.finished_at)>Date.parse(receipt.recorded_at)+2000)fail('Preparation needs actual successful import/compile completion and timing');
    try{const state=ctx.read(ctx.inside(root,'production/studio-state.json')),started=ctx.read(ctx.inside(root,'production/evidence/'+report.preparation_start+'.json'));if(!state.evidence.includes(started.id)||started.kind!=='preparation'||started.status!=='draft'||started.details.report!==report.command||Date.parse(report.started_at)+2000<Date.parse(started.recorded_at))fail('Preparation completion must match its registered start');if(!requireArtifact(report.command))fail('Preparation command must be retained');}catch{fail('Preparation start is missing or invalid');}
    return errors;
  }
  if (execution && report.source_hash !== receipt.source_hash) fail('report source fingerprint differs from receipt');
  if(execution)validateRun(root,receipt,report,ctx,requireArtifact,fail);
  for(const key of ['covered_feature_ids','covered_content_ids','covered_defect_ids'])if(report[key]!==undefined&&(!Array.isArray(report[key])||report[key].some(id=>!nonempty(id))||new Set(report[key]).size!==report[key].length))fail(key+' must be a unique list of IDs');
  if(report.coverage!==undefined&&(!Array.isArray(report.coverage)||report.coverage.some(item=>!['editmode','playmode'].includes(item.mode)||!nonempty(item.test_case)||['feature_ids','content_ids','defect_ids'].some(key=>item[key]!==undefined&&(!Array.isArray(item[key])||item[key].some(id=>!nonempty(id)))))))fail('test coverage must map IDs to actual named test cases');
  const testKind=receipt.kind.startsWith('tests-')||receipt.kind==='automated-tests';
  if (receipt.kind !== 'build' && execution && (!testKind || receipt.build_id || receipt.target!=='project')) {
    if (!receipt.build_id || report.build_id !== receipt.build_id) fail('execution report must identify its tested build');
    else {
      try {
        const state = ctx.read(ctx.inside(root, 'production/studio-state.json'));
        const build = ctx.read(ctx.inside(root, 'production/evidence/' + receipt.build_id + '.json'));
        if (!state.evidence.includes(build.id) || build.kind !== 'build' || build.result !== 'passed' || build.source_hash !== receipt.source_hash || (receipt.target !== 'project' && build.target !== receipt.target)) fail('tested build is not a registered passed matching source/target build');
      } catch { fail('tested build receipt is missing'); }
    }
  }
  if (receipt.kind === 'build') {
    if (receipt.method !== 'automated' || report.result !== 'Succeeded' || report.errors !== 0) fail('build must have a successful automated BuildReport');
    if (!['release','development','prototype'].includes(report.configuration) || !nonempty(report.editor_version)) fail('build configuration/editor identity is missing');
    if(ctx.fresh){
      const state=ctx.read(ctx.inside(root,'production/studio-state.json'));
      const actualVersion=fs.readFileSync(ctx.inside(root,'ProjectSettings/ProjectVersion.txt'),'utf8').match(/m_EditorVersion:\s*([^\r\n]+)/)?.[1]?.trim();
      if(report.editor_version!==state.project.engine_version||report.editor_version!==actualVersion)fail('actual build Unity version differs from the approved project');
      const {plan,build_plan_hash}=buildPlan(root,receipt.target);
      if(report.build_plan_hash!==build_plan_hash||report.scripting_backend!==plan.scripting_backend||report.architecture!==plan.architecture)fail('actual build backend/architecture or build plan differs from the approved recipe');
      if(report.configuration!=='prototype'&&(report.configuration!==plan.configuration||JSON.stringify(report.scenes)!==JSON.stringify(plan.scenes)||path.posix.basename(report.output||'')!==path.posix.basename(plan.output)))fail('actual build configuration, ordered scenes or player filename differs from the approved recipe');
    }
    if (!Array.isArray(report.scenes) || !report.scenes.length) fail('build has no scenes');
    if (report.configuration !== 'prototype' && report.scenes?.some(scene => scene.includes('Assets/_Prototypes/'))) fail('production build contains a prototype scene');
    if (!Array.isArray(report.files) || !report.files.length || !nonempty(report.output) || !report.output.startsWith('Builds/')) fail('build needs a project-relative output and produced files');
    if(ctx.fresh&&(!Array.isArray(report.asset_dependencies)||report.asset_dependencies.some(file=>typeof file!=='string'||!file.startsWith('Assets/')&&!file.startsWith('Packages/')||file.includes('\\')||file.split('/').some(part=>!part||part==='.'||part==='..'))||new Set(report.asset_dependencies).size!==report.asset_dependencies.length))fail('build needs its actual canonical asset dependency list');
    if(ctx.fresh&&(!Array.isArray(report.plugin_dependencies)||report.plugin_dependencies.some(file=>typeof file!=='string'||!file.startsWith('Assets/')&&!file.startsWith('Packages/')||file.includes('\\')||file.split('/').some(part=>!part||part==='.'||part==='..')||!report.asset_dependencies?.includes(file))||new Set(report.plugin_dependencies).size!==report.plugin_dependencies.length))fail('build needs its actual canonical Windows plugin dependency list, included in asset dependencies');
    for (const file of report.files || []) requireArtifact(file);
    if(ctx.fresh&&Array.isArray(report.files)&&nonempty(report.output))try{
      const prefix=path.posix.dirname(report.output)+'/',actual=payloadFiles(ctx.inside(root,path.posix.dirname(report.output)),ctx.hash),names=report.files.map(file=>typeof file==='string'?file.toLowerCase():null);
      if(new Set(names).size!==names.length||report.files.some(file=>typeof file!=='string'||!file.startsWith(prefix)||file.includes('\\')||file.split('/').some(part=>!part||part==='.'||part==='..'))||actual.length!==report.files.length||actual.some(file=>!report.files.includes(prefix+file.path)||receipt.artifacts.find(entry=>entry.path===prefix+file.path)?.sha256!==file.sha256))fail('Complete actual player inventory differs from the build report');
    }catch(error){fail('Cannot validate complete player inventory: '+error.message);}
    if(report.signing)validateSignedCopy(root,receipt,report,ctx,requireArtifact,fail);
    if(receipt.target!=='StandaloneWindows64')fail('This template supports Windows 64-bit builds only');
    else if(!report.files?.includes(report.output)||! /\.exe$/i.test(report.output||'')||!requireArtifact(report.output))fail('target player entry point is missing');
    else try{assertWin64(ctx.inside(root,report.output),{executable:true});}catch(error){fail('player entry point has an unexpected Windows x64 file format: '+error.message);}
  } else if (receipt.kind === 'automated-tests' || receipt.kind.startsWith('tests-')) {
    if (receipt.method !== 'automated') fail('test evidence must be automated');
    if(ctx.fresh){const state=ctx.read(ctx.inside(root,'production/studio-state.json'));if(!verificationRequirementsMatch(root,state,receipt.kind,report))fail('covered feature/content/bug requirements changed or were not captured before these tests');}
    const modes = report.modes || [];
    const expected = receipt.kind === 'automated-tests' ? ['editmode','playmode'] : [receipt.kind.slice(6)];
    if(Array.isArray(report.coverage))for(const item of report.coverage)if(!expected.includes(item.mode))fail('coverage mode is not part of this test run');
    if(ctx.fresh)for(const [key,mapped] of [['covered_feature_ids','feature_ids'],['covered_content_ids','content_ids'],['covered_defect_ids','defect_ids']]){
      const ids=Array.isArray(report.coverage)?[...new Set(report.coverage.flatMap(item=>Array.isArray(item[mapped])?item[mapped]:[]))].sort():[];
      if(JSON.stringify(ids)!==JSON.stringify(Array.isArray(report[key])?[...report[key]].sort():[]))fail(key+' must match the named-test coverage map');
    }
    for (const mode of expected) {
      const result = modes.find(value => value.mode === mode);
      if (!result || !requireArtifact(result.xml)) { fail('missing '+mode+' NUnit report'); continue; }
      try {
        const xmlFile=ctx.inside(root,result.xml),summary=inspectFile('nunit',xmlFile,ctx.hash(xmlFile));
        const minimum=report.minimumTests??1;
        if(!Number.isInteger(minimum)||minimum<1||summary.total<minimum||summary.passed<minimum||summary.failed!==0||summary.result!=='Passed')fail(mode+' NUnit results did not pass or contain no tests');
        if(report.coverage)for(const item of report.coverage)if(item.mode===mode&&!summary.passed_cases.includes(item.test_case))fail('coverage names a test case that did not pass: '+item.test_case);
      } catch (error) { fail('cannot inspect NUnit results: '+error.message); }
    }
  } else if (receipt.kind === 'performance') {
    if(ctx.fresh){const state=ctx.read(ctx.inside(root,'production/studio-state.json'));if(!verificationRequirementsMatch(root,state,receipt.kind,report))fail('performance requirements changed or were not captured before this run');}
    if (!['automated','observed'].includes(receipt.method) || report.runtime!=='player') fail('performance must measure a built player');
    if (!nonempty(report.scenario) || !nonempty(report.hardware)) fail('performance needs scenario and target hardware');
    if (!Array.isArray(report.measurements) || !report.measurements.length) fail('performance needs raw measurement artifacts');
    for (const file of report.measurements || []) requireArtifact(file);
    const state=ctx.read(ctx.inside(root,'production/studio-state.json'));
    const candidate=ctx.read(ctx.inside(root,'production/evidence/'+receipt.build_id+'.json')),candidateReport=ctx.read(ctx.inside(root,candidate.details.report));
    const playerBytes=ctx.fresh?payloadFiles(ctx.inside(root,path.posix.dirname(candidateReport.output)),ctx.hash).reduce((sum,file)=>sum+file.size,0):[...new Set(candidateReport.files||[])].reduce((sum,file)=>sum+fs.statSync(ctx.inside(root,file)).size,0);
    const sizeLimit=(ctx.fresh?state.budgets:report.budgets)?.build_size_mb;
    if(!Number.isFinite(sizeLimit)||playerBytes>sizeLimit*1024*1024)fail('Actual installed player size exceeds the approved build-size budget');
    const metrics={frame_time_ms:'frame_time_p95_ms',memory_mb:'memory_peak_mb',build_size_mb:'build_size_mb',loading_seconds:'startup_seconds'};
    for (const [budget,metric] of Object.entries(metrics)) {
      const value=report.metrics?.[metric],limit=ctx.fresh?state.budgets[budget]:report.budgets?.[budget];
      if (!Number.isFinite(value) || value<=0 || !Number.isFinite(limit) || limit<=0 || value>limit) fail('missing or exceeded performance budget: '+budget);
    }
  } else if (observationKinds.includes(receipt.kind)) {
    if (!nonempty(report.observer) || !utc(report.observed_at) || !nonempty(report.environment)) fail('observation needs observer, timestamp, and environment');
    if (['prototype-playtest','slice-playtest'].includes(receipt.kind) && receipt.method!=='observed') fail('playtest needs actual human observations');
    if (!['observed','automated'].includes(receipt.method)) fail('execution cannot use a document review as its method');
    if(report.human_feedback){const feedback=report.human_feedback;if(receipt.method!=='observed'||!['clarity','enjoyment','completeness'].every(key=>nonempty(feedback[key]))||!Array.isArray(feedback.followups)||feedback.followups.some(item=>!nonempty(item))||!Array.isArray(feedback.blocking_issues)||feedback.blocking_issues.length)fail('human feedback needs real observations, clarity/enjoyment/completeness, followups and no unresolved blocking issues');}
    if (!Array.isArray(report.scenarios) || !report.scenarios.length || report.scenarios.some(s=>!nonempty(s.id)||!nonempty(s.expected)||!nonempty(s.observed)||s.result!=='passed')) fail('observation needs passed expected-versus-observed scenarios');
    if (!Array.isArray(report.logs) || !report.logs.length) fail('observation needs logs or captures');
    for (const file of report.logs || []) requireArtifact(file);
    if(receipt.kind==='signing')validateSignatureObservation(root,receipt,report,ctx,requireArtifact,fail);
    if ((ctx.fresh?['player-journey','regression','accessibility','hardware','package-verification','distribution-verification','save-compatibility','network-security','localization','monetization','rollback']:['player-journey','regression','accessibility','hardware','package-verification','distribution-verification']).includes(receipt.kind) && report.runtime!=='player') fail('this check must run in the built player, not only the Editor');
    if (ctx.fresh) {
      const catalog=ctx.read(ctx.inside(root,'production/quality-scenarios.json'));
      const profile=ctx.read(ctx.inside(root,'production/studio-state.json')).profile;
      const state=ctx.read(ctx.inside(root,'production/studio-state.json'));
      if(!verificationRequirementsMatch(root,state,receipt.kind,report))fail('player requirements changed or were not captured before this check; repeat the affected observation');
      for (const scenario of catalog.scenarios||[]) if (scenario.required!==false && (!scenario.when||Object.entries(scenario.when).every(([key,value])=>profile[key]===value)) && scenario.applies_to?.includes(receipt.kind) && !report.scenarios?.some(s=>s.id===scenario.id&&s.result==='passed')) fail('missing required player scenario: '+scenario.id);
      if(['hardware','localization'].includes(receipt.kind)){
        const hardware=receipt.kind==='hardware',key=hardware?'hardware_results':'language_results',idKey=hardware?'profile_id':'language';
        const planned=hardware?hardwareDefinition(root,state).profiles:languageDefinition(state).map(language=>({id:language}));
        const results=report[key],seen=new Set(),required=(catalog.scenarios||[]).filter(s=>s.required!==false&&s.applies_to?.includes(receipt.kind)&&(!s.when||Object.entries(s.when).every(([name,value])=>profile[name]===value)));
        if(!Array.isArray(results)||results.length!==planned.length)fail(key+' must cover every selected '+(hardware?'PC configuration':'language')+' exactly once');
        for(const result of Array.isArray(results)?results:[]){
          const id=result?.[idKey],plan=planned.find(item=>item.id===id);
          if(!plan||seen.has(id)){fail(key+' has an unknown or duplicate '+idKey+': '+id);continue;}seen.add(id);
          if(hardware){try{if(definitionHash(hardwareConfiguration(result.configuration))!==definitionHash(plan.configuration))fail(id+': actual tested PC configuration differs from the selected hardware plan');}catch(error){fail(id+': '+error.message);}}
          if(!Array.isArray(result.scenarios)||!result.scenarios.length||result.scenarios.some(s=>!s||!nonempty(s.id)||!nonempty(s.expected)||!nonempty(s.observed)||s.result!=='passed')||new Set(result.scenarios.map(s=>s?.id)).size!==result.scenarios.length)fail(id+': needs unique passed expected-versus-observed scenarios');
          for(const scenario of required)if(!result.scenarios?.some(s=>s?.id===scenario.id&&s.result==='passed'))fail(id+': missing required '+receipt.kind+' scenario: '+scenario.id);
          if(!Array.isArray(result.logs)||!result.logs.length)fail(id+': needs actual per-configuration/language logs or captures');
          for(const log of result.logs||[])requireArtifact(log);
        }
        for(const plan of planned)if(!seen.has(plan.id))fail('Missing '+receipt.kind+' verification for '+plan.id);
      }
    }
    if (['package-verification','distribution-verification'].includes(receipt.kind)) {
      if (report.clean_install!==true || report.fresh_user_data!==true) fail('distribution needs clean-install/fresh-data verification');
      if (!requireArtifact(report.tested_artifact) || report.tested_sha256!==ctx.hash(ctx.inside(root,report.tested_artifact))) fail('tested distribution artifact identity is missing or wrong');
      try { validateDelivery(root,receipt,report,ctx,requireArtifact,fail);
      } catch(error) {fail('cannot verify installed candidate payload: '+error.message);}
    }
  } else {
    if (receipt.method!=='review' || !nonempty(report.reviewer) || !utc(report.reviewed_at)) fail('review needs a named reviewer and timestamp');
    validateReviewTime(root,receipt,report,ctx,fail);
    if(receipt.kind==='support-review')validateSupportReview(root,receipt,report,ctx,fail);
    if(receipt.kind==='asset-audit')validateOwnershipReview(root,receipt,report,ctx,requireArtifact,fail);
    if (!Array.isArray(report.checks) || !report.checks.length || report.checks.some(check=>!nonempty(check.id)||!nonempty(check.finding)||check.result!=='passed')) fail('review needs explicit passed checks and findings');
  }
  return errors;
}
