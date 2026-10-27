import fs from 'node:fs';
import {inside} from '../../tools/studio/paths.mjs';
import {findUnityProjectRoot} from '../../tools/studio/project-root.mjs';

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
let event = {};
try { event = JSON.parse(input || '{}'); } catch { event = {}; }

const cwd = findUnityProjectRoot(event.cwd || process.cwd());
if (!cwd) process.exit(0);
const stateFile = inside(cwd, 'production/studio-state.json');
let state;
try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { process.exit(0); }
const timestamp = new Date().toISOString();
const notesDir = inside(cwd, 'production/session-notes');
const mode = event.hook_event_name || 'SessionStart';
const taskId = String(event.turn_id || event.session_id || 'active').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
const previousFile = inside(cwd, 'production/session-notes/'+taskId+'.md');
let previous = '';
try { previous = fs.readFileSync(previousFile, 'utf8'); } catch {}
const summary = [
  `# Session context (${timestamp})`,
  '',
  `- Hook: ${mode}`,
  `- Stage: ${state.stage || 'unknown'}`,
  `- Milestone: ${state.milestone || 'unknown'}`,
  `- Current epic: ${state.current_work?.epic || 'none'}`,
  `- Current story: ${state.current_work?.story || 'none'}`,
  `- Open blockers: ${(state.blockers || []).length}`,
  `- Open risks: ${(state.risks || []).length}`,
  `- Evidence receipts: ${(state.evidence || []).length}`,
  `- Candidate builds: ${Object.keys(state.candidate_builds || {}).length}`,
  previous ? `\n## Previous handoff\n\n${previous.slice(0, 3000)}` : '',
  ''
].join('\n');

if (mode === 'PreCompact') {
  fs.mkdirSync(notesDir, { recursive: true });
  fs.writeFileSync(inside(cwd, 'production/session-notes/'+taskId+'.md'), summary, 'utf8');
} else if (mode === 'PostCompact' || mode === 'SessionStart') {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: mode, additionalContext: summary } }));
}
