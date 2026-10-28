import fs from 'node:fs';
import path from 'node:path';
import {findProject} from '../assets/unity-project-template/tools/studio/project-root.mjs';

const input = await new Promise((resolve) => {
  let data = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { data += chunk; });
  process.stdin.on('end', () => resolve(data));
});

let payload = {};
try { payload = JSON.parse(input || '{}'); } catch { payload = {}; }

function readState(root, relative) {
  let current = root;
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    if (fs.lstatSync(current).isSymbolicLink()) throw Error('linked studio state is not loaded');
  }
  const stat = fs.statSync(current);
  if (!stat.isFile()) throw Error('studio state must be a regular file');
  if (stat.size > 2 * 1024 * 1024) throw Error('studio state is too large for the session summary');
  return fs.readFileSync(current, 'utf8').replace(/^\uFEFF/, '');
}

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

const project = findProject(payload.cwd || process.cwd());
let additionalContext;
if (!project) {
  additionalContext = 'Codex Game Studio: no studio project was found. Use $game-studio start to identify the engine and initialize the appropriate records.';
} else if (project.engine === 'ambiguous') {
  additionalContext = `Codex Game Studio: ambiguous Unity/Unreal project identity at ${project.root}. Resolve the selected engine before loading state or changing the project.`;
} else {
  let relative = project.engine === 'Unreal' ? 'production/studio-state.md' : 'production/studio-state.json';
  try {
    if (project.engine === 'Unreal' && hasState(project.root, 'production/unreal-studio-state.json')) relative = 'production/unreal-studio-state.json';
    const raw = readState(project.root, relative);
    if (project.engine === 'Unreal') {
      additionalContext = relative.endsWith('.json')
        ? `Codex Game Studio Unreal state (unverified summary): ${unrealSummary(raw)}. Project: ${project.root}. State file: ${relative}. Run node tools/unreal/studio.mjs status and next to verify journal integrity and current evidence; read docs/unreal-governance.md. This hook only reads files; it does not initialize, run an engine or approve work. Damaged structured state must not fall back to Markdown.`
        : `Codex Game Studio Unreal state (manual Markdown): stage=${markdownField(raw, 'Current stage')}, candidate=${markdownField(raw, 'Current milestone/candidate')}, next=${markdownField(raw, 'Next recommended action')}, blockers=${markdownField(raw, 'Active blockers')}. Project: ${project.root}. Read ${relative} and docs/unreal-governance.md before explicit initialization or adoption. This is historical context, not verified gate evidence.`;
    } else {
      const state = JSON.parse(raw);
      const current = state.current_work?.story || 'none';
      const blockers = Array.isArray(state.blockers) ? state.blockers.length : 0;
      const risks = Array.isArray(state.risks) ? state.risks.length : 0;
      const evidence = Array.isArray(state.evidence) ? state.evidence.length : 0;
      const builds = state.candidate_builds && typeof state.candidate_builds === 'object' ? Object.keys(state.candidate_builds).length : 0;
      additionalContext = `Codex Game Studio Unity state: stage=${state.stage || 'unknown'}, milestone=${state.milestone || 'unknown'}, current_story=${current}, blockers=${blockers}, risks=${risks}, evidence=${evidence}, candidate_builds=${builds}. Project: ${project.root}. State file: ${relative}`;
    }
  } catch (error) {
    additionalContext = error.code === 'ENOENT'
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
