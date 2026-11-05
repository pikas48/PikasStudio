import fs from 'node:fs';
import path from 'node:path';
import {findProject} from '../assets/unity-project-template/tools/studio/project-root.mjs';
import {readSummaryFile as readState,summarizeUnity} from '../assets/unity-project-template/tools/studio/session-summary.mjs';

const input = await new Promise((resolve) => {
  let data = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { data += chunk; });
  process.stdin.on('end', () => resolve(data));
});

let payload = {};
try { payload = JSON.parse(input || '{}'); } catch { payload = {}; }

function markdownField(markdown, name) {
  const line = markdown.split(/\r?\n/).find(value => value.trimStart().toLowerCase().startsWith('- ' + name.toLowerCase() + ':'));
  return line?.slice(line.indexOf(':') + 1).trim().slice(0, 250) || 'not recorded';
}

function hasState(root, relative) {
  try { fs.lstatSync(path.join(root, relative)); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

function unrealSummary(raw) {
  const state = JSON.parse(raw);
  const stages = ['concept', 'preproduction', 'prototype', 'vertical-slice', 'production', 'alpha', 'beta', 'release-candidate', 'ship-ready', 'shipment-ready', 'launch', 'live', 'complete'];
  if (state.schema_version !== 1 || state.engine !== 'Unreal' || !stages.includes(state.stage) || !Number.isSafeInteger(state.revision) || state.revision < 0) throw Error('invalid Unreal state summary contract');
  const label = value => typeof value === 'string' ? value.replace(/[\r\n\x00-\x1f]/g, ' ').slice(0, 150) : 'none';
  const tasks = Array.isArray(state.tasks) ? state.tasks.filter(task => task.status !== 'done').length : 0;
  const defects = Array.isArray(state.defects) ? state.defects.filter(defect => defect.status !== 'resolved').length : 0;
  return `stage=${state.stage}, revision=${state.revision}, candidate=${label(state.candidate)}, unfinished_tasks=${tasks}, unresolved_defects=${defects}`;
}

let project,discoveryError;
try{project=findProject(payload.cwd || process.cwd());}catch(error){discoveryError=String(error.message).replace(/[\r\n\x00-\x1f]/g,' ').slice(0,350);}
let additionalContext;
if(discoveryError){
 additionalContext='Codex Game Studio: project discovery failed ('+discoveryError+'). Resolve the project descriptor boundary before loading state; do not use ancestor project records.';
} else if (!project) {
  additionalContext = 'Codex Game Studio: no studio project was found. Use $game-studio start to identify the engine and initialize the appropriate records.';
} else if (project.engine === 'ambiguous') {
  additionalContext = `Codex Game Studio: ambiguous Unity/Unreal project identity at ${project.root}. Resolve the selected engine before loading state or changing the project.`;
} else {
  let relative = project.engine === 'Unreal' ? 'production/studio-state.md' : 'production/studio-state.json';
  let unrealHistoryPresent=false;
  try {
    if (project.engine === 'Unreal') {
      unrealHistoryPresent=hasState(project.root,'production/unreal/history');
      if (hasState(project.root, 'production/unreal-studio-state.json')||unrealHistoryPresent) relative = 'production/unreal-studio-state.json';
    }
    const raw = readState(project.root, relative);
    if (project.engine === 'Unreal') {
      additionalContext = relative.endsWith('.json')
        ? `Codex Game Studio Unreal state (unverified summary): ${unrealSummary(raw)}. Project: ${project.root}. State file: ${relative}. Run node tools/unreal/studio.mjs status and next to verify journal integrity and current evidence; read docs/unreal-governance.md. This hook only reads files; it does not initialize, run an engine or approve work. Damaged structured state must not fall back to Markdown.`
        : `Codex Game Studio Unreal state (manual Markdown): stage=${markdownField(raw, 'Current stage')}, candidate=${markdownField(raw, 'Current milestone/candidate')}, next=${markdownField(raw, 'Next recommended action')}, blockers=${markdownField(raw, 'Active blockers')}. Project: ${project.root}. Read ${relative} and docs/unreal-governance.md before explicit initialization or adoption. This is historical context, not verified gate evidence.`;
    } else {
      const state=summarizeUnity(raw);
      additionalContext = `Codex Game Studio Unity state (unverified summary): stage=${state.stage}, milestone=${state.milestone}, current_story=${state.story}, blockers=${state.blockers}, risks=${state.risks}, evidence=${state.evidence}, candidate_builds=${state.builds}. Project: ${project.root}. State file: ${relative}. Run node tools/studio/studio.mjs validate and next before work.`;
    }
  } catch (error) {
    additionalContext = error.code === 'ENOENT'&&unrealHistoryPresent
      ? `Codex Game Studio: Unreal history path exists but ${relative} is missing. Project: ${project.root}. Run node tools/unreal/studio.mjs recovery-plan and inspect the protected records; do not initialize, adopt, or load Markdown as active progress. Recovery requires the existing reviewed procedure; this hook changes nothing.`
      : error.code === 'ENOENT'
      ? `Codex Game Studio: ${project.engine} project found at ${project.root}, but ${relative} is missing. Use $game-studio start or adopt for this project; do not load ancestor project state.`
      : `Codex Game Studio: ${project.engine} studio state could not be read (${error.message}). Run $game-studio status and inspect ${relative} before broad work.`;
  }
}

process.stdout.write(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: payload.hook_event_name || 'SessionStart',
    additionalContext
  }
}));
